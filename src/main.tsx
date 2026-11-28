import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/configuration/i18n';
import { AuthProvider } from '@/contexts/AuthContext';
import App from './App';
import './styles/index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root mount element "#root" was not found in index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
