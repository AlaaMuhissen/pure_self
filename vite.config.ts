import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { cspPlugin } from './csp';

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  return {
    plugins: [
      react(),
      // Content Security Policy for the built site (see csp.ts). Not in `vite` dev,
      // where Vite needs inline scripts and a websocket.
      command === 'build' && cspPlugin({ clerkKey: env.VITE_CLERK_PUBLISHABLE_KEY, apiUrl: env.VITE_API_BASE_URL }),
    ],
  };
});
