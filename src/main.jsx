import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unknown error' };
  }

  componentDidCatch(error, info) {
    console.error('Runtime render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '2rem', background: '#1F1F1F', color: '#fff' }}>
          <div style={{ maxWidth: 720, width: '100%', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 12, padding: '1rem' }}>
            <h1 style={{ marginBottom: 8, fontSize: 20 }}>App crashed during render</h1>
            <p style={{ opacity: 0.9 }}>Open DevTools Console and share the error if this continues.</p>
            <pre style={{ marginTop: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word', opacity: 0.9 }}>{this.state.message}</pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
