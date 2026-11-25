import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Job } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';

interface ApplyJobModalProps {
  job: Job | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ApplyJobModal({ job, open, onClose, onSuccess }: ApplyJobModalProps) {
  const { user } = useAuth();

  // Personal Info
  const [candidateName, setCandidateName] = useState(user?.name || '');
  const [candidateEmail, setCandidateEmail] = useState(user?.email || '');
  const [candidatePhone, setCandidatePhone] = useState(user?.phone || '');

  // Resume Upload
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFilename, setResumeFilename] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);

  // Experience & Education
  const [experienceYears, setExperienceYears] = useState<number>(3);
  const [skillsText, setSkillsText] = useState('');
  const [degree, setDegree] = useState('Bachelor of Science');
  const [institution, setInstitution] = useState('');

  // Links
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [gitHubUrl, setGitHubUrl] = useState('');

  // Custom Answers
  const [customAnswers, setCustomAnswers] = useState<Record<string, string | number | boolean>>({});

  // Submitting state & error
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successSubmitted, setSuccessSubmitted] = useState(false);

  if (!job) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setResumeFile(file);
    setUploadingResume(true);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await api.post('/applications/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        setResumeUrl(res.data.data.fileUrl);
        setResumeFilename(res.data.data.filename);
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Failed to upload resume document');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!resumeUrl) {
      setErrorMessage('Please upload your resume document before submitting.');
      return;
    }

    // Format custom answers array
    const formattedAnswers = (job.applicationQuestions || []).map((q) => ({
      questionId: q.id,
      question: q.question,
      answer: customAnswers[q.id] !== undefined ? customAnswers[q.id] : '',
    }));

    // Verify required questions
    for (const q of job.applicationQuestions || []) {
      if (q.required) {
        const ans = customAnswers[q.id];
        if (ans === undefined || ans === '') {
          setErrorMessage(`Required question unanswered: "${q.question}"`);
          return;
        }
      }
    }

    const payload = {
      jobId: job._id || job.id,
      candidateName,
      candidateEmail,
      candidatePhone,
      resumeUrl,
      resumeFilename: resumeFilename || resumeFile?.name || 'resume.pdf',
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      experienceYears,
      portfolioUrl,
      linkedInUrl,
      gitHubUrl,
      education: {
        degree,
        institution,
      },
      customAnswers: formattedAnswers,
    };

    setSubmitting(true);
    try {
      const res = await api.post('/applications/submit', payload);
      if (res.data.success) {
        setSuccessSubmitted(true);
        setTimeout(() => {
          onSuccess?.();
          onClose();
          setSuccessSubmitted(false);
        }, 1500);
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Application submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Apply for ${job.title}`}
      description={`Submit your verified credentials and resume to ${(job.workspaceId as any)?.companyName || 'the hiring team'}.`}
      maxWidth="xl"
    >
      <div className="space-y-4 pt-1">
        {successSubmitted ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-foreground">Application Received!</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Your application has been registered and scheduled for AI resume screening. You can track your real-time status in your Applicant Dashboard.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Candidate Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Full Name *"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Ada Lovelace"
              />
              <Input
                label="Email Address *"
                type="email"
                required
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                placeholder="ada@example.com"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Phone Number"
                value={candidatePhone}
                onChange={(e) => setCandidatePhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
              />
              <Input
                label="Years of Relevant Experience"
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(parseInt(e.target.value, 10) || 0)}
              />
            </div>

            {/* Resume Upload Box */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Resume / CV (PDF or DOCX, max 10MB) *
              </label>
              <div className="border border-dashed border-border/80 rounded-xl p-4 bg-secondary/30 flex flex-col items-center justify-center text-center">
                {resumeUrl ? (
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-emerald-400" />
                    <div className="text-left">
                      <div className="text-xs font-semibold text-foreground">{resumeFilename}</div>
                      <div className="text-[10px] text-emerald-400 font-mono">Upload Verified</div>
                    </div>
                    <label className="ml-4 text-[11px] text-primary hover:underline cursor-pointer">
                      Replace
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center">
                    <UploadCloud className="w-6 h-6 text-primary mb-1.5" />
                    <span className="text-xs font-medium text-foreground">
                      {uploadingResume ? 'Uploading...' : 'Click to upload resume document'}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      PDF and DOCX formats accepted
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc"
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={uploadingResume}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Skills & Education */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Key Skills"
                placeholder="Python, React, etc."
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
              <Input
                label="Degree / Qualification"
                placeholder="Bachelor of Science"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
              />
              <Input
                label="University / Institution"
                placeholder="e.g. Stanford University"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
              />
            </div>

            {/* Professional Links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input
                placeholder="Portfolio / Website URL"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
              />
              <Input
                placeholder="LinkedIn Profile URL"
                value={linkedInUrl}
                onChange={(e) => setLinkedInUrl(e.target.value)}
              />
              <Input
                placeholder="GitHub Profile URL"
                value={gitHubUrl}
                onChange={(e) => setGitHubUrl(e.target.value)}
              />
            </div>

            {/* Dynamic Application Questions (if defined by recruiter) */}
            {job.applicationQuestions && job.applicationQuestions.length > 0 && (
              <div className="pt-2 border-t border-border/40 space-y-3">
                <h4 className="text-xs font-bold text-foreground">
                  Role-Specific Questions
                </h4>
                {job.applicationQuestions.map((q) => (
                  <div key={q.id} className="space-y-1">
                    <label className="block text-xs text-foreground font-medium">
                      {q.question} {q.required && <span className="text-destructive">*</span>}
                    </label>
                    {q.type === 'boolean' ? (
                      <div className="flex items-center gap-4 text-xs pt-0.5">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            checked={customAnswers[q.id] === true}
                            onChange={() => setCustomAnswers({ ...customAnswers, [q.id]: true })}
                          />
                          <span>Yes</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            checked={customAnswers[q.id] === false}
                            onChange={() => setCustomAnswers({ ...customAnswers, [q.id]: false })}
                          />
                          <span>No</span>
                        </label>
                      </div>
                    ) : q.type === 'number' ? (
                      <Input
                        type="number"
                        required={q.required}
                        value={customAnswers[q.id] !== undefined ? String(customAnswers[q.id]) : ''}
                        onChange={(e) =>
                          setCustomAnswers({
                            ...customAnswers,
                            [q.id]: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    ) : (
                      <textarea
                        rows={2}
                        required={q.required}
                        value={customAnswers[q.id] !== undefined ? String(customAnswers[q.id]) : ''}
                        onChange={(e) =>
                          setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })
                        }
                        className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
              <Button variant="ghost" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" type="submit" loading={submitting}>
                Submit Application
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
}
