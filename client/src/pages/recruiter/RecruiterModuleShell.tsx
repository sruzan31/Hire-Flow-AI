import { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  UserPlus,
  Search,
  Trash2,
  Building2,
  Bell,
  Sliders,
  CreditCard,
  Check,
  Mail,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { PricingSection } from '@/components/pricing/PricingSection';

interface WorkspaceMember {
  _id: string;
  role: 'owner' | 'admin' | 'recruiter' | 'viewer';
  status: string;
  joinedAt?: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
}

function TeamManagementView() {
  const { workspace, user } = useAuth();
  const wsId = workspace ? (workspace as any)._id || workspace.id : undefined;

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'recruiter' | 'admin' | 'viewer'>('recruiter');
  const [inviting, setInviting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!wsId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/workspaces/${wsId}/members`);
      if (res.data.success) {
        setMembers(res.data.data.members || []);
      }
    } catch (err) {
      console.error('Failed to load workspace members:', err);
    } finally {
      setLoading(false);
    }
  }, [wsId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId || !inviteEmail.trim()) return;
    setInviting(true);
    setFeedbackMsg(null);
    try {
      const res = await api.post(`/workspaces/${wsId}/invites`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      if (res.data.success) {
        setInviteEmail('');
        setInviteOpen(false);
        setFeedbackMsg(`Invitation sent to ${inviteEmail.trim()}.`);
        fetchMembers();
      }
    } catch (err: any) {
      setFeedbackMsg(err?.message || 'Unable to send invitation.');
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    if (!wsId) return;
    try {
      const res = await api.patch(`/workspaces/${wsId}/members/${memberId}`, { role: newRole });
      if (res.data.success) {
        fetchMembers();
      }
    } catch (err: any) {
      setFeedbackMsg(err?.message || 'Could not update member role.');
    }
  };

  const handleRemove = async (memberId: string) => {
    if (!wsId) return;
    try {
      const res = await api.delete(`/workspaces/${wsId}/members/${memberId}`);
      if (res.data.success) {
        fetchMembers();
      }
    } catch (err: any) {
      setFeedbackMsg(err?.message || 'Could not remove member.');
    }
  };

  const filteredMembers = members.filter((m) => {
    const matchesSearch =
      !searchQuery.trim() ||
      m.userId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.userId?.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
            Team Management
          </h1>
          <p className="text-xs text-[#52525B] mt-0.5">
            Manage workspace members, recruiter permissions, and role-based access control.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setInviteOpen(true)}
          className="h-9 px-3.5 text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
          Invite Member
        </Button>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-[10px] bg-[#F4F4F5] border border-[#E4E4E7] text-xs text-[#09090B] flex items-center justify-between">
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-[#52525B] hover:text-[#09090B] text-xs font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary & Filters */}
      <div className="bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team members..."
              className="w-full h-8 pl-9 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-8 px-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
          >
            <option value="all">All Roles</option>
            <option value="owner">Owner</option>
            <option value="admin">Admin</option>
            <option value="recruiter">Recruiter</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>

        <span className="text-xs text-[#52525B] tabular-nums">
          {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
        </span>
      </div>

      {/* Members Table */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-[12px]" />
          <Skeleton className="h-16 w-full rounded-[12px]" />
        </div>
      ) : filteredMembers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
          title="No team members match your filter"
          description="Invite recruiters or hiring managers to collaborate on candidate screening and interviews."
        />
      ) : (
        <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF] overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] font-medium">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Workspace Role</th>
                  <th className="py-3 px-4">Permissions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {filteredMembers.map((m) => {
                  const isSelf = (m.userId?._id || '') === (user?.id || (user as any)?._id);
                  return (
                    <tr key={m._id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#09090B]">{m.userId?.name || 'Member'}</div>
                        <div className="text-[11px] text-[#52525B]">{m.userId?.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        {m.role === 'owner' || isSelf ? (
                          <Badge variant="outline" size="sm" className="capitalize">
                            {m.role}
                          </Badge>
                        ) : (
                          <select
                            aria-label={`Role for ${m.userId?.name}`}
                            value={m.role}
                            onChange={(e) => handleRoleChange(m._id, e.target.value)}
                            className="h-7 px-2 rounded-[6px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] capitalize focus:outline-none focus:border-[#09090B]"
                          >
                            <option value="admin">Admin</option>
                            <option value="recruiter">Recruiter</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#52525B]">
                        {m.role === 'owner' || m.role === 'admin'
                          ? 'Full workspace, billing & team access'
                          : m.role === 'recruiter'
                          ? 'Jobs, screening, pipeline & interviews'
                          : 'Read-only analytics & candidate view'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[#0D9488]/25 bg-[#0D9488]/10 text-[11px] font-medium text-[#0D9488]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
                          {m.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {m.role !== 'owner' && !isSelf ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemove(m._id)}
                            className="h-7 px-2 text-xs text-[#52525B] hover:text-[#09090B]"
                            aria-label={`Remove ${m.userId?.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </Button>
                        ) : (
                          <span className="text-[11px] text-[#A1A1AA]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Invite Modal */}
      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        description="Send an invitation to join this recruitment workspace."
        maxWidth="sm"
      >
        <form onSubmit={handleInvite} className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-medium text-[#52525B]">Work Email</label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="w-full h-9 pl-9 pr-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#52525B]">Role</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="w-full h-9 mt-1 px-2.5 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
            >
              <option value="recruiter">Recruiter — Manage jobs, candidates & interviews</option>
              <option value="admin">Admin — Manage workspace settings & team</option>
              <option value="viewer">Viewer — Read-only access</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button type="button" variant="ghost" size="sm" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={inviting}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

function WorkspaceSettingsView() {
  const { workspace, user, refreshSession } = useAuth();
  const wsId = workspace ? (workspace as any)._id || workspace.id : undefined;

  const [activeCategory, setActiveCategory] = useState<
    'workspace' | 'notifications' | 'ai' | 'billing'
  >('workspace');

  const [companyName, setCompanyName] = useState(workspace?.companyName || workspace?.name || '');
  const [slug, setSlug] = useState(workspace?.slug || '');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<any>(null);

  // Local preference toggles
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [interviewReminders, setInterviewReminders] = useState(true);
  const [aiThreshold, setAiThreshold] = useState(75);

  useEffect(() => {
    setCompanyName(workspace?.companyName || workspace?.name || '');
    setSlug(workspace?.slug || '');
    if (!wsId) return;
    api
      .get(`/workspaces/${wsId}/subscription`)
      .then((res) => {
        if (res.data.success) setSubscription(res.data.data);
      })
      .catch(() => {});
  }, [workspace, wsId]);

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId || !companyName.trim()) return;
    setSaving(true);
    setSavedBanner(null);
    try {
      const res = await api.patch(`/workspaces/${wsId}`, {
        companyName: companyName.trim(),
        name: companyName.trim(),
      });
      if (res.data.success) {
        await refreshSession();
        setSavedBanner('Workspace profile updated.');
      }
    } catch (err: any) {
      setSavedBanner(err?.message || 'Unable to update workspace settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="pb-3 border-b border-[#E4E4E7]">
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#09090B] leading-tight">
          Settings
        </h1>
        <p className="text-xs text-[#52525B] mt-0.5">
          Configure workspace profile, notification preferences, AI screening defaults, and subscription plan.
        </p>
      </div>

      {savedBanner && (
        <div className="p-3 rounded-[10px] bg-[#F4F4F5] border border-[#E4E4E7] text-xs text-[#09090B] flex items-center gap-2">
          <Check className="w-4 h-4" strokeWidth={1.75} />
          <span>{savedBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Nav */}
        <nav className="lg:col-span-3 space-y-1 bg-[#FFFFFF] border border-[#E4E4E7] rounded-[12px] p-2">
          {(
            [
              { id: 'workspace', label: 'Workspace & Profile', icon: Building2 },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'ai', label: 'AI Screening & Workflow', icon: Sliders },
              { id: 'billing', label: 'Subscription & Plan', icon: CreditCard },
            ] as const
          ).map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#6366F1] text-[#FFFFFF]'
                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#171923]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Category Content */}
        <div className="lg:col-span-9 space-y-5">
          {activeCategory === 'workspace' && (
            <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
              <CardHeader className="pb-3 border-b border-[#E4E4E7]">
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  Company & Workspace Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleSaveWorkspace} className="space-y-4 max-w-lg">
                  <div>
                    <label className="text-xs font-medium text-[#52525B]">Company Name</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full h-9 mt-1 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] text-xs text-[#09090B] focus:outline-none focus:border-[#09090B]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#52525B]">Workspace Domain</label>
                    <input
                      type="text"
                      disabled
                      value={`${slug}.hireflow.ai`}
                      className="w-full h-9 mt-1 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#52525B]">Signed-in Account</label>
                    <div className="mt-1 p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-[#09090B]">
                      {user?.name} · {user?.email} ({user?.role})
                    </div>
                  </div>
                  <Button type="submit" size="sm" loading={saving}>
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {activeCategory === 'notifications' && (
            <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
              <CardHeader className="pb-3 border-b border-[#E4E4E7]">
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <label className="flex items-center justify-between gap-4 text-xs cursor-pointer">
                  <div>
                    <div className="font-medium text-[#09090B]">New applicant email alerts</div>
                    <div className="text-[#52525B]">Receive notifications when candidates apply to published roles.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="h-4 w-4 accent-[#18181B]"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 text-xs cursor-pointer pt-3 border-t border-[#E4E4E7]">
                  <div>
                    <div className="font-medium text-[#09090B]">Interview schedule reminders</div>
                    <div className="text-[#52525B]">Notify interviewers before scheduled candidate rounds begin.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={interviewReminders}
                    onChange={(e) => setInterviewReminders(e.target.checked)}
                    className="h-4 w-4 accent-[#18181B]"
                  />
                </label>
              </CardContent>
            </Card>
          )}

          {activeCategory === 'ai' && (
            <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
              <CardHeader className="pb-3 border-b border-[#E4E4E7]">
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  AI Screening & Hiring Workflow Defaults
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 max-w-lg">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#09090B]">Recommended Shortlist Threshold</span>
                    <span className="font-semibold text-[#09090B] tabular-nums">{aiThreshold}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    value={aiThreshold}
                    onChange={(e) => setAiThreshold(Number(e.target.value))}
                    className="w-full accent-[#18181B]"
                  />
                  <p className="text-[11px] text-[#52525B] mt-1">
                    AI scores assist recruiter review; final hiring decisions are always made by recruiters.
                  </p>
                </div>
                <div className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] text-xs space-y-1">
                  <div className="font-medium text-[#09090B]">Default Evaluation Weights</div>
                  <div className="text-[#52525B]">
                    Skills 35% · Experience 25% · Projects 20% · Education 10% · Preferred 10%
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeCategory === 'billing' && (
            <Card className="rounded-[12px] border-[#E4E4E7] bg-[#FFFFFF]">
              <CardHeader className="pb-3 border-b border-[#E4E4E7]">
                <CardTitle className="text-sm font-semibold text-[#09090B]">
                  Subscription & Plan Management
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <PricingSection
                  currentPlanId={subscription?.planId}
                  onPlanChanged={() => refreshSession()}
                  showComparisonTable={false}
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export function RecruiterModuleShell({ moduleKey }: { moduleKey: string }) {
  if (moduleKey === 'team') {
    return <TeamManagementView />;
  }
  if (moduleKey === 'settings') {
    return <WorkspaceSettingsView />;
  }
  return (
    <EmptyState
      icon={<Shield className="w-6 h-6 text-[#09090B]" strokeWidth={1.75} />}
      title={`Module: ${moduleKey}`}
      description="This recruitment module is available from the workspace navigation."
    />
  );
}
