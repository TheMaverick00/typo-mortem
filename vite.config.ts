import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    // Vitest blanks CSS by default. Tests read these files as raw text (contrast and motion checks).
    css: { include: [/tokens\.css/, /eyes\.css/, /keyboard\.css/, /scare\.css/, /peek\.css/] },
    include: ['tests/**/*.test.ts'],
  },
});
