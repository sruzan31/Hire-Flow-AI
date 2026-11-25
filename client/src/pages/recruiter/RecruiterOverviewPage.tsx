import { useState } from 'react';
import {
  Briefcase,
  Users,
  Sparkles,
  Clock,
  Plus,
  ArrowUpRight,
  Filter,
  CheckCircle2,
  Eye,
  MoreVertical,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

const initialCandidates = [
  {
    id: 'c1',
    name: 'Sophia Vance',
    role: 'Senior AI Platform Engineer',
    appliedDate: '2 hours ago',
    score: 94,
    category: 'Strong Match',
    stage: 'Screening',
    experience: '6 yrs',
  },
  {
    id: 'c2',
    name: 'Marcus Brody',
    role: 'Staff Full-Stack Developer',
    appliedDate: 'Yesterday',
    score: 88,
    category: 'Strong Match',
    stage: 'Shortlisted',
    experience: '8 yrs',
  },
  {
    id: 'c3',
    name: 'Elena Rostova',
    role: 'Product Designer (Design Systems)',
    appliedDate: '3 days ago',
    score: 74,
    category: 'Potential Match',
    stage: 'Applied',
    experience: '4 yrs',
  },
  {
    id: 'c4',
    name: 'David Chen',
    role: 'Distributed Systems Lead',
    appliedDate: '4 days ago',
    score: 62,
    category: 'Manual Review',
    stage: 'Interview',
    experience: '5 yrs',
  },
];

export function RecruiterOverviewPage() {
  const [createJobModalOpen, setCreateJobModalOpen] = useState(false);
  const [showLoadingState, setShowLoadingState] = useState(false);
  const [showEmptyState, setShowEmptyState] = useState(false);

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span className="text-foreground">
            <strong>Phase 1 UI Foundation:</strong> Interactive presentation shell. Real database synchronization and Gemini screening connect in Phase 2 through 6.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowLoadingState(!showLoadingState)}
            className="px-2.5 py-1 rounded-md bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-mono transition"
          >
            Toggle Skeletons ({showLoadingState ? 'ON' : 'OFF'})
          </button>
          <button
            onClick={() => setShowEmptyState(!showEmptyState)}
            className="px-2.5 py-1 rounded-md bg-secondary text-muted-foreground hover:text-foreground text-[11px] font-mono transition"
          >
            Toggle Empty State ({showEmptyState ? 'ON' : 'OFF'})
          </button>
        </div>
      </div>

      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Recruitment Overview
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Active candidate pipeline, AI screening results, and hiring velocity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Filter className="w-3.5 h-3.5" />}>
            Filter View
          </Button>
          <Button
            size="sm"
            onClick={() => setCreateJobModalOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Create Job Opening
          </Button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      {showLoadingState ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="hover:border-primary/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Active Jobs</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-foreground">12</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" /> +2 new this week
              </div>
            </CardContent>
          </Card>

          <Card className="hover:border-primary/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Total Candidates</span>
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-foreground">148</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" /> +18 applied today
              </div>
            </CardContent>
          </Card>

          <Card className="hover:border-primary/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-muted-foreground">AI Screened</span>
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-foreground">132</div>
              <div className="text-[11px] text-muted-foreground mt-1">
                92% auto-screened with Gemini
              </div>
            </CardContent>
          </Card>

          <Card className="hover:border-primary/40 transition">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Avg Time to Hire</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-foreground">14 days</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> 4.2x faster than industry
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Candidates Table & AI Screening Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
          <div>
            <CardTitle>Recent Candidate Stream</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live submissions parsed with PyMuPDF and scored by Gemini AI.
            </p>
          </div>
          <Button variant="outline" size="sm">
            View All Candidates
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {showEmptyState ? (
            <EmptyState
              title="No Candidates Found"
              description="Candidates who apply to your published job openings will appear here with AI screening evaluations."
              actionLabel="Create First Job"
              onAction={() => setCreateJobModalOpen(true)}
              className="m-6"
            />
          ) : showLoadingState ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Role Applied</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>AI Score</TableHead>
                  <TableHead>Match Rating</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {initialCandidates.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center font-bold text-xs text-foreground">
                          {c.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{c.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">
                            {c.appliedDate}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-muted-foreground">
                      {c.role}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {c.experience}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-foreground">
                          {c.score}%
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.score >= 85
                                ? 'bg-emerald-400'
                                : c.score >= 70
                                ? 'bg-cyan-400'
                                : 'bg-amber-400'
                            }`}
                            style={{ width: `${c.score}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          c.category === 'Strong Match'
                            ? 'success'
                            : c.category === 'Potential Match'
                            ? 'cyan'
                            : 'warning'
                        }
                        size="sm"
                      >
                        {c.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" size="sm">
                        {c.stage}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Inspect AI Evaluation"
                          onClick={() => alert(`Reviewing candidate: ${c.name}`)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog for Creating a Job Opening */}
      <Dialog
        open={createJobModalOpen}
        onClose={() => setCreateJobModalOpen(false)}
        title="Create New Job Opening"
        description="Define role parameters, candidate requirements, and custom AI evaluation weights."
        maxWidth="lg"
      >
        <div className="space-y-4 pt-2">
          <Input label="Job Title" placeholder="e.g. Lead Full Stack Engineer" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Department" placeholder="Engineering" />
            <Input label="Location" placeholder="Remote / San Francisco" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 tracking-wide mb-1.5">
              Key Candidate Requirements (comma separated)
            </label>
            <textarea
              rows={3}
              placeholder="React, TypeScript, Node.js, Distributed Systems, 5+ years experience"
              className="w-full rounded-lg border border-border/80 bg-secondary/30 px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 text-xs">
            <div className="flex items-center gap-2 font-semibold text-foreground mb-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Default AI Screening Weights</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Skills: 35% | Experience: 25% | Projects: 20% | Education: 10% | Nice-to-have: 10%
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
            <Button variant="outline" size="sm" onClick={() => setCreateJobModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                alert('Job created in UI shell. In Phase 3, this saves to MongoDB.');
                setCreateJobModalOpen(false);
              }}
            >
              Publish Job Opening
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
