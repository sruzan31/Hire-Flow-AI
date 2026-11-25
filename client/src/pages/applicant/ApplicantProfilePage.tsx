import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { CandidateExperience, CandidateEducation } from '@/types';

export function ApplicantProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form Fields
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [gitHubUrl, setGitHubUrl] = useState('');
  const [skillsText, setSkillsText] = useState('');

  const [experiences, setExperiences] = useState<CandidateExperience[]>([]);
  const [educations, setEducations] = useState<CandidateEducation[]>([]);

  // Resume Upload
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFilename, setResumeFilename] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const res = await api.get('/candidate/profile');
        if (res.data.success) {
          const prof = res.data.data.profile;
          setHeadline(prof.headline || '');
          setSummary(prof.summary || '');
          setPhone(prof.phone || '');
          setLocation(prof.location || '');
          setPortfolioUrl(prof.portfolioUrl || '');
          setLinkedInUrl(prof.linkedInUrl || '');
          setGitHubUrl(prof.gitHubUrl || '');
          setSkillsText((prof.skills || []).join(', '));
          setExperiences(prof.experience || []);
          setEducations(prof.education || []);
          setResumeUrl(prof.resumeUrl || '');
          setResumeFilename(prof.resumeFilename || '');
        }
      } catch (err) {
        setErrorMessage((err as Error).message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      setErrorMessage((err as Error).message || 'Resume upload failed');
    } finally {
      setUploadingResume(false);
    }
  };

  const addExperience = () => {
    setExperiences([
      ...experiences,
      {
        title: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        description: '',
      },
    ]);
  };

  const removeExperience = (index: number) => {
    setExperiences(experiences.filter((_, i) => i !== index));
  };

  const updateExperience = (index: number, updates: Partial<CandidateExperience>) => {
    setExperiences(experiences.map((exp, i) => (i === index ? { ...exp, ...updates } : exp)));
  };

  const addEducation = () => {
    setEducations([
      ...educations,
      {
        institution: '',
        degree: '',
        fieldOfStudy: '',
        graduationYear: new Date().getFullYear(),
      },
    ]);
  };

  const removeEducation = (index: number) => {
    setEducations(educations.filter((_, i) => i !== index));
  };

  const updateEducation = (index: number, updates: Partial<CandidateEducation>) => {
    setEducations(educations.map((edu, i) => (i === index ? { ...edu, ...updates } : edu)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const payload = {
      headline,
      summary,
      phone,
      location,
      portfolioUrl,
      linkedInUrl,
      gitHubUrl,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      experience: experiences,
      education: educations,
      resumeUrl,
      resumeFilename,
    };

    try {
      const res = await api.patch('/candidate/profile', payload);
      if (res.data.success) {
        setSuccessMessage('Professional profile updated successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Candidate Profile
            </h1>
            <Badge variant="cyan" size="sm">Career Resume</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Keep your skills, verified experience, and resume updated for automated AI screening.
          </p>
        </div>

        <Button
          size="sm"
          onClick={handleSave}
          loading={saving}
          leftIcon={<Save className="w-3.5 h-3.5" />}
        >
          Save Changes
        </Button>
      </div>

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Basic Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Personal Information & Headline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            label="Professional Headline"
            placeholder="e.g. Senior Full-Stack Engineer | React, TypeScript & Distributed Systems"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone Number"
              placeholder="+1 (555) 234-5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="Current Location"
              placeholder="e.g. London, UK or San Francisco, CA"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Professional Summary
            </label>
            <textarea
              rows={3}
              placeholder="Brief summary of your background, architectural focus, and engineering achievements..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
          </div>
        </CardContent>
      </Card>

      {/* Resume Document Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Master Resume Document</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-4 rounded-xl border border-dashed border-border/80 bg-secondary/20 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-foreground">
                  {resumeFilename || 'No resume uploaded yet'}
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  {resumeUrl ? 'Ready for PyMuPDF parsing' : 'PDF or DOCX (max 10MB)'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground transition"
                >
                  View File
                </a>
              )}
              <label className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer shadow-sm hover:bg-primary/90 transition">
                {uploadingResume ? 'Uploading...' : resumeUrl ? 'Replace Resume' : 'Upload Resume'}
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleResumeUpload}
                  disabled={uploadingResume}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills & Links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Skills & Professional Profiles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            label="Technical Skills (comma separated)"
            placeholder="TypeScript, Python, PyTorch, React, Docker, Kubernetes"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Portfolio URL"
              placeholder="https://myportfolio.dev"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
            />
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              value={linkedInUrl}
              onChange={(e) => setLinkedInUrl(e.target.value)}
            />
            <Input
              label="GitHub URL"
              placeholder="https://github.com/username"
              value={gitHubUrl}
              onChange={(e) => setGitHubUrl(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Work Experience */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-sm">Work Experience</CardTitle>
          <Button variant="outline" size="sm" onClick={addExperience} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add Position
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {experiences.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted-foreground">
              No work experiences added yet.
            </div>
          ) : (
            experiences.map((exp, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-secondary/40 border border-border/60 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">Position #{idx + 1}</span>
                  <Button variant="ghost" size="icon" onClick={() => removeExperience(idx)} className="text-muted-foreground hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    placeholder="Job Title (e.g. Senior Software Engineer)"
                    value={exp.title}
                    onChange={(e) => updateExperience(idx, { title: e.target.value })}
                  />
                  <Input
                    placeholder="Company Name (e.g. DeepMind)"
                    value={exp.company}
                    onChange={(e) => updateExperience(idx, { company: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    placeholder="Location"
                    value={exp.location}
                    onChange={(e) => updateExperience(idx, { location: e.target.value })}
                  />
                  <Input
                    placeholder="Start Date (e.g. Jan 2021)"
                    value={exp.startDate}
                    onChange={(e) => updateExperience(idx, { startDate: e.target.value })}
                  />
                  <Input
                    placeholder="End Date (e.g. Present)"
                    value={exp.endDate}
                    onChange={(e) => updateExperience(idx, { endDate: e.target.value })}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Education */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-sm">Academic Education</CardTitle>
          <Button variant="outline" size="sm" onClick={addEducation} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add Education
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {educations.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted-foreground">
              No education records added yet.
            </div>
          ) : (
            educations.map((edu, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-secondary/40 border border-border/60 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">Education #{idx + 1}</span>
                  <Button variant="ghost" size="icon" onClick={() => removeEducation(idx)} className="text-muted-foreground hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    placeholder="Institution (e.g. MIT, Cambridge)"
                    value={edu.institution}
                    onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                  />
                  <Input
                    placeholder="Degree (e.g. BS in Computer Science)"
                    value={edu.degree}
                    onChange={(e) => updateEducation(idx, { degree: e.target.value })}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
