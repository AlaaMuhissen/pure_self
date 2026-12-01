/**
 * AppProviders.tsx — src/app/providers
 *
 * Wraps the app with all top-level providers in the correct order:
 *   ClerkProvider → BrowserRouter → SessionProvider → MotionProvider
 */

import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter }  from 'react-router-dom';
import { SessionProvider } from './SessionProvider';
import { MotionProvider } from '../../shared/motion/MotionProvider';
import type { AppProvidersProps } from '../../types';

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Fail fast at startup rather than getting a cryptic Clerk error at runtime.
if (!clerkPublishableKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in your .env file.');
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <BrowserRouter>
        <SessionProvider>
          <MotionProvider>{children}</MotionProvider>
        </SessionProvider>
      </BrowserRouter>
    </ClerkProvider>
  );
}