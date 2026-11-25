import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  CandidateEvaluation,
  ICandidateEvaluation,
  CandidateRecommendation,
  ICriteriaScores,
} from '../models/CandidateEvaluation.model.js';
import { Application } from '../models/Application.model.js';
import { Job, IJob } from '../models/Job.model.js';
import { ParsedResume } from '../models/ParsedResume.model.js';

// Strict Zod schema for validating Gemini structured JSON output
export const criterionScoreSchema = z.object({
  score: z.number().min(0).max(100),
  rationale: z.string().min(1, 'Rationale must be provided'),
  evidence: z.array(z.string()).default([]),
});

export const aiEvaluationOutputSchema = z.object({
  criteriaScores: z.object({
    skills: criterionScoreSchema,
    experience: criterionScoreSchema,
    education: criterionScoreSchema,
    projects: criterionScoreSchema,
    preferredSkills: criterionScoreSchema,
  }),
  strengths: z.array(z.string()).default([]),
  missingRequirements: z.array(z.string()).default([]),
  uncertainties: z.array(z.string()).default([]),
  evidence: z
    .array(
      z.object({
        criterion: z.string(),
        quoteOrFact: z.string(),
      })
    )
    .default([]),
  recommendation: z.enum(['strong_match', 'potential_match', 'manual_review_required']),
});

export type AiEvaluationOutput = z.infer<typeof aiEvaluationOutputSchema>;

export class AiEvaluationService {
  private static promptVersion = 'v1.0';

  /**
   * Cleans and extracts pure JSON from an LLM response string.
   */
  public static extractJsonFromText(rawText: string): any {
    let cleaned = rawText.trim();

    // Strip markdown code fences if present
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    }

    // Find outer curly braces
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    return JSON.parse(cleaned);
  }

  /**
   * Generates a deterministic evaluation for offline/testing scenarios
   * where Gemini API key is unset or in test execution.
   */
  public static generateFactualOfflineEvaluation(
    job: IJob,
    parsedData: any,
    weights: { skills: number; experience: number; education: number; projects: number; preferredSkills: number }
  ): AiEvaluationOutput {
    const candidateSkills: string[] = parsedData?.skills || [];
    const requiredSkills: string[] = job.requiredSkills || [];
    const preferredSkills: string[] = job.preferredSkills || [];

    // Calculate skills overlap
    const matchedSkills = requiredSkills.filter((s) =>
      candidateSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
    );
    const missingSkills = requiredSkills.filter(
      (s) => !candidateSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
    );
    const skillsRatio = requiredSkills.length > 0 ? matchedSkills.length / requiredSkills.length : 1;
    const skillsScore = Math.round(skillsRatio * 100);

    // Calculate preferred skills overlap
    const matchedPreferred = preferredSkills.filter((s) =>
      candidateSkills.some((cs) => cs.toLowerCase() === s.toLowerCase())
    );
    const prefRatio = preferredSkills.length > 0 ? matchedPreferred.length / preferredSkills.length : 0.8;
    const prefScore = Math.round(prefRatio * 100);

    // Experience score
    const experiences = parsedData?.experience || [];
    const expYears = parsedData?.experienceYears || 0;
    let expScore = 70;
    if (experiences.length >= 3 || expYears >= 5) expScore = 95;
    else if (experiences.length >= 2 || expYears >= 3) expScore = 85;
    else if (experiences.length === 1 || expYears >= 1) expScore = 75;
    else if (expYears === 0 && experiences.length === 0) expScore = 40;

    // Education score
    const education = parsedData?.education || [];
    let eduScore = 75;
    if (education.some((e: any) => /master|ph\.?d/i.test(e.degree || ''))) {
      eduScore = 95;
    } else if (education.some((e: any) => /bachelor|b\.?s|b\.?a/i.test(e.degree || ''))) {
      eduScore = 85;
    } else if (education.length === 0) {
      eduScore = 50;
    }

    // Projects score
    const projects = parsedData?.projects || [];
    const projScore = projects.length > 0 ? 90 : candidateSkills.length >= 4 ? 80 : 60;

    // Strengths & Evidence
    const strengths: string[] = [];
    if (matchedSkills.length > 0) {
      strengths.push(`Verified competency in core required tech stack: ${matchedSkills.slice(0, 4).join(', ')}.`);
    }
    if (experiences.length > 0) {
      const firstExp = experiences[0];
      strengths.push(`Direct industry experience as ${firstExp.title} at ${firstExp.company}.`);
    }

    const missingReqs: string[] = [];
    if (missingSkills.length > 0) {
      missingReqs.push(`Missing explicit resume evidence for required skills: ${missingSkills.join(', ')}.`);
    }

    const uncertainties: string[] = [];
    if (education.length === 0) {
      uncertainties.push('No formal academic degree records found in document.');
    }

    const evidence = [
      {
        criterion: 'Technical Skills',
        quoteOrFact: `Extracted skills taxonomy: ${candidateSkills.slice(0, 6).join(', ')}`,
      },
    ];

    if (experiences.length > 0) {
      evidence.push({
        criterion: 'Relevant Experience',
        quoteOrFact: `${experiences[0].title} at ${experiences[0].company} (${experiences[0].startDate || ''} - ${experiences[0].endDate || 'Present'})`,
      });
    }

    // Recommendation
    const weightedSum =
      (skillsScore * weights.skills +
        expScore * weights.experience +
        eduScore * weights.education +
        projScore * weights.projects +
        prefScore * weights.preferredSkills) /
      100;

    let recommendation: CandidateRecommendation = 'potential_match';
    if (weightedSum >= 80 && missingSkills.length <= 1) {
      recommendation = 'strong_match';
    } else if (weightedSum < 60 || missingSkills.length >= 3) {
      recommendation = 'manual_review_required';
    }

    return {
      criteriaScores: {
        skills: {
          score: skillsScore,
          rationale: `Matched ${matchedSkills.length} of ${requiredSkills.length} mandatory skills.`,
          evidence: matchedSkills.map((s) => `Demonstrated skill: ${s}`),
        },
        experience: {
          score: expScore,
          rationale: `Candidate presents ${experiences.length} verified career positions matching domain scope.`,
          evidence: experiences.map((e: any) => `${e.title} at ${e.company}`),
        },
        education: {
          score: eduScore,
          rationale:
            education.length > 0
              ? `Holds ${education[0]?.degree || 'academic credentials'} from ${education[0]?.institution || 'accredited university'}.`
              : 'Education details not explicitly specified.',
          evidence: education.map((e: any) => `${e.degree || 'Degree'} - ${e.institution || 'University'}`),
        },
        projects: {
          score: projScore,
          rationale:
            projects.length > 0
              ? `Showcases ${projects.length} relevant technical projects.`
              : 'Relevant technical experience compensates for standalone project section.',
          evidence: projects.map((p: any) => p.name || 'Project evidence'),
        },
        preferredSkills: {
          score: prefScore,
          rationale: `Candidate covers ${matchedPreferred.length} of ${preferredSkills.length || 1} preferred bonus qualifications.`,
          evidence: matchedPreferred.map((p) => `Preferred asset: ${p}`),
        },
      },
      strengths,
      missingRequirements: missingReqs,
      uncertainties,
      evidence,
      recommendation,
    };
  }

  /**
   * Calls Google Gemini with retry backoff and prompt guardrails.
   */
  private static async callGeminiApi(prompt: string): Promise<string> {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured in server environment');
    }

    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL || 'gemini-1.5-flash',
      generationConfig: {
        temperature: 0.1, // Low temperature for factual, deterministic evaluation
        responseMimeType: 'application/json',
      },
    });

    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        if (text && text.trim()) {
          return text;
        }
      } catch (err) {
        lastError = err as Error;
        // Wait before retry: 500ms, 1500ms
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, attempt * 600));
        }
      }
    }

    throw new Error(`Gemini API failed after 3 attempts: ${lastError?.message || 'Timeout/Network error'}`);
  }

  /**
   * Builds the rigorous recruiter evaluation prompt.
   */
  private static buildPrompt(job: IJob, resumeText: string, parsedData: any): string {
    return `
You are Hire Flow AI's Senior Technical Recruiter and Candidate Evaluation Engine.
Your mission is to evaluate a candidate's verified resume against an open job position with zero hallucination.

### PRINCIPLES & GUARDRAILS:
1. STRICT FACTUAL EVIDENCE: Never invent candidate experience, skills, degrees, or employers.
2. MISSING DATA IS UNKNOWN: If a required competency or credential is not in the resume text, mark it as missing/uncertain with score deduction.
3. EXCLUDE PROTECTED CHARACTERISTICS: Disregard all demographic factors (gender, age, race, nationality, religion, disability, family status). Do not infer personality or psychographic traits.
4. ADVISORY ONLY: Never state that a candidate is automatically disqualified; generate an objective evaluation for human recruiters.

### JOB OPENING:
- Title: ${job.title}
- Department: ${job.department}
- Experience Level: ${job.experienceLevel} (${job.yearsExperience?.min || 0} to ${job.yearsExperience?.max || 'N/A'} years required)
- Education Requirement: ${job.educationLevel}
- Required Technical Skills: ${job.requiredSkills.join(', ')}
- Preferred / Bonus Skills: ${job.preferredSkills?.join(', ') || 'None specified'}
- Job Responsibilities:
${(job.responsibilities || []).map((r) => `  * ${r}`).join('\n')}

### CANDIDATE RESUME EVIDENCE:
Candidate Name: ${parsedData?.name?.value || 'Candidate'}
Email: ${parsedData?.email?.value || 'N/A'}
Phone: ${parsedData?.phone?.value || 'N/A'}
Location: ${parsedData?.location?.value || 'N/A'}
Skills Extracted: ${(parsedData?.skills || []).join(', ')}
Experience Records:
${JSON.stringify(parsedData?.experience || [], null, 2)}
Education Records:
${JSON.stringify(parsedData?.education || [], null, 2)}
Projects:
${JSON.stringify(parsedData?.projects || [], null, 2)}

Full Resume Text:
"""
${resumeText.slice(0, 15000)}
"""

### OUTPUT INSTRUCTIONS:
Respond with a single valid JSON object strictly adhering to this schema:
{
  "criteriaScores": {
    "skills": {
      "score": <0-100 number>,
      "rationale": "<concise explanation citing matches and gaps>",
      "evidence": ["<verifiable quote 1>", "<verifiable quote 2>"]
    },
    "experience": {
      "score": <0-100 number>,
      "rationale": "<evaluation of years, titles, seniority and relevance>",
      "evidence": ["<employer quote / tenure citation>"]
    },
    "education": {
      "score": <0-100 number>,
      "rationale": "<degree level and academic alignment>",
      "evidence": ["<degree/institution citation>"]
    },
    "projects": {
      "score": <0-100 number>,
      "rationale": "<practical software project relevance and technical depth>",
      "evidence": ["<project name or architectural citation>"]
    },
    "preferredSkills": {
      "score": <0-100 number>,
      "rationale": "<coverage of bonus/nice-to-have qualifications>",
      "evidence": ["<preferred skill citation>"]
    }
  },
  "strengths": ["<top key strength 1>", "<top key strength 2>"],
  "missingRequirements": ["<missing requirement 1>", "<gap 2>"],
  "uncertainties": ["<field where information is ambiguous or absent>"],
  "evidence": [
    { "criterion": "<criterion name>", "quoteOrFact": "<exact factual quote from resume>" }
  ],
  "recommendation": "<'strong_match' | 'potential_match' | 'manual_review_required'>"
}
`;
  }

  /**
   * Evaluates a single candidate application.
   */
  public static async evaluateApplication(
    applicationId: string | mongoose.Types.ObjectId,
    triggeredByUserId?: string,
    forceReevaluate = false
  ): Promise<ICandidateEvaluation> {
    const startTime = Date.now();

    // 1. Fetch application, job, and parsed resume
    const application = await Application.findById(applicationId);
    if (!application) {
      throw new Error(`Application ${applicationId} not found`);
    }

    const job = await Job.findById(application.jobId);
    if (!job) {
      throw new Error(`Job ${application.jobId} not found`);
    }

    // Check if evaluation already exists and not forcing re-evaluation
    let evaluation = await CandidateEvaluation.findOne({
      applicationId: application._id,
      jobId: job._id,
    });

    if (evaluation && !forceReevaluate && evaluation.status === 'completed') {
      return evaluation;
    }

    // Find parsed resume
    let parsedResume = application.parsedResumeId
      ? await ParsedResume.findById(application.parsedResumeId)
      : await ParsedResume.findOne({
          $or: [{ applicationId: application._id }, { fileUrl: application.resumeUrl }],
        });

    const parsedData = parsedResume?.parsedData || {
      name: { value: application.candidateName, confidence: 1 },
      email: { value: application.candidateEmail, confidence: 1 },
      phone: { value: application.candidatePhone || '', confidence: 1 },
      skills: application.skills || [],
      experience: [],
      experienceYears: application.experienceYears || 0,
      education: application.education ? [application.education] : [],
      projects: [],
      links: {
        portfolio: application.portfolioUrl || '',
        linkedIn: application.linkedInUrl || '',
        gitHub: application.gitHubUrl || '',
      },
    };

    const rawText = parsedResume?.rawText || application.resumeParsedText || '';

    // Scoring weights from job
    const weights = job.screeningWeights || {
      skills: 35,
      experience: 25,
      education: 10,
      projects: 20,
      preferredSkills: 10,
    };

    // Initialize or update evaluation record to 'evaluating'
    if (!evaluation) {
      evaluation = new CandidateEvaluation({
        applicationId: application._id,
        jobId: job._id,
        candidateId: application.candidateId,
        workspaceId: job.workspaceId,
        parsedResumeId: parsedResume?._id,
        status: 'evaluating',
        weightsUsed: weights,
        criteriaScores: {
          skills: { score: 0, weight: weights.skills, rationale: '', evidence: [] },
          experience: { score: 0, weight: weights.experience, rationale: '', evidence: [] },
          education: { score: 0, weight: weights.education, rationale: '', evidence: [] },
          projects: { score: 0, weight: weights.projects, rationale: '', evidence: [] },
          preferredSkills: { score: 0, weight: weights.preferredSkills, rationale: '', evidence: [] },
        },
      });
    } else {
      evaluation.status = 'evaluating';
      evaluation.weightsUsed = weights;
    }
    await evaluation.save();

    // 2. Perform AI screening
    let output: AiEvaluationOutput;
    let rawResponse = '';

    const useGemini = Boolean(env.GEMINI_API_KEY && env.NODE_ENV !== 'test');

    if (useGemini) {
      try {
        const prompt = this.buildPrompt(job, rawText, parsedData);
        rawResponse = await this.callGeminiApi(prompt);
        const json = this.extractJsonFromText(rawResponse);
        output = aiEvaluationOutputSchema.parse(json);
      } catch (err) {
        evaluation.status = 'failed';
        evaluation.errorDetails = (err as Error).message;
        evaluation.evaluationTimeMs = Date.now() - startTime;
        await evaluation.save();
        throw new Error(`AI Screening failed: ${(err as Error).message}`);
      }
    } else {
      // Deterministic factual evaluation
      output = this.generateFactualOfflineEvaluation(job, parsedData, weights);
      rawResponse = JSON.stringify(output);
    }

    // 3. Mathematical recalculation of overall score to guarantee arithmetic precision
    const c = output.criteriaScores;
    const computedOverall = Math.round(
      (c.skills.score * weights.skills +
        c.experience.score * weights.experience +
        c.education.score * weights.education +
        c.projects.score * weights.projects +
        c.preferredSkills.score * weights.preferredSkills) /
        100
    );

    // Save final scores
    evaluation.status = 'completed';
    evaluation.overallScore = computedOverall;
    evaluation.recommendation = output.recommendation;
    evaluation.criteriaScores = {
      skills: { ...c.skills, weight: weights.skills },
      experience: { ...c.experience, weight: weights.experience },
      education: { ...c.education, weight: weights.education },
      projects: { ...c.projects, weight: weights.projects },
      preferredSkills: { ...c.preferredSkills, weight: weights.preferredSkills },
    };
    evaluation.strengths = output.strengths;
    evaluation.missingRequirements = output.missingRequirements;
    evaluation.uncertainties = output.uncertainties;
    evaluation.evidence = output.evidence;
    evaluation.aiModel = env.GEMINI_MODEL || 'gemini-1.5-flash';
    evaluation.promptVersion = this.promptVersion;
    evaluation.rawResponse = rawResponse;
    evaluation.evaluationTimeMs = Date.now() - startTime;
    await evaluation.save();

    // 4. Update application document with AI score and recommendation
    application.aiScore = computedOverall;
    application.aiRecommendation = output.recommendation;
    await application.save();

    return evaluation;
  }

  /**
   * Evaluates multiple applications in batch.
   */
  public static async evaluateBatch(
    jobId: string,
    applicationIds?: string[],
    triggeredByUserId?: string
  ): Promise<{ total: number; evaluated: number; failed: number; evaluations: ICandidateEvaluation[] }> {
    const job = await Job.findById(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    let query: any = { jobId: job._id };
    if (applicationIds && applicationIds.length > 0) {
      query._id = { $in: applicationIds.map((id) => new mongoose.Types.ObjectId(id)) };
    }

    const applications = await Application.find(query);
    const results: ICandidateEvaluation[] = [];
    let evaluatedCount = 0;
    let failedCount = 0;

    for (const app of applications) {
      try {
        const evalDoc = await this.evaluateApplication(app._id, triggeredByUserId, false);
        results.push(evalDoc);
        evaluatedCount++;
      } catch (err) {
        console.error(`Batch evaluation error on application ${app._id}:`, err);
        failedCount++;
      }
    }

    return {
      total: applications.length,
      evaluated: evaluatedCount,
      failed: failedCount,
      evaluations: results,
    };
  }

  /**
   * Recruiter manual override of score and recommendation.
   */
  public static async overrideEvaluation(
    evaluationId: string,
    overrideData: {
      score?: number;
      recommendation?: CandidateRecommendation;
      reason: string;
    },
    recruiterUserId: string
  ): Promise<ICandidateEvaluation> {
    const evaluation = await CandidateEvaluation.findById(evaluationId);
    if (!evaluation) {
      throw new Error(`Evaluation ${evaluationId} not found`);
    }

    if (!overrideData.reason || overrideData.reason.trim().length === 0) {
      throw new Error('A valid reason must be provided when overriding AI evaluation');
    }

    evaluation.overrideDetails = {
      originalScore: evaluation.overallScore,
      originalRecommendation: evaluation.recommendation,
      overriddenBy: new mongoose.Types.ObjectId(recruiterUserId),
      overriddenAt: new Date(),
      reason: overrideData.reason.trim(),
    };

    if (overrideData.score !== undefined) {
      evaluation.overallScore = Math.max(0, Math.min(100, overrideData.score));
    }
    if (overrideData.recommendation) {
      evaluation.recommendation = overrideData.recommendation;
    }

    evaluation.overridden = true;
    evaluation.status = 'overridden';
    await evaluation.save();

    // Reflect override in application record
    await Application.findByIdAndUpdate(evaluation.applicationId, {
      aiScore: evaluation.overallScore,
      aiRecommendation: evaluation.recommendation,
    });

    return evaluation;
  }
}
