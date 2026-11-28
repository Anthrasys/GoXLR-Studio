import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/studio.css';
import App from './App';

// Conditionally load native <input type="checkbox" switch> polyfill only when unsupported
if (!('switch' in HTMLInputElement.prototype)) {
  void import('input-switch-polyfill');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
