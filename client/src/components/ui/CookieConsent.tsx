import { useState, useEffect } from 'react';
import { X, ShieldCheck, Check } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Preference switches
  const [analytics, setAnalytics] = useState(true);
  const [functional, setFunctional] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('hireflow-cookies-consent');
    if (!saved) {
      const timer = setTimeout(() => {
        setVisible(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem(
      'hireflow-cookies-consent',
      JSON.stringify({ accepted: true, essential: true, analytics: true, functional: true, timestamp: Date.now() })
    );
    setVisible(false);
  };

  const handleSavePreferences = () => {
    localStorage.setItem(
      'hireflow-cookies-consent',
      JSON.stringify({ accepted: true, essential: true, analytics, functional, timestamp: Date.now() })
    );
    setSettingsOpen(false);
    setVisible(false);
  };

  const handleClose = () => {
    setVisible(false);
  };

  if (!visible && !settingsOpen) return null;

  return (
    <>
      {visible && (
        <aside
          role="region"
          aria-label="Cookie consent banner"
          className="fixed bottom-5 left-5 right-5 sm:left-auto sm:right-6 sm:max-w-md z-50 p-5 rounded-2xl bg-white dark:bg-[#FFFFFF] border border-neutral-200 dark:border-[#E5E5E5] shadow-2xl text-neutral-900 dark:text-[#111111] backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-300"
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-[#111111]/15 text-[#111111] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold tracking-tight">Privacy & Cookie Preferences</h3>
            </div>
            <button
              onClick={handleClose}
              className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white p-1 rounded-md transition"
              aria-label="Close cookie consent banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-neutral-600 dark:text-[#777777] leading-relaxed mb-4">
            We use minimal cookies and local tokens to ensure secure authentication, PyMuPDF parsing telemetry, and factual AI reasoning.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <Button
              size="sm"
              onClick={handleAcceptAll}
              className="flex-1 text-xs h-8 font-semibold"
            >
              Accept All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setVisible(false);
                setSettingsOpen(true);
              }}
              className="text-xs h-8 text-neutral-700 dark:text-[#111111] border-neutral-200 dark:border-[#E5E5E5]"
            >
              Settings
            </Button>
          </div>
        </aside>
      )}

      {/* Cookie Settings Dialog */}
      <Dialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Cookie & Privacy Settings"
        description="Manage cookie preferences and data collection settings for HireFlow AI."
        maxWidth="md"
      >
        <div className="space-y-3.5 pt-2 text-xs">
          {/* Essential */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#F5F6F7] border border-neutral-200 dark:border-[#E5E5E5] flex items-center justify-between">
            <div className="pr-4">
              <div className="font-semibold text-neutral-900 dark:text-[#111111] flex items-center gap-1.5">
                <span>Essential & Authentication Cookies</span>
                <span className="text-[10px] text-[#111111] font-mono font-bold">(Required)</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-[#777777] mt-0.5">
                Necessary for workspace isolation, secure JWT sessions, and document upload validation.
              </p>
            </div>
            <div className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Analytics */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#F5F6F7] border border-neutral-200 dark:border-[#E5E5E5] flex items-center justify-between">
            <div className="pr-4">
              <div className="font-semibold text-neutral-900 dark:text-[#111111]">
                Performance & Telemetry
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-[#777777] mt-0.5">
                Measures document parsing speed, aggregation latency, and candidate funnel conversion rates.
              </p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 dark:border-[#E5E5E5] text-[#111111] focus:ring-0 cursor-pointer"
            />
          </div>

          {/* Functional */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#F5F6F7] border border-neutral-200 dark:border-[#E5E5E5] flex items-center justify-between">
            <div className="pr-4">
              <div className="font-semibold text-neutral-900 dark:text-[#111111]">
                UI Preferences & Theme State
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-[#777777] mt-0.5">
                Preserves dark/light appearance, sidebar collapse state, and preferred sorting filters.
              </p>
            </div>
            <input
              type="checkbox"
              checked={functional}
              onChange={(e) => setFunctional(e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 dark:border-[#E5E5E5] text-[#111111] focus:ring-0 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-[#E5E5E5]">
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSavePreferences}>
              Save Preferences
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
