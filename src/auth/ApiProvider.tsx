import { ReactNode, useMemo } from "react";
import { useAuth } from "@clerk/clerk-react";

import { configuration } from "../data/AppConfiguration";
import { createApiClient } from "../data/apiClient";
import { ApiContext } from "../state/Context";

interface ApiProviderProps {
  children: ReactNode;
}

// The single place that bridges Clerk to the API client. Lives inside
// <ClerkProvider> (account mode only), so `useAuth` is always available here.
export const ApiProvider = ({ children }: ApiProviderProps) => {
  const { getToken } = useAuth();

  const api = useMemo(
    () => createApiClient(configuration.api.baseUrl, () => getToken()),
    [getToken],
  );

  return <ApiContext.Provider value={{ api }}>{children}</ApiContext.Provider>;
};
