import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Lesson } from './ui';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <Lesson />
  </StrictMode>,
);
