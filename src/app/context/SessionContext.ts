import { createContext } from "react";
import { useUser } from "@clerk/clerk-react";

import type { AppUser, ContentItem } from "../../types";

export type SessionContextType = {
  clerkUser: ReturnType<typeof useUser>["user"] | null;
  appUser: AppUser | null;

  isLoadingUser: boolean;
  userError: string | null;
  refreshUser: () => Promise<void>;

  contentLibrary: ContentItem[];
  isLoadingContent: boolean;
  contentError: string | null;
  refreshContent: () => Promise<void>;
  setContentLibrary: React.Dispatch<React.SetStateAction<ContentItem[]>>;

  isAdmin: boolean;
  isSpecialist: boolean;
  isSubscribed: boolean;
};

export const SessionContext = createContext<SessionContextType | undefined>(
  undefined
);