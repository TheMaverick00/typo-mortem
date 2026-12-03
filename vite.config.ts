import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    // Vitest blanks CSS by default. The contrast test reads tokens.css as raw text.
    css: { include: [/tokens\.css/] },
    include: ['tests/**/*.test.ts'],
  },
});
