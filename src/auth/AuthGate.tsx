import { ReactElement } from "react";
import { useAuth } from "@clerk/clerk-react";

interface AuthGateProps {
  children: ReactElement;
  fallback: ReactElement;
}

// Explicitly-typed replacement for Clerk's <SignedIn>/<SignedOut> control
// components (which return `ReactNode` and don't satisfy this project's
// TypeScript 4.9 JSX checks). Must be rendered inside <ClerkProvider>.
export const AuthGate = ({
  children,
  fallback,
}: AuthGateProps): ReactElement | null => {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return null;
  }

  return isSignedIn ? children : fallback;
};
