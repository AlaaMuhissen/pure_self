/**
 * vite.e2e.config.ts
 *
 * The app as end-to-end tests see it: Clerk replaced by e2e/support/clerk-mock,
 * the API answered by e2e/support/api-mock (from fixtures), and a stand-in
 * for the Bunny video player. No network, accounts or keys needed.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cspPlugin } from './csp';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    // The same Content Security Policy as the real site (dev variant), so the
    // e2e run fails if a page needs something the policy would block
    cspPlugin({
      clerkKey: `pk_test_${Buffer.from('e2e.clerk.accounts.dev$').toString('base64')}`,
      apiUrl: 'http://api.e2e.test',
      dev: true,
    }),
    {
      name: 'e2e-mocks',
      transformIndexHtml: html =>
        html.replace('<script type="module"', '<script type="module" src="/e2e/support/api-mock.ts"></script><script type="module"'),
      configureServer(server) {
        server.middlewares.use('/e2e-player.html', (_req, res) => {
          res.setHeader('content-type', 'text/html');
          res.end(readFileSync(here('./e2e/support/fake-player.html')));
        });
      },
    },
  ],
  resolve: { alias: { '@clerk/clerk-react': here('./e2e/support/clerk-mock.tsx') } },
  define: {
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('pk_test_e2e'),
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://api.e2e.test'),
  },
  server: { port: 5199, strictPort: true },
});
