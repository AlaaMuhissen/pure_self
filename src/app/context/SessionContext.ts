/**
 * SessionContext.ts — src/app/context
 *
 * Global session state: current user + content library.
 * Populated by SessionProvider — consume via useSession(), never directly.
 */

import { createContext } from 'react';
import { useUser }       from '@clerk/clerk-react';
import type { AppUser, ContentItem } from '../../types';

export type SessionContextType = {
  clerkUser:        ReturnType<typeof useUser>['user'] | null;
  appUser:          AppUser | null;                          // our DB row — role, subscription, name
  isLoadingUser:    boolean;
  userError:        string | null;
  refreshUser:      () => Promise<void>;                     // call after profile update

  contentLibrary:   ContentItem[];                           // fetched once, filtered client-side
  isLoadingContent: boolean;
  contentError:     string | null;
  refreshContent:   () => Promise<void>;                     // call after admin adds/deletes content
  setContentLibrary: React.Dispatch<React.SetStateAction<ContentItem[]>>;

  isAdmin:      boolean;                                     // derived from appUser.role
  isSpecialist: boolean;
  isSubscribed: boolean;
};

export const SessionContext = createContext<SessionContextType | undefined>(undefined);