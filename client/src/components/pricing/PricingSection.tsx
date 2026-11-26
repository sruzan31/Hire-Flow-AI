import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Check,
  Minus,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import {
  HIREFLOW_PLANS,
  COMPARISON_CATEGORIES,
  ANNUAL_DISCOUNT_PERCENT,
  PlanDefinition,
} from '@/config/plans.config';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';

export interface PricingSectionProps {
  currentPlanId?: string;
  onPlanChanged?: () => void;
  showComparisonTable?: boolean;
  className?: string;
}

export function PricingSection({
  currentPlanId,
  onPlanChanged,
  showComparisonTable = true,
  className = '',
}: PricingSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [comparisonExpanded, setComparisonExpanded] = useState(false);

  // Enterprise Sales Inquiry Modal
  const [salesModalOpen, setSalesModalOpen] = useState(false);
  const [salesName, setSalesName] = useState('');
  const [salesEmail, setSalesEmail] = useState('');
  const [salesCompany, setSalesCompany] = useState('');
  const [salesTeamSize, setSalesTeamSize] = useState('50-200');
  const [salesMessage, setSalesMessage] = useState('');
  const [salesSubmitting, setSalesSubmitting] = useState(false);
  const [salesSuccess, setSalesSuccess] = useState<string | null>(null);
  const [salesError, setSalesError] = useState<string | null>(null);

  // In-app plan change confirmation modal
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanDefinition | null>(null);
  const [planUpdating, setPlanUpdating] = useState(false);
  const [planUpdateError, setPlanUpdateError] = useState<string | null>(null);
  const [planUpdateSuccess, setPlanUpdateSuccess] = useState<string | null>(null);

  const { user, workspace } = useAuth();
  const navigate = useNavigate();

  const handleSelectPlan = (plan: PlanDefinition) => {
    if (plan.id === 'enterprise') {
      setSalesModalOpen(true);
      return;
    }

    // If logged in as recruiter, offer in-app plan change
    if (user && user.role === 'recruiter' && workspace) {
      setSelectedPlan(plan);
      setPlanUpdateError(null);
      setPlanUpdateSuccess(null);
      setConfirmModalOpen(true);
      return;
    }

    // Otherwise pass selected plan & billing period to registration
    navigate(`/register?plan=${plan.id}&billing=${billingCycle}`);
  };

  const executePlanChange = async () => {
    if (!selectedPlan || !workspace) return;
    setPlanUpdating(true);
    setPlanUpdateError(null);
    setPlanUpdateSuccess(null);

    try {
      const workspaceId = (workspace as any)._id || workspace.id;
      const res = await api.post(`/workspaces/${workspaceId}/subscription/change-plan`, {
        plan: selectedPlan.id,
        billingCycle,
      });

      if (res.data?.success) {
        setPlanUpdateSuccess(res.data.message || `Updated to ${selectedPlan.name} plan.`);
        if (onPlanChanged) onPlanChanged();
        setTimeout(() => {
          setConfirmModalOpen(false);
        }, 1200);
      }
    } catch (err: any) {
      setPlanUpdateError(
        err.response?.data?.message || err.message || 'Failed to update workspace subscription'
      );
    } finally {
      setPlanUpdating(false);
    }
  };

  const handleSalesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalesSubmitting(true);
    setSalesError(null);
    setSalesSuccess(null);

    try {
      const workspaceId = workspace ? (workspace as any)._id || workspace.id : undefined;
      const endpoint = workspaceId
        ? `/workspaces/${workspaceId}/subscription/sales-inquiry`
        : '/public/sales-inquiry';

      const res = await api.post(endpoint, {
        name: salesName,
        email: salesEmail,
        company: salesCompany,
        teamSize: salesTeamSize,
        message: salesMessage,
      });

      setSalesSuccess(res.data.message || 'Consultation request submitted successfully.');
      setTimeout(() => {
        setSalesModalOpen(false);
        setSalesSuccess(null);
        setSalesName('');
        setSalesEmail('');
        setSalesCompany('');
        setSalesMessage('');
      }, 2200);
    } catch (err: any) {
      setSalesError(
        err.response?.data?.message || err.message || 'Failed to submit sales consultation request'
      );
    } finally {
      setSalesSubmitting(false);
    }
  };

  const plans = Object.values(HIREFLOW_PLANS);

  return (
    <div className={`space-y-12 ${className}`}>
      {/* Header & Billing Cycle Toggle */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#2563EB]">
          COMMERCIAL PRICING
        </span>
        <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.025em] text-[#0F172A] leading-[1.1]">
          Predictable plans for every stage of hiring.
        </h2>
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl mx-auto">
          Start with structured AI resume parsing or scale to automated hiring workflows, role-based governance, and enterprise security controls.
        </p>

        {/* Monthly / Annual Billing Toggle */}
        <div className="pt-2 flex flex-col items-center gap-2">
          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex items-center p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-full shadow-xs"
          >
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                billingCycle === 'monthly'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-2 ${
                billingCycle === 'yearly'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <span>Annual</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight ${
                  billingCycle === 'yearly'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-blue-50 text-[#2563EB] border border-blue-200/80'
                }`}
              >
                Save {ANNUAL_DISCOUNT_PERCENT}%
              </span>
            </button>
          </div>
          <span className="text-[11px] font-mono text-[#64748B]">
            {billingCycle === 'yearly'
              ? `Annual billing active — ${ANNUAL_DISCOUNT_PERCENT}% discount applied`
              : `Switch to Annual billing to save ${ANNUAL_DISCOUNT_PERCENT}%`}
          </span>
        </div>
      </div>

      {/* 4 Pricing Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 xl:gap-6 items-stretch">
        {plans.map((plan) => {
          const isGrowth = plan.id === 'growth';
          const isEnterprise = plan.id === 'enterprise';
          const isCurrent = currentPlanId === plan.id;

          const displayPrice = isEnterprise
            ? 'Custom'
            : billingCycle === 'monthly'
            ? `₹${plan.monthlyPriceINR.toLocaleString('en-IN')}`
            : `₹${plan.yearlyMonthlyEquivalentINR.toLocaleString('en-IN')}`;

          const billingSubtext = isEnterprise
            ? 'Custom quotation & SLA arrangement'
            : billingCycle === 'monthly'
            ? 'Billed monthly • Cancel anytime'
            : `₹${plan.annualBillingTotalINR.toLocaleString('en-IN')} billed annually (Save ₹${plan.annualSavingsINR.toLocaleString('en-IN')})`;

          return (
            <motion.div
              key={plan.id}
              whileHover={prefersReducedMotion ? undefined : { y: -6 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={`relative min-w-0 rounded-[24px] p-6 xl:p-7 flex flex-col justify-between h-full transition-all duration-300 backdrop-blur-md ${
                isGrowth
                  ? 'bg-white/95 border-2 border-[#0F172A] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.14)] hover:shadow-[0_26px_60px_-12px_rgba(37,99,235,0.18)] ring-4 ring-[#2563EB]/[0.08] z-10'
                  : 'bg-white/85 border border-[#E2E8F0]/90 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.06)] hover:border-[#94A3B8] hover:bg-white hover:shadow-[0_18px_38px_-10px_rgba(15,23,42,0.12)]'
              }`}
            >
              {/* Most Popular Pill */}
              {isGrowth && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="px-3.5 py-1 rounded-full bg-[#0F172A] text-white text-[10px] font-mono font-bold tracking-wider shadow-sm flex items-center gap-1.5 whitespace-nowrap">
                    <Sparkles className="w-3 h-3 text-[#60A5FA]" />
                    <span>MOST POPULAR</span>
                  </span>
                </div>
              )}

              <div className="flex flex-col flex-1">
                {/* Plan Header */}
                <div className="space-y-2 pb-4">
                  <div className="flex items-center justify-between gap-2 min-h-[24px]">
                    <span
                      className={`text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isGrowth
                          ? 'bg-blue-50 text-[#2563EB] border border-blue-200/80'
                          : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]'
                      }`}
                    >
                      {plan.name}
                    </span>
                    {isCurrent && (
                      <Badge variant="outline" size="sm" className="font-semibold text-[#2563EB] bg-blue-50 border-blue-200">
                        Current Plan
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-[#0F172A] pt-1">{plan.name}</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed md:min-h-[54px]">
                    {plan.tagline}
                  </p>
                </div>

                {/* Pricing Display */}
                <div className="pt-1 pb-5 mb-5 border-b border-[#E2E8F0]/90 md:min-h-[96px] flex flex-col justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl xl:text-[34px] font-extrabold tracking-tight text-[#0F172A] font-mono whitespace-nowrap">
                      {displayPrice}
                    </span>
                    {!isEnterprise && (
                      <span className="text-xs text-[#64748B] font-medium whitespace-nowrap">/ month</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-2 min-h-[30px] leading-snug font-medium">
                    {billingSubtext}
                  </div>
                </div>

                {/* Included Features */}
                <div className="space-y-3 text-xs flex-1">
                  <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B]">
                    Included Capabilities
                  </span>
                  <ul className="space-y-2.5">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[#1E293B] leading-snug">
                        <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                        <span className={idx < 3 ? 'font-semibold text-[#0F172A]' : ''}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* CTA Button */}
              <div className="pt-7 mt-auto">
                <Button
                  variant={isGrowth ? 'primary' : 'outline'}
                  size="lg"
                  onClick={() => handleSelectPlan(plan)}
                  disabled={isCurrent}
                  className={`w-full justify-center font-semibold rounded-xl text-xs active:scale-[0.98] transition-all duration-200 ${
                    isGrowth
                      ? 'bg-[#0F172A] text-white hover:bg-[#1E293B] shadow-sm hover:shadow-md'
                      : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {isCurrent
                    ? 'Active Plan'
                    : isEnterprise
                    ? 'Contact Sales'
                    : user && user.role === 'recruiter'
                    ? `Select ${plan.name}`
                    : `Get Started with ${plan.name}`}
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Expandable Feature Comparison Matrix */}
      {showComparisonTable && (
        <div className="pt-2 space-y-6">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setComparisonExpanded((prev) => !prev)}
              aria-expanded={comparisonExpanded}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#FFFFFF] shadow-xs transition-all"
            >
              <span>{comparisonExpanded ? 'Hide feature comparison' : 'Compare all features'}</span>
              <ChevronDown
                className={`w-4 h-4 text-[#64748B] transition-transform duration-200 ${
                  comparisonExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {comparisonExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="rounded-[24px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-xs overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                        <th className="py-4 px-6 text-xs font-mono font-bold uppercase tracking-wider text-[#64748B] w-[32%]">
                          Capabilities &amp; Quotas
                        </th>
                        <th className="py-4 px-4 text-xs font-bold text-[#0F172A] text-center w-[17%]">
                          Starter
                          <div className="font-mono text-[11px] font-normal text-[#64748B] mt-0.5">
                            {billingCycle === 'monthly'
                              ? '₹999/mo'
                              : `₹${HIREFLOW_PLANS.starter.yearlyMonthlyEquivalentINR}/mo`}
                          </div>
                        </th>
                        <th className="py-4 px-4 text-xs font-bold text-[#0F172A] text-center w-[17%] bg-blue-50/40">
                          Growth
                          <div className="font-mono text-[11px] font-normal text-[#2563EB] mt-0.5">
                            {billingCycle === 'monthly'
                              ? '₹2,499/mo'
                              : `₹${HIREFLOW_PLANS.growth.yearlyMonthlyEquivalentINR.toLocaleString('en-IN')}/mo`}
                          </div>
                        </th>
                        <th className="py-4 px-4 text-xs font-bold text-[#0F172A] text-center w-[17%]">
                          Business
                          <div className="font-mono text-[11px] font-normal text-[#64748B] mt-0.5">
                            {billingCycle === 'monthly'
                              ? '₹5,999/mo'
                              : `₹${HIREFLOW_PLANS.business.yearlyMonthlyEquivalentINR.toLocaleString('en-IN')}/mo`}
                          </div>
                        </th>
                        <th className="py-4 px-4 text-xs font-bold text-[#0F172A] text-center w-[17%]">
                          Enterprise
                          <div className="font-mono text-[11px] font-normal text-[#64748B] mt-0.5">
                            Custom
                          </div>
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E2E8F0] text-xs">
                      {COMPARISON_CATEGORIES.map((category, catIdx) => (
                        <React.Fragment key={catIdx}>
                          <tr className="bg-[#FAF9F6]">
                            <td
                              colSpan={5}
                              className="py-3 px-6 text-[11px] font-mono font-bold uppercase tracking-wider text-[#0F172A]"
                            >
                              {category.category}
                            </td>
                          </tr>

                          {category.features.map((row, rowIdx) => (
                            <tr
                              key={rowIdx}
                              className="hover:bg-[#F8FAFC]/80 transition-colors"
                            >
                              <td className="py-3.5 px-6 font-medium text-[#1E293B]">
                                {row.name}
                              </td>
                              <td className="py-3.5 px-4 text-center font-medium text-[#475569]">
                                {renderFeatureCell(row.starter)}
                              </td>
                              <td className="py-3.5 px-4 text-center font-semibold text-[#0F172A] bg-blue-50/20">
                                {renderFeatureCell(row.growth)}
                              </td>
                              <td className="py-3.5 px-4 text-center font-medium text-[#475569]">
                                {renderFeatureCell(row.business)}
                              </td>
                              <td className="py-3.5 px-4 text-center font-medium text-[#475569]">
                                {renderFeatureCell(row.enterprise)}
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* In-App Plan Switch Confirmation Dialog (No Payment Simulation) */}
      <Dialog
        open={confirmModalOpen}
        onClose={() => !planUpdating && setConfirmModalOpen(false)}
        title={`Switch Workspace Plan to ${selectedPlan?.name}`}
        description="Review your updated workspace quotas before applying this plan change."
      >
        {selectedPlan && (
          <div className="space-y-4 pt-2">
            {planUpdateError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{planUpdateError}</span>
              </div>
            )}

            {planUpdateSuccess && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#2563EB] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{planUpdateSuccess}</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Billing Cycle:</span>
                <span className="font-semibold text-[#0F172A] capitalize">
                  {billingCycle === 'yearly' ? `Annual (${ANNUAL_DISCOUNT_PERCENT}% off)` : 'Monthly'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Recruiter Accounts:</span>
                <span className="font-mono font-bold text-[#0F172A]">
                  {selectedPlan.limits.recruiterAccounts}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Active Jobs Limit:</span>
                <span className="font-mono font-bold text-[#0F172A]">
                  {selectedPlan.limits.activeJobs}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">AI Analyses / Month:</span>
                <span className="font-mono font-bold text-[#0F172A]">
                  {selectedPlan.limits.aiAnalysesPerMonth.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setConfirmModalOpen(false)}
                disabled={planUpdating}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={executePlanChange}
                disabled={planUpdating}
                className="bg-[#0F172A] text-white"
              >
                {planUpdating ? 'Updating Plan...' : 'Confirm Plan Change'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Genuine Enterprise Contact Sales Dialog */}
      <Dialog
        open={salesModalOpen}
        onClose={() => setSalesModalOpen(false)}
        title="Contact Enterprise Sales"
        description="Connect with our team for custom recruiter capacity, job limits, AI processing allowances, and security controls."
      >
        <form onSubmit={handleSalesSubmit} className="space-y-4 pt-2">
          {salesError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{salesError}</span>
            </div>
          )}

          {salesSuccess && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#2563EB] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{salesSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Full Name</label>
              <Input
                type="text"
                required
                placeholder="Jane Doe"
                value={salesName}
                onChange={(e) => setSalesName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Work Email</label>
              <Input
                type="email"
                required
                placeholder="jane@enterprise.com"
                value={salesEmail}
                onChange={(e) => setSalesEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Company Name</label>
              <Input
                type="text"
                required
                placeholder="Acme Global Corporation"
                value={salesCompany}
                onChange={(e) => setSalesCompany(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0F172A]">Organization Size</label>
              <select
                value={salesTeamSize}
                onChange={(e) => setSalesTeamSize(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
              >
                <option value="10-50">10-50 Employees</option>
                <option value="50-200">50-200 Employees</option>
                <option value="200-1000">200-1,000 Employees</option>
                <option value="1000+">1,000+ Employees</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#0F172A]">Requirements</label>
            <textarea
              rows={3}
              placeholder="Tell us about your recruiter seats, active job volume, custom integrations, or security requirements."
              value={salesMessage}
              onChange={(e) => setSalesMessage(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setSalesModalOpen(false)}
              disabled={salesSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={salesSubmitting}
              className="bg-[#0F172A] text-white"
            >
              {salesSubmitting ? 'Submitting...' : 'Request Consultation'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

function renderFeatureCell(val: string | boolean) {
  if (typeof val === 'boolean') {
    return val ? (
      <Check className="w-4 h-4 text-[#2563EB] mx-auto" />
    ) : (
      <Minus className="w-4 h-4 text-[#CBD5E1] mx-auto" />
    );
  }
  return <span className="text-[#0F172A]">{val}</span>;
}
