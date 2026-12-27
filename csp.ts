/**
 * csp.ts
 *
 * The page's Content Security Policy, added to index.html as a <meta> tag
 * when the site is built. It tells the browser which servers the page may
 * load scripts, styles, fonts, frames and data from. A script injected from
 * anywhere else (an XSS attempt) is refused by the browser.
 *
 * The list is built from the build's own settings, so it is always right
 * for the deployment:
 *   - Clerk's Frontend API host, read from VITE_CLERK_PUBLISHABLE_KEY
 *     (the key is "pk_test_" or "pk_live_" + base64 of that host + "$")
 *   - the backend's address, VITE_API_BASE_URL (or http://localhost:8080,
 *     the app's own fallback, when it is not set)
 *
 * If the Clerk host cannot be read from the key, no policy is added (and the
 * build prints a warning): a wrong policy would lock everyone out of the site.
 *
 * What still has to be allowed and why:
 *   style-src 'unsafe-inline'   Clerk's sign-in components inject <style> tags
 *   img-src https:              avatars, Supabase and Bunny images come from
 *                               many hosts; images cannot run code
 *   script-src blob:, worker-src blob:   Clerk and the video uploader start
 *                               workers from blob URLs made by the page itself
 * frame-ancestors is a response header only (see vercel.json).
 */
import type { Plugin } from 'vite';

export function clerkFrontendApi(publishableKey: string | undefined): string | null {
  const m = /^pk_(test|live)_(.+)$/.exec(publishableKey ?? '');
  if (!m) return null;
  try {
    const host = Buffer.from(m[2], 'base64').toString('utf8').replace(/\$$/, '');
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? `https://${host}` : null;
  } catch {
    return null;
  }
}

function origin(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

export function buildCsp(opts: { clerkKey?: string; apiUrl?: string; dev?: boolean }): string | null {
  const clerk = clerkFrontendApi(opts.clerkKey);
  if (!clerk) return null;
  // Same fallback as API_BASE in src/constants.ts
  const api = origin(opts.apiUrl || 'http://localhost:8080');
  const list = (...xs: (string | null | false | undefined)[]) => xs.filter(Boolean).join(' ');

  const directives: Record<string, string> = {
    'default-src': "'self'",
    // Dev only: Vite's React refresh preamble is an inline script
    'script-src': list("'self'", 'blob:', clerk, 'https://challenges.cloudflare.com', opts.dev && "'unsafe-inline'"),
    'connect-src': list(
      "'self'",
      api,
      clerk,
      'https://clerk-telemetry.com',
      'https://video.bunnycdn.com', // admin video uploads (tus)
      'https://*.supabase.co',
      opts.dev && 'ws:',
    ),
    'img-src': "'self' data: blob: https:",
    'media-src': "'self' blob: https:",
    'style-src': "'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src': "'self' data: https://fonts.gstatic.com",
    'frame-src': list('https://iframe.mediadelivery.net', 'https://challenges.cloudflare.com', opts.dev && "'self'"),
    'worker-src': "'self' blob:",
    'manifest-src': "'self'",
    'object-src': "'none'",
    'base-uri': "'self'",
  };
  return Object.entries(directives)
    .map(([k, v]) => `${k} ${v}`)
    .join('; ');
}

export function cspPlugin(opts: { clerkKey?: string; apiUrl?: string; dev?: boolean }): Plugin {
  return {
    name: 'csp-meta',
    transformIndexHtml(html) {
      const csp = buildCsp(opts);
      if (!csp) {
        console.warn('[csp] Could not read the Clerk host from VITE_CLERK_PUBLISHABLE_KEY; no CSP added.');
        return html;
      }
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}
