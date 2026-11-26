import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Trash2,
  Play,
  Pause,
  XCircle,
  Edit,
  MapPin,
  AlertCircle,
  DollarSign,
  Eye,
  Clock,
  TrendingUp,
  LayoutGrid,
  List,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/services/api';
import {
  Job,
  JobStatus,
  EmploymentType,
  ExperienceLevel,
  EducationLevel,
  ApplicationQuestion,
  ScreeningWeights,
  JobPerformanceMetrics,
} from '@/types';

export function RecruiterJobsPage() {
  // Primary Data State
  const [jobs, setJobs] = useState<Job[]>([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, published: 0, paused: 0, closed: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Controls
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [workplaceFilter, setWorkplaceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'applicationsCount' | 'title'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobsCount, setTotalJobsCount] = useState(0);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [formTab, setFormTab] = useState<'basics' | 'details' | 'screening' | 'questions'>('basics');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [workplaceType, setWorkplaceType] = useState<'remote' | 'hybrid' | 'on-site'>('remote');
  const [location, setLocation] = useState('Remote');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('full-time');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('senior');
  const [minExpYears, setMinExpYears] = useState(4);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('bachelor');
  const [vacancies, setVacancies] = useState(1);
  const [deadline, setDeadline] = useState('');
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

  // Job Details & Performance Inspector Drawer/Modal
  const [inspectJob, setInspectJob] = useState<Job | null>(null);
  const [inspectMetrics, setInspectMetrics] = useState<JobPerformanceMetrics | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  // Confirmation Modals
  const [deleteConfirmJobId, setDeleteConfirmJobId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch Jobs List from Backend
  const fetchJobs = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await api.get('/jobs', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          department: departmentFilter !== 'all' ? departmentFilter : undefined,
          search: searchQuery || undefined,
          sortBy,
          sortOrder,
          page,
          limit: 12,
        },
      });

      if (res.data.success) {
        setJobs(res.data.data.jobs || []);
        setCounts(res.data.data.counts || { all: 0, draft: 0, published: 0, paused: 0, closed: 0 });
        setTotalPages(res.data.data.pagination?.totalPages || 1);
        setTotalJobsCount(res.data.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, departmentFilter, searchQuery, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Total Screening Weights Sum
  const totalWeights =
    Number(weights.skills) +
    Number(weights.experience) +
    Number(weights.projects) +
    Number(weights.education) +
    Number(weights.preferredSkills);

  // Reset Create / Edit Form
  const resetForm = () => {
    setEditingJobId(null);
    setTitle('');
    setDepartment('Engineering');
    setWorkplaceType('remote');
    setLocation('Remote');
    setEmploymentType('full-time');
    setExperienceLevel('senior');
    setMinExpYears(4);
    setEducationLevel('bachelor');
    setVacancies(1);
    setDeadline('');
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
    setWorkplaceType(job.workplaceType || (job.isRemote ? 'remote' : 'on-site'));
    setLocation(job.location);
    setEmploymentType(job.employmentType);
    setExperienceLevel(job.experienceLevel);
    setMinExpYears(job.yearsExperience?.min || 0);
    setEducationLevel(job.educationLevel);
    setVacancies(job.vacancies || 1);
    setDeadline(job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '');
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

  // Inspect Job Details and Performance
  const handleInspectJob = async (job: Job) => {
    setInspectJob(job);
    setInspectMetrics(null);
    setInspectLoading(true);
    try {
      const jobId = job._id || job.id;
      const res = await api.get(`/jobs/${jobId}`);
      if (res.data.success) {
        setInspectJob(res.data.data.job);
        setInspectMetrics(res.data.data.metrics || null);
      }
    } catch (err) {
      console.error('Failed to load job performance metrics:', err);
    } finally {
      setInspectLoading(false);
    }
  };

  // Save Job (Draft or Published)
  const handleSaveJob = async (targetStatus: JobStatus) => {
    setFormError(null);

    if (!title.trim()) {
      setFormError('Job title is required');
      setFormTab('basics');
      return;
    }
    if (!description.trim()) {
      setFormError('Job description is required (min 10 characters)');
      setFormTab('details');
      return;
    }
    const requiredSkills = requiredSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (requiredSkills.length === 0) {
      setFormError('At least one required skill is needed');
      setFormTab('details');
      return;
    }

    if (totalWeights !== 100) {
      setFormError(`AI screening weights must total exactly 100% (currently ${totalWeights}%)`);
      setFormTab('screening');
      return;
    }

    const payload = {
      title: title.trim(),
      department,
      location: location.trim(),
      isRemote: workplaceType === 'remote',
      workplaceType,
      vacancies: Number(vacancies) || 1,
      deadline: deadline || undefined,
      employmentType,
      experienceLevel,
      yearsExperience: { min: Number(minExpYears) || 0 },
      educationLevel,
      salary: {
        min: Number(salaryMin) || 0,
        max: Number(salaryMax) || 0,
        currency: salaryCurrency,
        period: 'yearly',
        isNegotiable: true,
      },
      description: description.trim(),
      responsibilities: responsibilitiesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
      requiredSkills,
      preferredSkills: preferredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      screeningWeights: {
        skills: Number(weights.skills),
        experience: Number(weights.experience),
        projects: Number(weights.projects),
        education: Number(weights.education),
        preferredSkills: Number(weights.preferredSkills),
      },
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
      await fetchJobs(true);
    } catch (err) {
      setFormError((err as Error).message || 'Failed to save job requisition');
    } finally {
      setSubmitting(false);
    }
  };

  // Status Change (Publish / Pause / Close)
  const handleStatusChange = async (jobId: string, status: JobStatus) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, { status });
      await fetchJobs(true);
      if (inspectJob && (inspectJob._id === jobId || inspectJob.id === jobId)) {
        setInspectJob((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err) {
      alert((err as Error).message || 'Failed to change job status');
    }
  };

  // Duplicate Job
  const handleDuplicateJob = async (jobId: string) => {
    try {
      const res = await api.post(`/jobs/${jobId}/duplicate`);
      if (res.data.success) {
        await fetchJobs(true);
      }
    } catch (err) {
      alert((err as Error).message || 'Failed to duplicate job opening');
    }
  };

  // Delete Job
  const handleDeleteJob = async () => {
    if (!deleteConfirmJobId) return;
    setDeleting(true);
    try {
      await api.delete(`/jobs/${deleteConfirmJobId}`);
      setDeleteConfirmJobId(null);
      if (inspectJob && (inspectJob._id === deleteConfirmJobId || inspectJob.id === deleteConfirmJobId)) {
        setInspectJob(null);
      }
      await fetchJobs(true);
    } catch (err) {
      alert((err as Error).message || 'Failed to delete job opening');
    } finally {
      setDeleting(false);
    }
  };

  // Filtered jobs by workplace client-side if chosen
  const displayedJobs = jobs.filter((j) => {
    if (workplaceFilter === 'all') return true;
    return j.workplaceType === workplaceFilter || (workplaceFilter === 'remote' && j.isRemote);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. TOP HEADER & METRIC OVERVIEW */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#E5E5E5]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              Job Requisitions & Pipeline Management
            </h1>
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live ATS
            </span>
          </div>
          <p className="text-xs text-[#777777] mt-0.5">
            Configure role requisitions, set weighted AI screening criteria, and monitor applicant pipelines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchJobs(true)}
            disabled={refreshing}
            className="h-9 px-3 text-xs text-[#777777] hover:text-[#111111]"
            title="Refresh jobs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#111111]' : ''}`} />
          </Button>

          <Button
            size="sm"
            onClick={handleOpenCreateModal}
            className="h-9 px-4 text-xs font-semibold shadow-md shadow-xs"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create New Job
          </Button>
        </div>
      </div>

      {/* Metric Cards (Total, Active, Draft, Closed) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-[#111111]/50 transition cursor-pointer ${
            statusFilter === 'all' ? 'border-[#111111] ring-1 ring-[#FF6B02]/30' : ''
          }`}
        >
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-semibold text-[#777777]">Total Requisitions</span>
            <div className="w-7 h-7 rounded-lg bg-[#111111]/15 text-[#111111] flex items-center justify-center">
              <Briefcase className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#111111]">
            {counts.all}
          </div>
          <div className="text-[10px] text-[#777777] mt-1">Across all hiring pipelines</div>
        </Card>

        <Card
          onClick={() => setStatusFilter('published')}
          className={`p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-emerald-500/50 transition cursor-pointer ${
            statusFilter === 'published' ? 'border-emerald-500 ring-1 ring-emerald-500/30' : ''
          }`}
        >
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-semibold text-[#777777]">Active & Published</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Play className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-400">
            {counts.published}
          </div>
          <div className="text-[10px] text-emerald-400/80 mt-1">Accepting applicants</div>
        </Card>

        <Card
          onClick={() => setStatusFilter('draft')}
          className={`p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-amber-500/50 transition cursor-pointer ${
            statusFilter === 'draft' ? 'border-amber-500 ring-1 ring-amber-500/30' : ''
          }`}
        >
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-semibold text-[#777777]">Draft Requisitions</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-amber-400">
            {counts.draft}
          </div>
          <div className="text-[10px] text-amber-400/80 mt-1">Pending review & weights</div>
        </Card>

        <Card
          onClick={() => setStatusFilter('closed')}
          className={`p-4 rounded-2xl bg-[#FFFFFF] border-[#E5E5E5] hover:border-rose-500/50 transition cursor-pointer ${
            statusFilter === 'closed' ? 'border-rose-500 ring-1 ring-rose-500/30' : ''
          }`}
        >
          <div className="flex items-center justify-between pb-1">
            <span className="text-[11px] font-semibold text-[#777777]">Closed / Paused</span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center">
              <Pause className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-rose-400">
            {counts.closed + counts.paused}
          </div>
          <div className="text-[10px] text-[#777777] mt-1">Ingestion halted</div>
        </Card>
      </div>

      {/* 2. SEARCH, FILTERS & CONTROLS */}
      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E5E5] flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#777777] pointer-events-none" />
          <input
            type="text"
            placeholder="Search by title, department, or required skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#E5E5E5] bg-[#F5F6F7] text-xs text-[#111111] placeholder:text-[#777777] focus:outline-none focus:border-[#111111] focus:bg-[#FFFFFF] transition"
          />
        </div>

        {/* Filters & Toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Department Filter */}
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Product">Product</option>
            <option value="Design">Design</option>
            <option value="Marketing">Marketing</option>
            <option value="Sales">Sales</option>
            <option value="Operations">Operations</option>
          </select>

          {/* Workplace Filter */}
          <select
            value={workplaceFilter}
            onChange={(e) => setWorkplaceFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Workplace Types</option>
            <option value="remote">Remote Only</option>
            <option value="hybrid">Hybrid</option>
            <option value="on-site">On-Site</option>
          </select>

          {/* Sort Control */}
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split('-');
              setSortBy(sb as any);
              setSortOrder(so as any);
            }}
            className="h-9 px-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
            <option value="applicationsCount-desc">Highest Applicants</option>
            <option value="title-asc">Title (A-Z)</option>
          </select>

          {/* View Mode Toggle */}
          <div className="inline-flex p-0.5 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition ${
                viewMode === 'grid' ? 'bg-[#111111] text-white' : 'text-[#777777] hover:text-[#111111]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition ${
                viewMode === 'table' ? 'bg-[#111111] text-white' : 'text-[#777777] hover:text-[#111111]'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. JOB LISTINGS (GRID OR TABLE) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl bg-[#FFFFFF]" />
          ))}
        </div>
      ) : displayedJobs.length === 0 ? (
        <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] p-12 text-center">
          <Briefcase className="w-12 h-12 text-[#292532] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#111111]">No Job Openings Found</h3>
          <p className="text-xs text-[#777777] max-w-md mx-auto mt-1">
            {searchQuery || statusFilter !== 'all' || departmentFilter !== 'all'
              ? 'No jobs match your current search or filters. Try adjusting your search criteria.'
              : 'Create your first job opening to start receiving applicants and screening candidates with Gemini AI.'}
          </p>
          <div className="mt-5">
            <Button size="sm" onClick={handleOpenCreateModal} leftIcon={<Plus className="w-4 h-4" />}>
              Create New Job Opening
            </Button>
          </div>
        </Card>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedJobs.map((job) => {
            const jobId = job._id || job.id;
            return (
              <Card
                key={jobId}
                className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] hover:border-[#111111]/50 transition duration-200 flex flex-col justify-between overflow-hidden group shadow-lg"
              >
                <div className="p-5">
                  {/* Status & Department Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E5E5]/60">
                    <span className="text-[11px] font-mono font-semibold text-[#111111] uppercase tracking-wider">
                      {job.department}
                    </span>
                    <Badge
                      variant={
                        job.status === 'published'
                          ? 'success'
                          : job.status === 'draft'
                          ? 'warning'
                          : job.status === 'paused'
                          ? 'cyan'
                          : 'destructive'
                      }
                      size="sm"
                    >
                      {job.status}
                    </Badge>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => handleInspectJob(job)}
                    className="text-base font-bold text-[#111111] group-hover:text-[#111111] transition cursor-pointer truncate"
                    title={job.title}
                  >
                    {job.title}
                  </h3>

                  {/* Metadata Row */}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-[#777777]">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#111111]" />
                      {job.location} {job.isRemote && '(Remote)'}
                    </span>
                    <span>•</span>
                    <span className="capitalize">{job.employmentType}</span>
                    <span>•</span>
                    <span className="capitalize">{job.experienceLevel}</span>
                  </div>

                  {/* Salary & Vacancies */}
                  <div className="mt-2 text-xs font-mono text-[#111111]">
                    {job.salary && (job.salary.min > 0 || job.salary.max > 0) ? (
                      <span>
                        ${job.salary.min.toLocaleString()} - ${job.salary.max.toLocaleString()} {job.salary.currency}
                      </span>
                    ) : (
                      <span className="text-[#777777]">Competitive compensation</span>
                    )}
                  </div>

                  {/* Required Skills Chips */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {job.requiredSkills?.slice(0, 3).map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-[#F5F6F7] border border-[#E5E5E5] text-[10px] text-[#111111] font-mono"
                      >
                        {skill}
                      </span>
                    ))}
                    {job.requiredSkills && job.requiredSkills.length > 3 && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] text-[#777777]">
                        +{job.requiredSkills.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 border-t border-[#E5E5E5] bg-[#F5F6F7]/50 flex items-center justify-between text-xs">
                  <div
                    onClick={() => handleInspectJob(job)}
                    className="cursor-pointer group-hover:text-[#111111] transition"
                  >
                    <div className="text-sm font-bold font-mono text-[#111111]">
                      {job.applicationsCount || 0}
                    </div>
                    <div className="text-[10px] text-[#777777]">Applications</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleInspectJob(job)}
                      className="h-8 px-2.5 text-xs text-[#777777] hover:text-[#111111]"
                      title="Inspect Job & Performance"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1 text-[#111111]" />
                      <span>Details</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditModal(job)}
                      className="h-8 px-2 text-xs"
                      title="Edit Job"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicateJob(jobId)}
                      className="h-8 px-2 text-xs text-[#777777] hover:text-[#111111]"
                      title="Duplicate Requisition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirmJobId(jobId)}
                      className="h-8 px-2 text-xs text-rose-400 hover:bg-rose-500/10"
                      title="Delete Requisition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <Card className="rounded-2xl border-[#E5E5E5] bg-[#FFFFFF] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-[#E5E5E5] bg-[#F5F6F7]/60">
                <TableHead className="text-xs text-[#777777]">Job Opening & Department</TableHead>
                <TableHead className="text-xs text-[#777777]">Workplace & Type</TableHead>
                <TableHead className="text-xs text-[#777777]">Status</TableHead>
                <TableHead className="text-xs text-[#777777]">Applicants</TableHead>
                <TableHead className="text-xs text-[#777777]">AI Weights</TableHead>
                <TableHead className="text-xs text-[#777777]">Created</TableHead>
                <TableHead className="text-xs text-[#777777] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedJobs.map((job) => {
                const jobId = job._id || job.id;
                return (
                  <TableRow
                    key={jobId}
                    className="border-b border-[#E5E5E5]/60 hover:bg-[#F5F6F7]/40 transition"
                  >
                    <TableCell>
                      <div
                        onClick={() => handleInspectJob(job)}
                        className="cursor-pointer"
                      >
                        <div className="font-bold text-xs text-[#111111] hover:text-[#111111] transition">
                          {job.title}
                        </div>
                        <div className="text-[10px] text-[#777777]">{job.department}</div>
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-[#111111]">
                      <div>{job.location}</div>
                      <div className="text-[10px] text-[#777777] capitalize">
                        {job.workplaceType || (job.isRemote ? 'Remote' : 'On-Site')} • {job.employmentType}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          job.status === 'published'
                            ? 'success'
                            : job.status === 'draft'
                            ? 'warning'
                            : job.status === 'paused'
                            ? 'cyan'
                            : 'destructive'
                        }
                        size="sm"
                      >
                        {job.status}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <span className="font-mono font-bold text-xs text-[#111111]">
                        {job.applicationsCount || 0}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="text-[10px] font-mono text-[#777777]">
                        S:{job.screeningWeights?.skills}% E:{job.screeningWeights?.experience}% P:{job.screeningWeights?.projects}%
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-[#777777] font-mono">
                      {new Date(job.createdAt).toLocaleDateString()}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleInspectJob(job)}
                          className="h-7 px-2 text-xs text-[#777777] hover:text-[#111111]"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1 text-[#111111]" />
                          Inspect
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEditModal(job)}
                          className="h-7 px-2 text-xs"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDuplicateJob(jobId)}
                          className="h-7 px-2 text-xs text-[#777777]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirmJobId(jobId)}
                          className="h-7 px-2 text-xs text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#777777] pt-2">
          <div>
            Showing page {page} of {totalPages} ({totalJobsCount} total requisitions)
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="h-8 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="h-8 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* 4. CREATE / EDIT MULTI-SECTION JOB MODAL */}
      <Dialog
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingJobId ? 'Edit Job Requisition' : 'Create New Job Opening'}
        description="Configure role prerequisites, factual candidate requirements, and custom AI evaluation weights."
        maxWidth="xl"
      >
        <div className="space-y-4">
          {/* Tab Navigation */}
          <div className="flex border-b border-[#E5E5E5] text-xs">
            <button
              onClick={() => setFormTab('basics')}
              className={`px-4 py-2 border-b-2 font-medium transition ${
                formTab === 'basics'
                  ? 'border-[#111111] text-[#111111] font-bold'
                  : 'border-transparent text-[#777777] hover:text-[#111111]'
              }`}
            >
              1. Role Basics
            </button>
            <button
              onClick={() => setFormTab('details')}
              className={`px-4 py-2 border-b-2 font-medium transition ${
                formTab === 'details'
                  ? 'border-[#111111] text-[#111111] font-bold'
                  : 'border-transparent text-[#777777] hover:text-[#111111]'
              }`}
            >
              2. Description & Skills
            </button>
            <button
              onClick={() => setFormTab('screening')}
              className={`px-4 py-2 border-b-2 font-medium transition ${
                formTab === 'screening'
                  ? 'border-[#111111] text-[#111111] font-bold'
                  : 'border-transparent text-[#777777] hover:text-[#111111]'
              }`}
            >
              3. AI Screening Weights ({totalWeights}%)
            </button>
            <button
              onClick={() => setFormTab('questions')}
              className={`px-4 py-2 border-b-2 font-medium transition ${
                formTab === 'questions'
                  ? 'border-[#111111] text-[#111111] font-bold'
                  : 'border-transparent text-[#777777] hover:text-[#111111]'
              }`}
            >
              4. Application Questions ({questions.length})
            </button>
          </div>

          {/* Form Error Banner */}
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* TAB 1: ROLE BASICS */}
          {formTab === 'basics' && (
            <div className="space-y-3.5 pt-1">
              <Input
                label="Job Title *"
                placeholder="e.g. Staff Full Stack Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">Department *</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Product">Product</option>
                    <option value="Design">Design</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Sales">Sales</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">Workplace Type</label>
                  <select
                    value={workplaceType}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setWorkplaceType(val);
                    }}
                    className="w-full h-9 px-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="on-site">On-Site</option>
                  </select>
                </div>

                <Input
                  label="Location *"
                  placeholder="e.g. Remote, San Francisco, CA"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">Employment Type</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="full-time">Full-Time</option>
                    <option value="part-time">Part-Time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                    <option value="temporary">Temporary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">Seniority Level</label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="entry">Entry Level</option>
                    <option value="mid">Mid Level</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead</option>
                    <option value="executive">Executive</option>
                  </select>
                </div>

                <Input
                  label="Min Experience (Years)"
                  type="number"
                  min={0}
                  value={minExpYears}
                  onChange={(e) => setMinExpYears(Number(e.target.value))}
                />

                <Input
                  label="Vacancies"
                  type="number"
                  min={1}
                  value={vacancies}
                  onChange={(e) => setVacancies(Number(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  label="Application Deadline (Optional)"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />

                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">Educational Requirement</label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg bg-[#F5F6F7] border border-[#E5E5E5] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                  >
                    <option value="none">No Degree Required</option>
                    <option value="high_school">High School Diploma</option>
                    <option value="bachelor">Bachelor's Degree</option>
                    <option value="master">Master's Degree</option>
                    <option value="doctorate">Doctorate / Ph.D.</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DESCRIPTION & SKILLS */}
          {formTab === 'details' && (
            <div className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#111111] mb-1">Job Description *</label>
                <textarea
                  rows={4}
                  placeholder="Provide an overview of the role mission, team context, and key objectives..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-[#F5F6F7] px-3.5 py-2 text-xs text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111111] mb-1">Key Responsibilities (One per line)</label>
                <textarea
                  rows={3}
                  placeholder="Architect high-performance distributed microservices&#10;Lead sprint planning and technical design reviews"
                  value={responsibilitiesText}
                  onChange={(e) => setResponsibilitiesText(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-[#F5F6F7] px-3.5 py-2 text-xs text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">
                    Required Skills * (Comma separated)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="React, TypeScript, Node.js, Distributed Systems"
                    value={requiredSkillsText}
                    onChange={(e) => setRequiredSkillsText(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-[#F5F6F7] px-3.5 py-2 text-xs text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">
                    Preferred / Nice-to-Have Skills (Comma separated)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Docker, Kubernetes, Redis, PyMuPDF, GraphQL"
                    value={preferredSkillsText}
                    onChange={(e) => setPreferredSkillsText(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-[#F5F6F7] px-3.5 py-2 text-xs text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                <div className="text-xs font-semibold text-[#111111] mb-2 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-[#111111]" />
                  <span>Annual Compensation Range</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Input
                    label="Min Salary ($)"
                    type="number"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(Number(e.target.value))}
                  />
                  <Input
                    label="Max Salary ($)"
                    type="number"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(Number(e.target.value))}
                  />
                  <Input
                    label="Currency"
                    value={salaryCurrency}
                    onChange={(e) => setSalaryCurrency(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AI SCREENING WEIGHTS */}
          {formTab === 'screening' && (
            <div className="space-y-4 pt-1">
              <div className="p-3.5 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#111111]">
                    Total Evaluation Matrix Weight
                  </div>
                  <div className="text-[11px] text-[#777777]">
                    Weights dictate how Gemini 1.5 calculates normalized 0-100 scores. Must total 100%.
                  </div>
                </div>
                <div
                  className={`text-lg font-bold font-mono px-3 py-1 rounded-lg ${
                    totalWeights === 100
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {totalWeights}% / 100%
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">Core Technical Skills</div>
                    <div className="text-[10px] text-[#777777]">Proficiency in required tech stack & tools</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights.skills}
                      onChange={(e) => setWeights({ ...weights, skills: Number(e.target.value) })}
                      className="w-16 h-8 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs font-mono text-center text-[#111111] focus:border-[#111111]"
                    />
                    <span className="text-xs text-[#777777] font-mono">%</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">Verified Domain Experience</div>
                    <div className="text-[10px] text-[#777777]">Years in relevant engineering environments</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights.experience}
                      onChange={(e) => setWeights({ ...weights, experience: Number(e.target.value) })}
                      className="w-16 h-8 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs font-mono text-center text-[#111111] focus:border-[#111111]"
                    />
                    <span className="text-xs text-[#777777] font-mono">%</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">Shipped Projects & Codebases</div>
                    <div className="text-[10px] text-[#777777]">Architecture complexity and impact citations</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights.projects}
                      onChange={(e) => setWeights({ ...weights, projects: Number(e.target.value) })}
                      className="w-16 h-8 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs font-mono text-center text-[#111111] focus:border-[#111111]"
                    />
                    <span className="text-xs text-[#777777] font-mono">%</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">Educational Requirements</div>
                    <div className="text-[10px] text-[#777777]">Relevant computer science degree or equivalent</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights.education}
                      onChange={(e) => setWeights({ ...weights, education: Number(e.target.value) })}
                      className="w-16 h-8 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs font-mono text-center text-[#111111] focus:border-[#111111]"
                    />
                    <span className="text-xs text-[#777777] font-mono">%</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">Preferred / Bonus Niceties</div>
                    <div className="text-[10px] text-[#777777]">Additional tool mastery and portfolio strength</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights.preferredSkills}
                      onChange={(e) => setWeights({ ...weights, preferredSkills: Number(e.target.value) })}
                      className="w-16 h-8 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs font-mono text-center text-[#111111] focus:border-[#111111]"
                    />
                    <span className="text-xs text-[#777777] font-mono">%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: APPLICATION QUESTIONS */}
          {formTab === 'questions' && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[#777777]">
                  Custom questionnaire answered by candidates upon applying.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const newQ: ApplicationQuestion = {
                      id: `q-${Date.now()}`,
                      question: '',
                      type: 'text',
                      required: false,
                    };
                    setQuestions([...questions, newQ]);
                  }}
                  className="h-7 text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Question
                </Button>
              </div>

              {questions.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] text-center text-xs text-[#777777]">
                  No custom questions added. Candidates will only submit their resume and contact profile.
                </div>
              ) : (
                questions.map((q, idx) => (
                  <div key={q.id} className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="e.g. How many years have you worked with React & TypeScript in production?"
                        value={q.question}
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[idx].question = e.target.value;
                          setQuestions(updated);
                        }}
                        className="flex-1 h-8 px-3 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs text-[#111111] focus:border-[#111111]"
                      />
                      <button
                        onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                        className="text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <select
                        value={q.type}
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[idx].type = e.target.value as any;
                          setQuestions(updated);
                        }}
                        className="h-7 px-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-[11px] text-[#111111]"
                      >
                        <option value="text">Short Answer Text</option>
                        <option value="boolean">Yes / No</option>
                        <option value="number">Numeric Input</option>
                      </select>

                      <label className="flex items-center gap-1.5 text-[11px] text-[#777777] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) => {
                            const updated = [...questions];
                            updated[idx].required = e.target.checked;
                            setQuestions(updated);
                          }}
                          className="rounded border-[#E5E5E5] bg-[#FFFFFF] text-[#111111] focus:ring-0"
                        />
                        <span>Required field</span>
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-[#E5E5E5]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSaveJob('draft')}
                loading={submitting}
              >
                Save as Draft
              </Button>
              <Button
                size="sm"
                onClick={() => handleSaveJob('published')}
                loading={submitting}
                className="font-bold shadow-md shadow-xs"
              >
                {editingJobId ? 'Update & Publish' : 'Publish Job Opening'}
              </Button>
            </div>
          </div>
        </div>
      </Dialog>

      {/* 5. JOB DETAILS & DATABASE PERFORMANCE INSPECTOR (DRAWER/MODAL) */}
      {inspectJob && (
        <Dialog
          open={Boolean(inspectJob)}
          onClose={() => setInspectJob(null)}
          title={`Job Inspection: ${inspectJob.title}`}
          description={`Requisition in ${inspectJob.department} • Status: ${inspectJob.status.toUpperCase()}`}
          maxWidth="2xl"
        >
          <div className="space-y-6 pt-1 max-h-[75vh] overflow-y-auto pr-1">
            {/* Quick Status Bar & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    inspectJob.status === 'published'
                      ? 'success'
                      : inspectJob.status === 'draft'
                      ? 'warning'
                      : inspectJob.status === 'paused'
                      ? 'cyan'
                      : 'destructive'
                  }
                  size="md"
                >
                  {inspectJob.status.toUpperCase()}
                </Badge>
                <span className="text-xs text-[#777777]">
                  Published: {inspectJob.publishedAt ? new Date(inspectJob.publishedAt).toLocaleDateString() : 'Draft only'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {inspectJob.status !== 'published' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(inspectJob._id || inspectJob.id, 'published')}
                    className="h-8 text-xs text-emerald-400 border-emerald-500/30"
                  >
                    <Play className="w-3.5 h-3.5 mr-1" /> Publish
                  </Button>
                )}
                {inspectJob.status === 'published' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(inspectJob._id || inspectJob.id, 'paused')}
                    className="h-8 text-xs text-cyan-400 border-cyan-500/30"
                  >
                    <Pause className="w-3.5 h-3.5 mr-1" /> Pause
                  </Button>
                )}
                {inspectJob.status !== 'closed' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(inspectJob._id || inspectJob.id, 'closed')}
                    className="h-8 text-xs text-rose-400 border-rose-500/30"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" /> Close Job
                  </Button>
                )}

                <Button
                  size="sm"
                  onClick={() => {
                    handleOpenEditModal(inspectJob);
                    setInspectJob(null);
                  }}
                  className="h-8 text-xs"
                >
                  <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                </Button>
              </div>
            </div>

            {/* PERFORMANCE SECTION (DATABASE-BACKED METRICS) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#111111]" />
                  <h4 className="text-sm font-bold text-[#111111]">
                    Live Requisition Performance (MongoDB Grounded)
                  </h4>
                </div>
                <Link to="/recruiter/pipeline">
                  <Button size="sm" variant="outline" className="h-7 text-xs text-[#111111]">
                    Open Pipeline Board
                  </Button>
                </Link>
              </div>

              {inspectLoading ? (
                <div className="grid grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-20 rounded-xl bg-[#F5F6F7]" />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 4 Performance Metric Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                      <span className="text-[10px] text-[#777777]">Total Ingested</span>
                      <div className="text-xl font-bold font-mono text-[#111111]">
                        {inspectMetrics?.totalApplications ?? inspectJob.applicationsCount ?? 0}
                      </div>
                      <div className="text-[9px] text-emerald-400 mt-0.5">Applications received</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                      <span className="text-[10px] text-[#777777]">Shortlisted Pool</span>
                      <div className="text-xl font-bold font-mono text-[#111111]">
                        {inspectMetrics?.shortlistedCount ?? 0}
                      </div>
                      <div className="text-[9px] text-[#777777] mt-0.5">High AI match score</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                      <span className="text-[10px] text-[#777777]">Interview Conversion</span>
                      <div className="text-xl font-bold font-mono text-cyan-400">
                        {inspectMetrics?.interviewConversion ?? 0}%
                      </div>
                      <div className="text-[9px] text-cyan-400/80 mt-0.5">
                        {inspectMetrics?.interviewCount ?? 0} interviewed
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                      <span className="text-[10px] text-[#777777]">Offer Conversion</span>
                      <div className="text-xl font-bold font-mono text-emerald-400">
                        {inspectMetrics?.offerConversion ?? 0}%
                      </div>
                      <div className="text-[9px] text-emerald-400/80 mt-0.5">
                        {inspectMetrics?.selectedCount ?? 0} selected
                      </div>
                    </div>
                  </div>

                  {/* Hiring Pipeline Breakdown Bar */}
                  <div className="p-4 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                    <div className="text-xs font-semibold text-[#111111] mb-2 flex items-center justify-between">
                      <span>Pipeline Funnel Distribution</span>
                      <span className="font-mono text-[11px] text-[#777777]">
                        {inspectMetrics?.totalApplications || 0} Total in Flow
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Applied</div>
                        <div className="font-mono font-bold text-[#111111]">
                          {inspectMetrics?.pipelineSummary?.applied ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Screening</div>
                        <div className="font-mono font-bold text-[#111111]">
                          {inspectMetrics?.pipelineSummary?.screening ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Shortlisted</div>
                        <div className="font-mono font-bold text-[#111111]">
                          {inspectMetrics?.pipelineSummary?.shortlisted ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Interview</div>
                        <div className="font-mono font-bold text-cyan-400">
                          {inspectMetrics?.pipelineSummary?.interview ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Selected</div>
                        <div className="font-mono font-bold text-emerald-400">
                          {inspectMetrics?.pipelineSummary?.selected ?? 0}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5]">
                        <div className="text-[10px] text-[#777777]">Rejected</div>
                        <div className="font-mono font-bold text-rose-400">
                          {inspectMetrics?.pipelineSummary?.rejected ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 14-Day Application Velocity Sparkline */}
                  {inspectMetrics?.applicationTrends && inspectMetrics.applicationTrends.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5]">
                      <div className="text-xs font-semibold text-[#111111] mb-2">
                        Application Ingestion Trends (Last 14 Days)
                      </div>
                      <div className="h-32 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={inspectMetrics.applicationTrends}>
                            <defs>
                              <linearGradient id="jobTrendGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#FF6B02" stopOpacity={0.4} />
                                <stop offset="95%" stopColor="#FF6B02" stopOpacity={0.0} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="date" stroke="#77717F" fontSize={9} tickLine={false} />
                            <YAxis stroke="#77717F" fontSize={9} tickLine={false} allowDecimals={false} />
                            <Tooltip
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  return (
                                    <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E5E5E5] text-xs">
                                      <div className="text-[10px] text-[#777777] font-mono">{label}</div>
                                      <div className="font-bold text-[#111111]">{payload[0].value} Applications</div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="count"
                              stroke="#FF6B02"
                              fillOpacity={1}
                              fill="url(#jobTrendGrad)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Role Prerequisites & Description */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-[#111111]">Requisition Specifications</h4>
              <div className="p-4 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] space-y-3 text-xs">
                <div>
                  <span className="text-[#777777] block mb-1">Description</span>
                  <p className="text-[#111111] leading-relaxed whitespace-pre-line">{inspectJob.description}</p>
                </div>

                {inspectJob.responsibilities && inspectJob.responsibilities.length > 0 && (
                  <div>
                    <span className="text-[#777777] block mb-1">Key Responsibilities</span>
                    <ul className="list-disc list-inside space-y-1 text-[#111111]">
                      {inspectJob.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <span className="text-[#777777] block mb-1.5">Required Competencies & Skills</span>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectJob.requiredSkills?.map((skill, i) => (
                      <Badge key={i} variant="default" size="sm">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                {inspectJob.preferredSkills && inspectJob.preferredSkills.length > 0 && (
                  <div>
                    <span className="text-[#777777] block mb-1.5">Preferred Nice-to-Haves</span>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectJob.preferredSkills.map((skill, i) => (
                        <Badge key={i} variant="secondary" size="sm">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Public Link & Sharing */}
            <div className="p-3.5 rounded-xl bg-[#F5F6F7] border border-[#E5E5E5] flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-[#111111]">Public Application URL</div>
                <div className="text-[10px] text-[#777777] font-mono">/jobs/{inspectJob.slug}</div>
              </div>
              <Link to={`/jobs/${inspectJob.slug}`} target="_blank">
                <Button variant="outline" size="sm" className="h-7 text-xs">
                  <ExternalLink className="w-3.5 h-3.5 mr-1 text-[#111111]" />
                  Preview Public View
                </Button>
              </Link>
            </div>
          </div>
        </Dialog>
      )}

      {/* 6. DELETE CONFIRMATION MODAL */}
      <Dialog
        open={Boolean(deleteConfirmJobId)}
        onClose={() => setDeleteConfirmJobId(null)}
        title="Delete Job Requisition?"
        description="Are you sure you want to permanently delete this job opening? This will also remove associated screening criteria and pipeline tracking."
        maxWidth="sm"
      >
        <div className="space-y-4 pt-2">
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 inline mr-1 text-rose-400" />
            This action cannot be undone. Any candidates already associated with this job will retain their application records.
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E5E5]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmJobId(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteJob}
              loading={deleting}
            >
              Confirm Deletion
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
