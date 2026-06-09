/**
 * useSession.ts — src/hooks
 *
 * Hook for accessing SessionContext. Import this instead of the context directly.
 */

import { useContext } from "react";
import { SessionContext } from "../app/context/SessionContext";

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used inside SessionProvider");
  }

  return context;
}