import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.model.js';
import { CandidateProfile } from './models/CandidateProfile.model.js';
import { ParsedResume } from './models/ParsedResume.model.js';
import { validateFileSignature } from './utils/fileSignature.js';

describe('Resume Processing Pipeline & Parsing Engine Integration Tests', () => {
  const app = createApp();
  const fixturesDir = path.resolve(process.cwd(), 'test-fixtures');

  let candidateToken: string;
  let candidateUserId: string;

  beforeAll(async () => {
    await connectDB();

    // Ensure fixtures directory exists
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true });
    }

    // 1. Create Candidate Account for testing
    const candRes = await request(app).post('/api/auth/register').send({
      name: 'Alan Turing',
      email: 'alan.turing.parser@enigma.org',
      password: 'SecurePass123!@#',
      role: 'applicant',
    });
    candidateToken = candRes.body.data.accessToken;
    candidateUserId = candRes.body.data.user.id;

    // 2. Generate Real Test Documents using Python
    const pythonGenScript = `
import fitz
import docx
import os

fixtures_dir = '${fixturesDir}'

# 1. Standard PDF Resume
doc_std = fitz.open()
page1 = doc_std.new_page()
text_std = """Alan Turing
Email: alan.turing.parser@enigma.org | Phone: +1 415-555-0199 | San Francisco, CA
https://linkedin.com/in/alanturing | https://github.com/alanturing

Professional Summary
Senior Machine Learning & Distributed Systems Engineer with 8+ years building scalable architectures.

Technical Skills
Python, TypeScript, React, Docker, Kubernetes, PyTorch, TensorFlow, PostgreSQL, Redis, AWS

Work Experience
Senior Software Engineer - DeepMind
Jan 2021 - Present
- Architected distributed LLM training pipeline reducing latency by 45%
- Led team of 6 engineers building multi-modal foundation models

Software Engineer - Google
Jan 2018 - Dec 2020
- Built distributed storage indexing services in Python and Go
- Deployed microservices on Kubernetes across 4 global regions

Academic Education
Master of Science in Computer Science
Stanford University | 2018 | GPA: 3.95

Certifications
AWS Certified Solutions Architect
"""
page1.insert_text((50, 60), text_std, fontsize=10)
doc_std.save(os.path.join(fixtures_dir, "standard_resume.pdf"))

# 2. Two-Column PDF Resume (PyMuPDF block layout test)
doc_col = fitz.open()
page_col = doc_col.new_page()
left_col = """Grace Hopper
grace.hopper@navy.mil
New York, NY

Skills
Python
Java
SQL
Docker
Linux
"""
right_col = """Professional Experience
Lead Systems Architect - US Navy
2020 - Present
- Designed first compiler infrastructure
- Optimized memory layout

Education
Doctor of Philosophy in Mathematics
Yale University | 1934
"""
page_col.insert_text((50, 60), left_col, fontsize=10)
page_col.insert_text((300, 60), right_col, fontsize=10)
doc_col.save(os.path.join(fixtures_dir, "two_column_resume.pdf"))

# 3. Standard DOCX Resume with Tables
doc_docx = docx.Document()
doc_docx.add_heading('Margaret Hamilton', 0)
doc_docx.add_paragraph('Email: margaret.hamilton@mit.edu | Phone: +1 617-555-0144 | Boston, MA')
doc_docx.add_paragraph('https://github.com/mhamilton')

doc_docx.add_heading('Technical Skills', level=1)
table = doc_docx.add_table(rows=1, cols=2)
hdr_cells = table.rows[0].cells
hdr_cells[0].text = 'Languages: Python, TypeScript, C++, Rust'
hdr_cells[1].text = 'Cloud: AWS, Docker, Kubernetes, Terraform'

doc_docx.add_heading('Professional Experience', level=1)
p = doc_docx.add_paragraph('Director of Software Engineering - Apollo Guidance Computer')
doc_docx.add_paragraph('Jan 2019 - Present')
doc_docx.add_paragraph('- Developed flight software preventing moon landing abort')

doc_docx.add_heading('Academic Education', level=1)
doc_docx.add_paragraph('Bachelor of Arts in Mathematics - University of Michigan | 1958')
doc_docx.save(os.path.join(fixtures_dir, "standard_resume.docx"))

# 4. Sparse / Scanned PDF (< 15 words)
doc_sparse = fitz.open()
page_sp = doc_sparse.new_page()
page_sp.insert_text((100, 100), "Scanned Page Document", fontsize=12)
doc_sparse.save(os.path.join(fixtures_dir, "sparse_scanned_resume.pdf"))
`;

    const scriptFile = path.join(fixturesDir, 'gen_fixtures.py');
    fs.writeFileSync(scriptFile, pythonGenScript);

    // Run Python generation in project python virtual environment
    const pythonBin = fs.existsSync('../resume-parser/venv/bin/python')
      ? path.resolve(process.cwd(), '../resume-parser/venv/bin/python')
      : fs.existsSync('resume-parser/venv/bin/python')
      ? path.resolve(process.cwd(), 'resume-parser/venv/bin/python')
      : 'python3';

    execSync(`"${pythonBin}" "${scriptFile}"`, { stdio: 'inherit' });

    // 5. Generate Corrupted PDF
    fs.writeFileSync(
      path.join(fixturesDir, 'corrupted_resume.pdf'),
      Buffer.from('%PDF-1.4\nCorruptedGarbageData\x00\x01\x02\xff\xfeNotAValidPDFDocumentTrailer')
    );

    // 6. Generate 0-byte Empty PDF
    fs.writeFileSync(path.join(fixturesDir, 'empty_zero_byte.pdf'), Buffer.alloc(0));

    // 7. Generate Spoofed PDF (Text file renamed to .pdf)
    fs.writeFileSync(
      path.join(fixturesDir, 'spoofed_text_file.pdf'),
      Buffer.from('This is a plain text file pretending to be a pdf.')
    );
  });

  afterAll(async () => {
    // Cleanup generated fixtures
    if (fs.existsSync(fixturesDir)) {
      fs.rmSync(fixturesDir, { recursive: true, force: true });
    }
    await disconnectDB();
  });

  it('1. Rejects spoofed file signatures (magic bytes verification)', async () => {
    const spoofedPath = path.join(fixturesDir, 'spoofed_text_file.pdf');
    const validation = await validateFileSignature(spoofedPath);

    expect(validation.isValid).toBe(false);
    expect(validation.detectedType).toBe('unknown');
    expect(validation.error).toContain('File signature does not match');
  });

  it('2. Rejects 0-byte empty files during signature validation', async () => {
    const emptyPath = path.join(fixturesDir, 'empty_zero_byte.pdf');
    const validation = await validateFileSignature(emptyPath);

    expect(validation.isValid).toBe(false);
    expect(validation.error).toContain('0 bytes');
  });

  it('3. Successfully parses a standard PDF resume and extracts entities', async () => {
    const standardPdfPath = path.join(fixturesDir, 'standard_resume.pdf');

    const res = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', standardPdfPath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const resume = res.body.data.resume;
    expect(resume.status).toBe('completed');
    expect(resume.mimeType).toBe('application/pdf');
    expect(resume.wordCount).toBeGreaterThan(40);

    // Verified Candidate details
    expect(resume.parsedData.name.value).toContain('Alan Turing');
    expect(resume.parsedData.email.value).toBe('alan.turing.parser@enigma.org');
    expect(resume.parsedData.phone.value).toContain('415-555-0199');
    expect(resume.parsedData.location.value).toContain('San Francisco, CA');

    // Verified Links
    expect(resume.parsedData.links.linkedIn).toContain('linkedin.com/in/alanturing');
    expect(resume.parsedData.links.gitHub).toContain('github.com/alanturing');

    // Verified Skills extracted from taxonomy
    expect(resume.parsedData.skills).toEqual(
      expect.arrayContaining(['Python', 'TypeScript', 'React', 'Docker', 'Kubernetes', 'PyTorch', 'PostgreSQL', 'AWS'])
    );

    // Verified Experience entries
    expect(resume.parsedData.experience.length).toBeGreaterThanOrEqual(1);

    // Verified Education entry
    expect(resume.parsedData.education.length).toBeGreaterThanOrEqual(1);
    expect(resume.parsedData.education[0].institution).toContain('Stanford University');
    expect(resume.parsedData.education[0].degree).toBe('Master of Science');
  });

  it('4. Successfully parses a two-column PDF resume using layout-aware blocks', async () => {
    const twoColPdfPath = path.join(fixturesDir, 'two_column_resume.pdf');

    const res = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', twoColPdfPath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const resume = res.body.data.resume;
    expect(resume.parsedData.name.value).toContain('Grace Hopper');
    expect(resume.parsedData.email.value).toBe('grace.hopper@navy.mil');
    expect(resume.parsedData.skills).toEqual(
      expect.arrayContaining(['Python', 'Java', 'SQL', 'Docker', 'Linux'])
    );
  });

  it('5. Successfully parses a standard DOCX resume with tables and headings', async () => {
    const docxPath = path.join(fixturesDir, 'standard_resume.docx');

    const res = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', docxPath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const resume = res.body.data.resume;
    expect(resume.mimeType).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    expect(resume.parsedData.name.value).toContain('Margaret Hamilton');
    expect(resume.parsedData.email.value).toBe('margaret.hamilton@mit.edu');
    expect(resume.parsedData.skills).toEqual(
      expect.arrayContaining(['Python', 'TypeScript', 'Rust', 'Docker', 'Kubernetes', 'Terraform'])
    );
  });

  it('6. Flags sparse or scanned PDF documents as manual_review_required', async () => {
    const sparsePath = path.join(fixturesDir, 'sparse_scanned_resume.pdf');

    const res = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', sparsePath);

    expect(res.status).toBe(200);
    const resume = res.body.data.resume;
    expect(resume.status).toBe('manual_review_required');
    expect(resume.uncertainFields.length).toBeGreaterThan(0);
    expect(resume.statusMessage).toContain('insufficient readable text');
  });

  it('7. Handles corrupted PDF files with status: failed without crashing', async () => {
    const corruptPath = path.join(fixturesDir, 'corrupted_resume.pdf');

    const res = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', corruptPath);

    // Corrupted files or failed parsing return 400 or 200 with failed status
    expect([200, 400]).toContain(res.status);
    const resume = res.body.data?.resume;
    expect(resume?.status).toBe('failed');
    expect(res.body.message).toBeDefined();
  });

  it('8. Prevents duplicate processing by checking SHA-256 hash', async () => {
    const standardPdfPath = path.join(fixturesDir, 'standard_resume.pdf');

    // First upload was performed in Test #3
    const resDuplicate = await request(app)
      .post('/api/resumes/upload-and-parse')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', standardPdfPath);

    expect(resDuplicate.status).toBe(200);
    const resume = resDuplicate.body.data.resume;
    expect(resume.status).toBe('completed');

    // Confirm that the database contains only 1 record for this fileHash and candidate
    const count = await ParsedResume.countDocuments({
      fileHash: resume.fileHash,
      candidateId: candidateUserId,
    });
    expect(count).toBe(1);
  });

  it('9. Supports manual correction of parsed fields and clears uncertain flags', async () => {
    const sparsePath = path.join(fixturesDir, 'sparse_scanned_resume.pdf');

    // Find the record created in Test #6
    const sparseResume = await ParsedResume.findOne({
      originalFilename: 'sparse_scanned_resume.pdf',
    });
    expect(sparseResume).toBeDefined();

    const editRes = await request(app)
      .patch(`/api/resumes/${sparseResume!._id}/manual-edit`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        name: { value: 'Corrected Candidate Name', confidence: 1.0 },
        email: { value: 'corrected.candidate@domain.com', confidence: 1.0 },
        skills: ['Python', 'FastAPI', 'MongoDB'],
      });

    expect(editRes.status).toBe(200);
    expect(editRes.body.success).toBe(true);

    const updated = editRes.body.data.resume;
    expect(updated.manuallyEdited).toBe(true);
    expect(updated.parsedData.name.value).toBe('Corrected Candidate Name');
    expect(updated.parsedData.skills).toEqual(['Python', 'FastAPI', 'MongoDB']);
    expect(updated.uncertainFields).not.toContain('name');
    expect(updated.uncertainFields).not.toContain('email');
  });

  it('10. Synchronizes parsed resume skills and details with CandidateProfile', async () => {
    const profile = await CandidateProfile.findOne({ userId: candidateUserId });
    expect(profile).toBeDefined();

    // From Test #3 (standard_resume.pdf), skills should have synchronized
    expect(profile?.skills).toEqual(
      expect.arrayContaining(['Python', 'TypeScript', 'React', 'Docker', 'Kubernetes'])
    );
    expect(profile?.linkedInUrl).toContain('linkedin.com/in/alanturing');
    expect(profile?.gitHubUrl).toContain('github.com/alanturing');
  });
});
