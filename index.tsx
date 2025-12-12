import React, { ReactNode, Component } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Polyfill process for browser environments to prevent "process is not defined" crashes
if (typeof process === 'undefined') {
  (window as any).process = { env: {} };
}

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// Simple Error Boundary to catch startup errors and display them on the phone screen
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, color: '#ef4444', wordBreak: 'break-word', fontFamily: 'sans-serif' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>Something went wrong</h1>
          <div style={{ backgroundColor: '#fee2e2', padding: '1rem', borderRadius: '0.5rem' }}>
             <p style={{ fontWeight: 'bold' }}>{this.state.error?.message}</p>
             <pre style={{ fontSize: '0.75rem', marginTop: '1rem', overflowX: 'auto' }}>{this.state.error?.stack}</pre>
          </div>
          <p style={{ marginTop: '1rem', color: '#666' }}>
            If you see "process is not defined" or API key errors, ensure your environment variables are configured in your build tool.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);