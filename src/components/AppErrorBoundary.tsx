import React from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected workspace rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Keep lightweight console trace for diagnostics without exposing raw stack in UI
    console.error('[AppErrorBoundary] Caught rendering error:', error, info?.componentStack);
  }

  handleRecoverWorkspace = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleReloadPage = () => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, errorMessage: '' });
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        data-testid="app-error-boundary-fallback"
        className="min-h-[100dvh] w-full flex items-center justify-center p-6 bg-[var(--bg,#F4F5F7)] text-[var(--txt,#172B4D)]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--border,#DFE1E6)] bg-[var(--bg-card,#FFFFFF)] shadow-lg p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFEBE6] text-[#DE350B] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base font-extrabold text-[var(--txt,#172B4D)]">
                Workspace Refresh Required
              </h1>
              <p className="text-xs text-[var(--txt-3,#5E6C84)] mt-1 leading-relaxed">
                A live workspace or permission update interrupted this screen. Your saved data is safe — use a recovery option below to continue.
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <div className="rounded-lg bg-[var(--bg-input,#F4F5F7)] border border-[var(--border,#DFE1E6)] px-3 py-2 text-[11px] font-mono text-[var(--txt-2,#42526E)] break-words">
              {this.state.errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleRecoverWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0052CC] hover:bg-[#0747A6] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return to Workspace</span>
            </button>
            <button
              type="button"
              onClick={this.handleReloadPage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border,#DFE1E6)] bg-[var(--bg-card,#FFFFFF)] hover:bg-[var(--bg-hover,#EBECF0)] text-[var(--txt,#172B4D)] text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
