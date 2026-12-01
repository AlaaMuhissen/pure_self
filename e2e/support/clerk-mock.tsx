/* eslint-disable react-refresh/only-export-components -- test stand-in for a library module, never hot-reloaded */
/**
 * clerk-mock.tsx — e2e/support
 *
 * Stands in for @clerk/clerk-react in end-to-end tests (aliased in
 * vite.e2e.config.ts), so tests run without a Clerk account or network.
 * Who is signed in comes from localStorage "e2e-scenario": "visitor" means
 * signed out; anything else signs in the matching test user.
 */
import React from 'react';

const scenario = () => localStorage.getItem('e2e-scenario') || 'visitor';
const signedIn = () => scenario() !== 'visitor';
const user = () =>
  signedIn()
    ? { id: 'u1', fullName: 'ريم سالم', firstName: 'ريم', primaryEmailAddress: { emailAddress: 'reem@mail.com' }, emailAddresses: [], imageUrl: '' }
    : null;

export const ClerkProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const AuthenticateWithRedirectCallback = () => null;
// Stable function identities, like the real Clerk hooks (effects depend on them)
const getToken = async () => (signedIn() ? 'e2e-token' : null);
const signOut = async () => {};
export const useAuth = () => ({ isLoaded: true, isSignedIn: signedIn(), userId: signedIn() ? 'u1' : null, getToken, signOut });
export const useUser = () => ({ isLoaded: true, isSignedIn: signedIn(), user: user() });
const clerk = { signOut, openSignIn: () => {} };
export const useClerk = () => clerk;
export const useSession = () => ({ isLoaded: true, session: null });
export const useSignIn = () => ({ isLoaded: true, signIn: null, setActive: async () => {} });
export const useSignUp = () => ({ isLoaded: true, signUp: null, setActive: async () => {} });
