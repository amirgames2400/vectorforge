import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/tools.css';
import App from './App';
import { SettingsProvider } from './contexts/SettingsContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { PlanProvider } from './contexts/PlanContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { StatusProvider } from './contexts/StatusContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root was not found.');

// For GitHub Pages project sites the app is built under /<repo>/; strip the
// trailing slash for React Router's basename, and leave root deployments alone.
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <SettingsProvider>
        <ToastProvider>
          <AuthProvider>
            <PlanProvider>
              <WorkspaceProvider>
                <StatusProvider>
                  <BrowserRouter basename={routerBasename}>
                    <App />
                  </BrowserRouter>
                </StatusProvider>
              </WorkspaceProvider>
            </PlanProvider>
          </AuthProvider>
        </ToastProvider>
      </SettingsProvider>
    </ErrorBoundary>
  </StrictMode>,
);
