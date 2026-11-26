import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import mongoose from 'mongoose';
import { ParsedResume, IParsedResume, ParsingStatus } from '../models/ParsedResume.model.js';
import { CandidateProfile } from '../models/CandidateProfile.model.js';
import { validateFileSignature, computeFileHash } from '../utils/fileSignature.js';
import { env } from '../config/env.js';

export interface ParseResumeOptions {
  filePath: string;
  originalFilename: string;
  storedFilename: string;
  fileUrl: string;
  candidateId?: string | mongoose.Types.ObjectId;
  workspaceId?: string | mongoose.Types.ObjectId;
  applicationId?: string | mongoose.Types.ObjectId;
}

export class ResumeParserService {
  /**
   * Resolves the best available Python interpreter.
   * Prefers the dedicated virtual environment in resume-parser/venv.
   */
  private static resolvePythonPath(): string {
    const projectRoot = path.resolve(process.cwd(), '..');
    const venvPaths = [
      path.resolve(process.cwd(), 'resume-parser/venv/bin/python'),
      path.resolve(projectRoot, 'resume-parser/venv/bin/python'),
      path.resolve(process.cwd(), '../resume-parser/venv/bin/python'),
    ];

    for (const p of venvPaths) {
      if (fs.existsSync(p)) {
        return p;
      }
    }

    return process.platform === 'win32' ? 'python' : 'python3';
  }

  /**
   * Resolves the parser.py script location.
   */
  private static resolveScriptPath(): string {
    const projectRoot = path.resolve(process.cwd(), '..');
    const scriptPaths = [
      path.resolve(process.cwd(), 'resume-parser/parser.py'),
      path.resolve(projectRoot, 'resume-parser/parser.py'),
      path.resolve(process.cwd(), '../resume-parser/parser.py'),
    ];

    for (const p of scriptPaths) {
      if (fs.existsSync(p)) {
        return p;
      }
    }

    throw new Error('Could not locate resume-parser/parser.py');
  }

  /**
   * Executes the Python extraction engine via remote HTTP service (RESUME_PARSER_URL)
   * if configured, or in an isolated local child process otherwise.
   */
  private static async runPythonExtractor(filePath: string): Promise<any> {
    if (env.RESUME_PARSER_URL) {
      const baseUrl = env.RESUME_PARSER_URL.replace(/\/+$/, '');
      const fileBuffer = fs.readFileSync(filePath);
      const response = await fetch(`${baseUrl}/parse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'X-Filename': path.basename(filePath),
        },
        body: fileBuffer,
        signal: AbortSignal.timeout(25000),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Remote resume parser returned ${response.status}: ${text.slice(0, 300)}`);
      }
      return response.json();
    }

    return new Promise((resolve, reject) => {
      const pythonBin = this.resolvePythonPath();
      const scriptPath = this.resolveScriptPath();

      const child = spawn(pythonBin, [scriptPath, filePath], {
        timeout: 25000,
        env: {
          ...process.env,
          PYTHONIOENCODING: 'utf-8',
        },
      });

      let stdoutData = '';
      let stderrData = '';

      child.stdout.on('data', (chunk) => {
        stdoutData += chunk.toString('utf-8');
      });

      child.stderr.on('data', (chunk) => {
        stderrData += chunk.toString('utf-8');
      });

      child.on('error', (err) => {
        reject(new Error(`Failed to spawn Python parser process: ${err.message}`));
      });

      child.on('close', (code) => {
        if (code !== 0 && !stdoutData.trim()) {
          reject(
            new Error(
              `Parser exited with code ${code}. Stderr: ${stderrData.trim() || 'Unknown error'}`
            )
          );
          return;
        }

        try {
          const parsed = JSON.parse(stdoutData.trim());
          resolve(parsed);
        } catch {
          reject(
            new Error(
              `Failed to parse JSON output from resume parser. Raw output: ${stdoutData.slice(0, 300)}`
            )
          );
        }
      });
    });
  }

  /**
   * Main parsing entrypoint:
   * 1. Validates magic bytes & file integrity.
   * 2. Checks SHA-256 for duplicate processing prevention.
   * 3. Spawns Python PyMuPDF / python-docx engine.
   * 4. Saves structured IParsedResume record to MongoDB.
   * 5. Synchronizes extracted information with CandidateProfile.
   */
  public static async parseResume(options: ParseResumeOptions): Promise<IParsedResume> {
    const startTime = Date.now();
    const { filePath, originalFilename, storedFilename, fileUrl, candidateId, workspaceId, applicationId } =
      options;

    // 1. File verification & File Signature Validation
    const sigValidation = await validateFileSignature(filePath);
    const fileStats = fs.existsSync(filePath) ? fs.statSync(filePath) : { size: 0 };
    const fileHash = fs.existsSync(filePath) ? computeFileHash(filePath) : 'invalid-file';

    // 2. Duplicate Detection: Check if file with same hash already parsed for this candidate
    if (fileHash !== 'invalid-file' && candidateId) {
      const existingParsed = await ParsedResume.findOne({
        fileHash,
        candidateId,
        status: { $in: ['completed', 'manual_review_required'] },
      });

      if (existingParsed) {
        // Associate applicationId if new application
        if (applicationId && !existingParsed.applicationId) {
          existingParsed.applicationId = new mongoose.Types.ObjectId(applicationId);
          await existingParsed.save();
        }
        return existingParsed;
      }
    }

    // 3. Create initial ParsedResume tracking record
    const parsedDoc = new ParsedResume({
      candidateId: candidateId ? new mongoose.Types.ObjectId(candidateId) : undefined,
      workspaceId: workspaceId ? new mongoose.Types.ObjectId(workspaceId) : undefined,
      applicationId: applicationId ? new mongoose.Types.ObjectId(applicationId) : undefined,
      fileUrl,
      originalFilename,
      storedFilename,
      fileSize: fileStats.size,
      mimeType: sigValidation.mimeType,
      fileHash,
      status: 'processing' as ParsingStatus,
    });

    if (!sigValidation.isValid) {
      parsedDoc.status = 'failed';
      parsedDoc.statusMessage = sigValidation.error || 'Invalid file signature or corrupted document';
      parsedDoc.processingTimeMs = Date.now() - startTime;
      await parsedDoc.save();
      return parsedDoc;
    }

    await parsedDoc.save();

    // 4. Run Python Extractor
    try {
      const pyResult = await this.runPythonExtractor(filePath);

      parsedDoc.processingTimeMs = Date.now() - startTime;

      if (!pyResult.success) {
        parsedDoc.status = 'failed';
        parsedDoc.statusMessage = pyResult.error || 'Parsing failed';
        await parsedDoc.save();
        return parsedDoc;
      }

      parsedDoc.status = pyResult.status as ParsingStatus;
      parsedDoc.statusMessage = pyResult.message || '';
      parsedDoc.pageCount = pyResult.page_count || 1;
      parsedDoc.wordCount = pyResult.word_count || 0;
      parsedDoc.charCount = pyResult.char_count || 0;
      parsedDoc.rawText = pyResult.raw_text || '';
      parsedDoc.uncertainFields = pyResult.uncertain_fields || [];

      if (pyResult.parsed_data) {
        parsedDoc.parsedData = {
          name: pyResult.parsed_data.name || { value: '', confidence: 0 },
          email: pyResult.parsed_data.email || { value: '', confidence: 0 },
          phone: pyResult.parsed_data.phone || { value: '', confidence: 0 },
          location: pyResult.parsed_data.location || { value: '', confidence: 0 },
          skills: pyResult.parsed_data.skills || [],
          experience: (pyResult.parsed_data.experience || []).map((exp: any) => ({
            title: exp.title || '',
            company: exp.company || '',
            location: exp.location || '',
            startDate: exp.startDate || '',
            endDate: exp.endDate || '',
            isCurrent: Boolean(exp.isCurrent),
            bullets: exp.bullets || [],
          })),
          education: (pyResult.parsed_data.education || []).map((edu: any) => ({
            institution: edu.institution || '',
            degree: edu.degree || '',
            fieldOfStudy: edu.fieldOfStudy || '',
            graduationYear: edu.graduationYear ? Number(edu.graduationYear) : undefined,
            gpa: edu.gpa || '',
          })),
          projects: (pyResult.parsed_data.projects || []).map((proj: any) => ({
            name: proj.name || '',
            description: proj.description || '',
            technologies: proj.technologies || [],
            url: proj.url || '',
          })),
          certifications: (pyResult.parsed_data.certifications || []).map((cert: any) => ({
            name: cert.name || '',
            issuer: cert.issuer || '',
            year: cert.year ? Number(cert.year) : undefined,
          })),
          links: pyResult.parsed_data.links || {
            linkedIn: '',
            gitHub: '',
            portfolio: '',
          },
        };
      }

      await parsedDoc.save();

      // 5. Connect parsing results to candidate profile if completed or partially extracted
      if (candidateId && (parsedDoc.status === 'completed' || parsedDoc.status === 'manual_review_required')) {
        await this.syncCandidateProfile(candidateId, parsedDoc);
      }

      return parsedDoc;
    } catch (err) {
      parsedDoc.status = 'failed';
      parsedDoc.statusMessage = (err as Error).message || 'Execution error during document parsing';
      parsedDoc.processingTimeMs = Date.now() - startTime;
      await parsedDoc.save();
      return parsedDoc;
    }
  }

  /**
   * Syncs extracted entities to CandidateProfile safely without overwriting user-curated data.
   */
  public static async syncCandidateProfile(
    candidateId: string | mongoose.Types.ObjectId,
    parsed: IParsedResume
  ): Promise<void> {
    try {
      let profile = await CandidateProfile.findOne({ userId: candidateId });
      if (!profile) {
        profile = new CandidateProfile({
          userId: candidateId,
        });
      }

      // Update resume document link
      profile.resumeUrl = parsed.fileUrl;
      profile.resumeFilename = parsed.originalFilename;

      const pData = parsed.parsedData;
      if (!pData) return;

      // Sync links if missing
      if (!profile.linkedInUrl && pData.links?.linkedIn) {
        profile.linkedInUrl = pData.links.linkedIn;
      }
      if (!profile.gitHubUrl && pData.links?.gitHub) {
        profile.gitHubUrl = pData.links.gitHub;
      }
      if (!profile.portfolioUrl && pData.links?.portfolio) {
        profile.portfolioUrl = pData.links.portfolio;
      }

      // Sync phone and location if missing
      if (!profile.phone && pData.phone?.value) {
        profile.phone = pData.phone.value;
      }
      if (!profile.location && pData.location?.value) {
        profile.location = pData.location.value;
      }

      // Merge skills uniquely
      if (pData.skills && pData.skills.length > 0) {
        const existingSkills = new Set(profile.skills || []);
        for (const s of pData.skills) {
          existingSkills.add(s);
        }
        profile.skills = Array.from(existingSkills);
      }

      // If profile has no work experience, populate from parsed
      if ((!profile.experience || profile.experience.length === 0) && pData.experience?.length > 0) {
        profile.experience = pData.experience.map((e) => ({
          title: e.title || 'Software Professional',
          company: e.company || 'Enterprise',
          location: e.location || '',
          startDate: e.startDate || '',
          endDate: e.endDate || '',
          isCurrent: Boolean(e.isCurrent),
          description: (e.bullets || []).join('\n'),
        }));
      }

      // If profile has no education, populate from parsed
      if ((!profile.education || profile.education.length === 0) && pData.education?.length > 0) {
        profile.education = pData.education.map((edu) => ({
          institution: edu.institution,
          degree: edu.degree || '',
          fieldOfStudy: edu.fieldOfStudy || '',
          graduationYear: edu.graduationYear || new Date().getFullYear(),
        }));
      }

      await profile.save();
    } catch (err) {
      console.error('Error synchronizing candidate profile:', err);
    }
  }

  /**
   * Allows manual correction of parsed fields by a recruiter or candidate.
   * Clears uncertainty flags and marks `manuallyEdited: true`.
   */
  public static async applyManualCorrection(
    resumeId: string,
    updates: Partial<IParsedResume['parsedData']>,
    editorUserId?: string
  ): Promise<IParsedResume | null> {
    const resume = await ParsedResume.findById(resumeId);
    if (!resume) return null;

    if (updates.name) {
      resume.parsedData.name = { ...resume.parsedData.name, ...updates.name };
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'name');
    }
    if (updates.email) {
      resume.parsedData.email = { ...resume.parsedData.email, ...updates.email };
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'email');
    }
    if (updates.phone) {
      resume.parsedData.phone = { ...resume.parsedData.phone, ...updates.phone };
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'phone');
    }
    if (updates.location) {
      resume.parsedData.location = { ...resume.parsedData.location, ...updates.location };
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'location');
    }
    if (updates.skills) {
      resume.parsedData.skills = updates.skills;
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'skills');
    }
    if (updates.experience) {
      resume.parsedData.experience = updates.experience as any;
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'experience');
    }
    if (updates.education) {
      resume.parsedData.education = updates.education as any;
      resume.uncertainFields = resume.uncertainFields.filter((f) => f !== 'education');
    }
    if (updates.projects) {
      resume.parsedData.projects = updates.projects as any;
    }
    if (updates.certifications) {
      resume.parsedData.certifications = updates.certifications as any;
    }
    if (updates.links) {
      resume.parsedData.links = { ...resume.parsedData.links, ...updates.links };
    }

    resume.manuallyEdited = true;
    resume.editedAt = new Date();
    if (editorUserId) {
      resume.editedBy = new mongoose.Types.ObjectId(editorUserId);
    }

    // If previously marked manual review required, and key fields now present, transition to completed
    if (resume.status === 'manual_review_required' && resume.uncertainFields.length <= 1) {
      resume.status = 'completed';
    }

    await resume.save();

    // Re-sync with candidate profile if associated
    if (resume.candidateId) {
      await this.syncCandidateProfile(resume.candidateId, resume);
    }

    return resume;
  }
}
