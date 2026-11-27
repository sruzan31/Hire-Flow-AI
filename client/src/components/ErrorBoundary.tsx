import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Hire Flow AI] Uncaught UI error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] w-full flex items-center justify-center p-6 bg-[#FAFAFA] text-[#09090B]">
          <div className="max-w-md w-full rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center shrink-0">
                <AlertCircle className="w-4 h-4 text-[#09090B]" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#09090B]">
                  {this.props.fallbackTitle || 'Something went wrong'}
                </h2>
                <p className="text-xs text-[#52525B] mt-1">
                  {this.state.error?.message || 'An unexpected error occurred while rendering this view.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-[#E4E4E7]">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] border border-[#E4E4E7] bg-[#FFFFFF] hover:bg-[#F4F4F5] text-xs font-medium text-[#09090B]"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                Try again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center h-8 px-3 rounded-[8px] bg-[#18181B] hover:bg-[#18181B]/90 text-xs font-medium text-[#FFFFFF]"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
