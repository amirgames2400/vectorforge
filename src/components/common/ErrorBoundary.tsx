import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches unexpected rendering errors so the app shows a recoverable message
 * instead of a blank screen. File contents are never persisted in error output.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep diagnostics in the console for local debugging; nothing is sent anywhere.
    console.error('VectorForge render error', error, info.componentStack);
  }

  handleReload = () => {
    window.location.assign('/app');
  };

  handleDismiss = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fatal-screen" role="alert">
        <div className="fatal-card">
          <div className="empty-state__icon">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <h1>Something went wrong</h1>
          <p>
            An unexpected error interrupted this view. Your files are processed locally and nothing was
            sent anywhere. Reload the workspace to continue.
          </p>
          <pre className="fatal-detail">{this.state.error.message}</pre>
          <div className="empty-state__actions">
            <button type="button" className="btn btn--primary" onClick={this.handleReload}>
              <RotateCcw size={16} aria-hidden="true" />
              Back to workspace
            </button>
            <button type="button" className="btn btn--secondary" onClick={this.handleDismiss}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
