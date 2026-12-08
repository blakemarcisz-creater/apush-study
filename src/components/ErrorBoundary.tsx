import { Component, type ReactNode } from 'react';
import { clearAll } from '../lib/storage';

interface State {
  error: Error | null;
}

/** Shows a readable message with recovery buttons instead of a blank screen if a page crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[APUSH] page crashed:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card space-y-3" role="alert">
        <h1 className="text-xl font-bold">Something went wrong on this page</h1>
        <p className="muted break-words font-mono text-sm">Error: {this.state.error.message}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => (window as unknown as { __clearCacheAndReload?: () => void }).__clearCacheAndReload?.()}
          >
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
      </div>
    );
  }
}
