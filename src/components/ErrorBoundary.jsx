import React, { Component } from 'react';
import { AlertOctagon, RotateCcw, Home, Copy, Check, Terminal } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
      showDetails: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('[Aura ErrorBoundary Caught Exception]:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
      showDetails: false
    });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleCopyDiagnostics = () => {
    const diagnosticData = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      errorMessage: this.state.error?.message,
      errorStack: this.state.error?.stack,
      componentStack: this.state.errorInfo?.componentStack
    };

    navigator.clipboard.writeText(JSON.stringify(diagnosticData, null, 2))
      .then(() => {
        this.setState({ copied: true });
        setTimeout(() => this.setState({ copied: false }), 3000);
      })
      .catch(() => {});
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[500px] w-full flex items-center justify-center p-6 sm:p-10">
          <div className="relative max-w-2xl w-full rounded-3xl bg-black/60 border border-white/[0.08] p-8 sm:p-10 backdrop-blur-2xl shadow-[0_0_50px_rgba(244,63,94,0.15)] text-center space-y-6">
            {/* Top Atmospheric Aura Ring */}
            <div className="mx-auto h-16 w-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shadow-[0_0_30px_rgba(244,63,94,0.3)] animate-pulse">
              <AlertOctagon className="h-8 w-8" />
            </div>

            {/* Error Message Header */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-rose-400/90 uppercase tracking-widest px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-ping" />
                <span>Runtime Exception Caught</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                {this.props.title || "Interface Component Interrupted"}
              </h2>
              <p className="text-sm text-slate-400 font-light leading-relaxed max-w-lg mx-auto">
                {this.state.error?.message || "An unexpected client render state occurred. Your academic data remains safe in the database."}
              </p>
            </div>

            {/* Recovery Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide flex items-center gap-2 transition shadow-[0_0_20px_rgba(37,99,235,0.4)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Recover View</span>
              </button>

              <button
                onClick={() => {
                  this.handleReset();
                  if (typeof window !== 'undefined') window.location.href = '/';
                }}
                className="px-5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white text-xs font-medium tracking-wide flex items-center gap-2 transition cursor-pointer"
              >
                <Home className="h-3.5 w-3.5 text-slate-400" />
                <span>Return to Overview</span>
              </button>

              <button
                onClick={this.handleCopyDiagnostics}
                className="px-4 py-2.5 rounded-full bg-black/40 hover:bg-black/60 border border-white/[0.06] text-slate-400 hover:text-white text-xs font-mono flex items-center gap-2 transition cursor-pointer"
                title="Copy technical diagnostic report for administrators"
              >
                {this.state.copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    <span>Copy Diagnostics</span>
                  </>
                )}
              </button>
            </div>

            {/* Collapsible Technical Debug Dossier */}
            <div className="pt-2 text-left">
              <button
                onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 hover:text-slate-300 transition cursor-pointer mx-auto block"
              >
                <Terminal className="h-3 w-3" />
                <span>{this.state.showDetails ? "Hide Technical Stack Trace" : "Show Technical Stack Trace"}</span>
              </button>

              {this.state.showDetails && (
                <div className="mt-3 p-4 rounded-2xl bg-black/80 border border-white/[0.05] overflow-x-auto text-[11px] font-mono text-slate-400 max-h-60 leading-relaxed shadow-inner">
                  <div className="text-rose-400 font-semibold mb-1">
                    {this.state.error?.name}: {this.state.error?.message}
                  </div>
                  <pre className="whitespace-pre-wrap text-slate-500">
                    {this.state.error?.stack}
                  </pre>
                  {this.state.errorInfo?.componentStack && (
                    <div className="mt-3 pt-2 border-t border-white/[0.05] text-slate-600">
                      <div className="font-semibold text-slate-500 mb-1">Component Hierarchy:</div>
                      <pre className="whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
