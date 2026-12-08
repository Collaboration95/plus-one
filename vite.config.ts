import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { llmPlugin } from './server/vite-plugin.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), llmPlugin(env)],
    server: {
      port: 5183,
      strictPort: true,
    },
    preview: {
      port: 5183,
      strictPort: true,
    },
  };
});
