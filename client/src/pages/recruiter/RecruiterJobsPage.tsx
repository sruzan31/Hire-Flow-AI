import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  Sparkles,
  ExternalLink,
  Copy,
  Trash2,
  Play,
  Pause,
  XCircle,
  Edit,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import { Job, JobStatus, ApplicationQuestion, ScreeningWeights } from '@/types';

export function RecruiterJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, published: 0, paused: 0, closed: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Modal State for Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [formTab, setFormTab] = useState<'basics' | 'details' | 'screening' | 'questions'>('basics');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [isRemote, setIsRemote] = useState(true);
  const [employmentType, setEmploymentType] = useState<'full-time' | 'part-time' | 'contract' | 'internship' | 'temporary'>('full-time');
  const [experienceLevel, setExperienceLevel] = useState<'entry' | 'mid' | 'senior' | 'lead' | 'executive'>('senior');
  const [minExpYears, setMinExpYears] = useState(4);
  const [educationLevel, setEducationLevel] = useState<'none' | 'high_school' | 'bachelor' | 'master' | 'doctorate'>('bachelor');
  const [salaryMin, setSalaryMin] = useState(150000);
  const [salaryMax, setSalaryMax] = useState(200000);
  const [salaryCurrency, setSalaryCurrency] = useState('USD');
  const [description, setDescription] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [requiredSkillsText, setRequiredSkillsText] = useState('');
  const [preferredSkillsText, setPreferredSkillsText] = useState('');

  // AI Screening Weights
  const [weights, setWeights] = useState<ScreeningWeights>({
    skills: 35,
    experience: 25,
    projects: 20,
    education: 10,
    preferredSkills: 10,
  });

  // Application Questions
  const [questions, setQuestions] = useState<ApplicationQuestion[]>([]);

  // Delete Dialog state
  const [deleteConfirmJobId, setDeleteConfirmJobId] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/jobs', {
        params: {
          status: activeTab,
          department: departmentFilter,
          search: searchQuery || undefined,
        },
      });
      if (res.data.success) {
        setJobs(res.data.data.jobs);
        setCounts(res.data.data.counts);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, departmentFilter, searchQuery]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const totalWeights =
    weights.skills +
    weights.experience +
    weights.projects +
    weights.education +
    weights.preferredSkills;

  const resetForm = () => {
    setEditingJobId(null);
    setTitle('');
    setDepartment('Engineering');
    setLocation('Remote');
    setIsRemote(true);
    setEmploymentType('full-time');
    setExperienceLevel('senior');
    setMinExpYears(4);
    setEducationLevel('bachelor');
    setSalaryMin(150000);
    setSalaryMax(200000);
    setSalaryCurrency('USD');
    setDescription('');
    setResponsibilitiesText('');
    setRequiredSkillsText('');
    setPreferredSkillsText('');
    setWeights({
      skills: 35,
      experience: 25,
      projects: 20,
      education: 10,
      preferredSkills: 10,
    });
    setQuestions([]);
    setFormTab('basics');
    setFormError(null);
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (job: Job) => {
    setEditingJobId(job._id || job.id);
    setTitle(job.title);
    setDepartment(job.department);
    setLocation(job.location);
    setIsRemote(job.isRemote);
    setEmploymentType(job.employmentType);
    setExperienceLevel(job.experienceLevel);
    setMinExpYears(job.yearsExperience?.min || 0);
    setEducationLevel(job.educationLevel);
    setSalaryMin(job.salary?.min || 0);
    setSalaryMax(job.salary?.max || 0);
    setSalaryCurrency(job.salary?.currency || 'USD');
    setDescription(job.description);
    setResponsibilitiesText(job.responsibilities?.join('\n') || '');
    setRequiredSkillsText(job.requiredSkills?.join(', ') || '');
    setPreferredSkillsText(job.preferredSkills?.join(', ') || '');
    if (job.screeningWeights) {
      setWeights(job.screeningWeights);
    }
    setQuestions(job.applicationQuestions || []);
    setFormTab('basics');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveJob = async (targetStatus: JobStatus) => {
    setFormError(null);

    if (!title.trim()) {
      setFormError('Job title is required');
      setFormTab('basics');
      return;
    }
    if (!description.trim()) {
      setFormError('Job description is required');
      setFormTab('details');
      return;
    }
    const requiredSkills = requiredSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (requiredSkills.length === 0) {
      setFormError('At least one required skill must be specified');
      setFormTab('details');
      return;
    }

    if (totalWeights !== 100) {
      setFormError(`Screening weights must sum to exactly 100% (currently ${totalWeights}%)`);
      setFormTab('screening');
      return;
    }

    const payload = {
      title,
      department,
      location,
      isRemote,
      employmentType,
      experienceLevel,
      yearsExperience: { min: minExpYears },
      educationLevel,
      salary: {
        min: salaryMin,
        max: salaryMax,
        currency: salaryCurrency,
        period: 'yearly',
        isNegotiable: true,
      },
      description,
      responsibilities: responsibilitiesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
      requiredSkills,
      preferredSkills: preferredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      screeningWeights: weights,
      applicationQuestions: questions,
      status: targetStatus,
    };

    setSubmitting(true);
    try {
      if (editingJobId) {
        await api.patch(`/jobs/${editingJobId}`, payload);
      } else {
        await api.post('/jobs', payload);
      }
      setIsModalOpen(false);
      resetForm();
      await fetchJobs();
    } catch (err) {
      setFormError((err as Error).message || 'Failed to save job opening');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (jobId: string, status: JobStatus) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, { status });
      await fetchJobs();
    } catch (err) {
      alert((err as Error).message || 'Failed to change status');
    }
  };

  const handleDuplicateJob = async (jobId: string) => {
    try {
      await api.post(`/jobs/${jobId}/duplicate`);
      await fetchJobs();
    } catch (err) {
      alert((err as Error).message || 'Failed to duplicate job');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await api.delete(`/jobs/${jobId}`);
      setDeleteConfirmJobId(null);
      await fetchJobs();
    } catch (err) {
      alert((err as Error).message || 'Failed to delete job');
    }
  };

  const addQuestion = () => {
    const newQ: ApplicationQuestion = {
      id: `q-${Date.now()}`,
      question: '',
      type: 'text',
      required: false,
    };
    setQuestions([...questions, newQ]);
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id: string, updates: Partial<ApplicationQuestion>) => {
    setQuestions(questions.map((q) => (q.id === id ? { ...q, ...updates } : q)));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Job Openings
            </h1>
            <Badge variant="default" size="sm">
              {counts.all} Total Positions
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage your requisitions, screening criteria, and applicant pipelines.
          </p>
        </div>

        <Button
          size="sm"
          onClick={handleOpenCreateModal}
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Create Job Opening
        </Button>
      </div>

      {/* Filter Tabs & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/60 pb-3">
        {/* Status Pills */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {[
            { id: 'all', label: 'All Jobs', count: counts.all },
            { id: 'published', label: 'Published', count: counts.published },
            { id: 'draft', label: 'Drafts', count: counts.draft },
            { id: 'paused', label: 'Paused', count: counts.paused },
            { id: 'closed', label: 'Closed', count: counts.closed },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === tab.id
                  ? 'bg-secondary text-foreground font-semibold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] font-mono opacity-60">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Search & Department Selector */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search jobs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary w-48 sm:w-56"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-border/80 bg-secondary/30 text-xs text-foreground focus:outline-none"
          >
            <option value="all">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Product">Product</option>
            <option value="Design">Design</option>
            <option value="Operations">Operations</option>
          </select>
        </div>
      </div>

      {/* Jobs Stream */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6 text-primary" />}
          title={activeTab === 'all' ? 'No job openings yet' : `No ${activeTab} job openings`}
          description="Create your first job opening to define role responsibilities and customize Gemini AI candidate screening criteria."
          actionLabel="Create First Job"
          onAction={handleOpenCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {jobs.map((job) => {
            const jobId = job._id || job.id;
            return (
              <Card key={jobId} className="hover:border-primary/40 transition">
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Role Info */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-foreground truncate">
                        {job.title}
                      </h3>
                      <Badge
                        variant={
                          job.status === 'published'
                            ? 'success'
                            : job.status === 'draft'
                            ? 'secondary'
                            : job.status === 'paused'
                            ? 'warning'
                            : 'destructive'
                        }
                        size="sm"
                        className="capitalize"
                      >
                        {job.status}
                      </Badge>
                      <Badge variant="cyan" size="sm">
                        {job.department}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                        {job.location} {job.isRemote && '(Remote)'}
                      </span>
                      <span className="capitalize font-mono">
                        {job.employmentType.replace('-', ' ')}
                      </span>
                      {job.salary && (
                        <span className="font-mono text-foreground font-semibold flex items-center gap-0.5">
                          ${(job.salary.min / 1000).toFixed(0)}k - ${(job.salary.max / 1000).toFixed(0)}k
                        </span>
                      )}
                      <span className="text-[10px] font-mono">
                        Screening: Skills {job.screeningWeights.skills}% / Exp {job.screeningWeights.experience}% / Proj {job.screeningWeights.projects}%
                      </span>
                    </div>

                    {/* Required Skills tags */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {job.requiredSkills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-secondary text-[11px] font-mono text-muted-foreground"
                        >
                          {skill}
                        </span>
                      ))}
                      {job.requiredSkills.length > 5 && (
                        <span className="text-[10px] text-muted-foreground self-center font-mono">
                          +{job.requiredSkills.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle: Metrics */}
                  <div className="flex items-center gap-4 px-4 py-2 rounded-xl bg-secondary/30 border border-border/50 shrink-0 text-center">
                    <div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        {job.applicationsCount}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Applicants</div>
                    </div>
                    <div className="w-px h-6 bg-border/60" />
                    <div>
                      <div className="text-sm font-bold font-mono text-foreground">
                        {job.viewsCount}
                      </div>
                      <div className="text-[10px] text-muted-foreground">Views</div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    {job.status === 'published' ? (
                      <Link to={`/jobs/${job.slug}`} target="_blank">
                        <Button variant="ghost" size="icon" title="View Public Page">
                          <ExternalLink className="w-4 h-4 text-[#FF6B02]" />
                        </Button>
                      </Link>
                    ) : null}

                    <Button
                      variant="ghost"
                      size="icon"
                      title="Edit Job Opening"
                      onClick={() => handleOpenEditModal(job)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      title="Duplicate as Draft"
                      onClick={() => handleDuplicateJob(jobId)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>

                    {job.status === 'published' ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Pause Job"
                        onClick={() => handleStatusChange(jobId, 'paused')}
                      >
                        <Pause className="w-4 h-4 text-amber-400" />
                      </Button>
                    ) : job.status === 'paused' || job.status === 'draft' ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Publish Job"
                        onClick={() => handleStatusChange(jobId, 'published')}
                      >
                        <Play className="w-4 h-4 text-emerald-400" />
                      </Button>
                    ) : null}

                    {job.status !== 'closed' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Close Position"
                        onClick={() => handleStatusChange(jobId, 'closed')}
                      >
                        <XCircle className="w-4 h-4 text-rose-400" />
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      title="Delete Job"
                      onClick={() => setDeleteConfirmJobId(jobId)}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-rose-400" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Job Modal */}
      <Dialog
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingJobId ? 'Edit Job Opening' : 'Create New Job Opening'}
        description="Configure role requirements, custom application questions, and Gemini AI screening weights."
        maxWidth="2xl"
      >
        <div className="space-y-4 pt-1">
          {formError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Form Tabs */}
          <div className="grid grid-cols-4 p-1 rounded-xl bg-secondary/50 border border-border/60 text-xs font-semibold">
            {[
              { id: 'basics', label: '1. Basic Info' },
              { id: 'details', label: '2. Role Details' },
              { id: 'screening', label: '3. AI Weights' },
              { id: 'questions', label: '4. Questions' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormTab(tab.id as any)}
                className={`py-1.5 rounded-lg transition ${
                  formTab === tab.id
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Basics */}
          {formTab === 'basics' && (
            <div className="space-y-3">
              <Input
                label="Job Title"
                placeholder="e.g. Senior Distributed Systems Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Department"
                  placeholder="e.g. Platform Engineering"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                />
                <Input
                  label="Location"
                  placeholder="e.g. San Francisco, CA or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Employment Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as any)}
                    className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Seniority Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as any)}
                    className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="entry">Entry Level</option>
                    <option value="mid">Mid Level</option>
                    <option value="senior">Senior Level</option>
                    <option value="lead">Lead / Staff</option>
                    <option value="executive">Director / VP</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Minimum Years
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={minExpYears}
                    onChange={(e) => setMinExpYears(parseInt(e.target.value, 10) || 0)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Salary Min ($/year)"
                  type="number"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(parseInt(e.target.value, 10) || 0)}
                />
                <Input
                  label="Salary Max ($/year)"
                  type="number"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(parseInt(e.target.value, 10) || 0)}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="remoteCheckbox"
                  checked={isRemote}
                  onChange={(e) => setIsRemote(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/20"
                />
                <label htmlFor="remoteCheckbox" className="text-xs text-muted-foreground select-none cursor-pointer">
                  Eligible for remote candidates worldwide
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: Details */}
          {formTab === 'details' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Job Description *
                </label>
                <textarea
                  rows={4}
                  placeholder="Detailed overview of the team, mission, and day-to-day impact..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Required Skills (comma separated) *
                </label>
                <Input
                  placeholder="React, TypeScript, Node.js, Distributed Systems"
                  value={requiredSkillsText}
                  onChange={(e) => setRequiredSkillsText(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Preferred / Nice-to-Have Skills (comma separated)
                </label>
                <Input
                  placeholder="Framer Motion, Gemini API, Docker, GraphQL"
                  value={preferredSkillsText}
                  onChange={(e) => setPreferredSkillsText(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Key Responsibilities (one per line)
                </label>
                <textarea
                  rows={3}
                  placeholder="Lead core frontend architecture&#10;Collaborate with product managers and designers&#10;Mentor junior engineers"
                  value={responsibilitiesText}
                  onChange={(e) => setResponsibilitiesText(e.target.value)}
                  className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Screening Weights */}
          {formTab === 'screening' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-secondary/50 border border-border/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF6B02]" />
                  <div>
                    <h4 className="text-xs font-bold text-foreground">
                      Gemini Evaluation Weight Balancer
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Weights determine candidate match score calculation. Must sum to 100%.
                    </p>
                  </div>
                </div>

                <Badge
                  variant={totalWeights === 100 ? 'success' : 'destructive'}
                  size="md"
                  className="font-mono"
                >
                  Total: {totalWeights}%
                </Badge>
              </div>

              <div className="space-y-3">
                {[
                  { key: 'skills', label: 'Technical & Required Skills', value: weights.skills },
                  { key: 'experience', label: 'Verified Experience & Seniority', value: weights.experience },
                  { key: 'projects', label: 'Real Projects & Portfolios', value: weights.projects },
                  { key: 'education', label: 'Academic Education & Degrees', value: weights.education },
                  { key: 'preferredSkills', label: 'Preferred & Bonus Skills', value: weights.preferredSkills },
                ].map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{item.label}</span>
                      <span className="font-mono font-bold text-primary">{item.value}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={item.value}
                      onChange={(e) =>
                        setWeights({
                          ...weights,
                          [item.key]: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Application Questions */}
          {formTab === 'questions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Custom questions candidates must answer during submission.
                </span>
                <Button size="sm" variant="outline" onClick={addQuestion} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Add Question
                </Button>
              </div>

              {questions.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-xl">
                  No custom application questions configured. Candidates will only submit their resume and contact info.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-start gap-2.5 text-xs"
                    >
                      <span className="font-mono text-muted-foreground font-bold mt-2">
                        {idx + 1}.
                      </span>
                      <div className="flex-1 space-y-2">
                        <Input
                          placeholder="e.g. Why are you interested in this role?"
                          value={q.question}
                          onChange={(e) => updateQuestion(q.id, { question: e.target.value })}
                        />
                        <div className="flex items-center gap-3">
                          <select
                            value={q.type}
                            onChange={(e) => updateQuestion(q.id, { type: e.target.value as any })}
                            className="bg-card border border-border/80 rounded-md px-2 py-1 text-xs"
                          >
                            <option value="text">Text Response</option>
                            <option value="number">Numeric Answer</option>
                            <option value="boolean">Yes / No</option>
                          </select>
                          <label className="flex items-center gap-1.5 text-muted-foreground cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={q.required}
                              onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                              className="rounded border-border text-primary"
                            />
                            <span>Required</span>
                          </label>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeQuestion(q.id)}
                        className="text-muted-foreground hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-border/40">
            <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={submitting}
                onClick={() => handleSaveJob('draft')}
              >
                Save as Draft
              </Button>
              <Button
                size="sm"
                loading={submitting}
                onClick={() => handleSaveJob('published')}
              >
                Publish Job Opening
              </Button>
            </div>
          </div>
        </div>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteConfirmJobId)}
        onClose={() => setDeleteConfirmJobId(null)}
        title="Delete Job Opening?"
        description="Are you sure you want to delete this position? This action cannot be undone."
        maxWidth="sm"
      >
        <div className="flex items-center justify-end gap-2 pt-3">
          <Button variant="outline" size="sm" onClick={() => setDeleteConfirmJobId(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => deleteConfirmJobId && handleDeleteJob(deleteConfirmJobId)}
          >
            Confirm Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
