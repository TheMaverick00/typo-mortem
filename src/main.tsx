import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { generateLesson } from './curriculum';
import { Lesson } from './ui';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

// Interim until App is wired in task 4.1: one stage 1 lesson.
const lesson = generateLesson(1, 1);
const target = lesson.ok ? lesson.text : 'asdf jkl;';

createRoot(root).render(
  <StrictMode>
    <Lesson spec={{ kind: 'lesson', stageId: 1, target, targetKeys: [] }} onFinish={() => {}} onLeave={() => {}} />
  </StrictMode>,
);
