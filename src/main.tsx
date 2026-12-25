import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Print with the light theme so text stays readable on paper.
let printedFromDark = false;
window.addEventListener('beforeprint', () => {
  printedFromDark = document.documentElement.classList.contains('dark');
  document.documentElement.classList.remove('dark');
});
window.addEventListener('afterprint', () => {
  if (printedFromDark) document.documentElement.classList.add('dark');
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
