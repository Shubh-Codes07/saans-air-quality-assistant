import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App';

const PRELOAD_RELOAD_KEY = 'saans:preload_reload_at';
const PRELOAD_RELOAD_COOLDOWN_MS = 10000;

window.addEventListener('vite:preloadError', () => {
  try {
    const lastReload = Number(sessionStorage.getItem(PRELOAD_RELOAD_KEY) || 0);
    if (Date.now() - lastReload < PRELOAD_RELOAD_COOLDOWN_MS) {
      return;
    }
    sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(Date.now()));
  } catch {
    // Proceed with reload if sessionStorage is unavailable
  }
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
