import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearAll } from '../lib/storage';

interface State {
  error: Error | null;
  componentStack: string;
  copied: boolean;
}

const clearCache = () => (window as unknown as { __clearCacheAndReload?: () => void }).__clearCacheAndReload?.();

/** Shows a readable message, technical details, and recovery buttons instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode; where?: string }, State> {
  state: State = { error: null, componentStack: '', copied: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ componentStack: info.componentStack ?? '' });
    console.error('[APUSH] crash:', error, info.componentStack);
  }

  details(): string {
    const e = this.state.error!;
    return [
      `Error: ${e.message}`,
      `Where: ${this.props.where ?? 'page'} · ${location.hash || '#/'}`,
      `Version: ${__BUILD__}`,
      `Browser: ${navigator.userAgent}`,
      'Stack:',
      ...(e.stack ?? '').split('\n').slice(0, 12).map((l) => l.trim()),
      'Components:',
      ...this.state.componentStack.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 10),
    ].join('\n');
  }

  render() {
    if (!this.state.error) return this.props.children;
    const text = this.details();
    return (
      <div className="card m-4 space-y-3" role="alert">
        <h1 className="text-xl font-bold">Something went wrong on this page</h1>
        <p className="break-words font-mono text-sm">Error: {this.state.error.message}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button type="button" className="btn-ghost" onClick={clearCache}>
            Clear cache &amp; reload
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              clearAll();
              window.location.hash = '#/';
              window.location.reload();
            }}
          >
            Reset saved progress and reload
          </button>
        </div>
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Technical details (send these to fix the bug)</summary>
          <textarea
            readOnly
            value={text}
            className="mt-2 h-56 w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className="btn-ghost mt-2 text-sm"
            onClick={() => {
              navigator.clipboard?.writeText(text).then(
                () => this.setState({ copied: true }),
                () => undefined,
              );
            }}
          >
            {this.state.copied ? 'Copied!' : 'Copy details'}
          </button>
        </details>
      </div>
    );
  }
}
