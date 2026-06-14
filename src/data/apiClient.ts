import type { Cycle } from "./ICycle";
import type {
  Account,
  CreateProfileInput,
  Profile,
  UpdateProfileInput,
} from "./IProfile";

// A token getter, supplied by the Clerk-aware ApiProvider in account mode.
export type TokenGetter = () => Promise<string | null>;

export interface ApiClient {
  isAuthenticated: boolean;
  getMe(): Promise<Account>;
  createProfile(input: CreateProfileInput): Promise<Profile>;
  updateProfile(id: string, patch: UpdateProfileInput): Promise<Profile>;
  deleteProfile(id: string): Promise<void>;
  getCycles(profileId: string): Promise<Cycle[]>;
  putCycles(profileId: string, cycles: Cycle[]): Promise<Cycle[]>;
  importCycles(profileId: string, cycles: Cycle[]): Promise<Cycle[]>;
  sendTestEmail(): Promise<{ sent: boolean; to: string }>;
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function createApiClient(
  baseUrl: string,
  getToken: TokenGetter,
): ApiClient {
  const request = async <T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> => {
    const token = await getToken();
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new ApiError(res.status, text || `${method} ${path} failed`);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  };

  return {
    isAuthenticated: true,
    getMe: () => request<Account>("GET", "/me"),
    createProfile: (input) => request<Profile>("POST", "/profiles", input),
    updateProfile: (id, patch) =>
      request<Profile>("PATCH", `/profiles/${id}`, patch),
    deleteProfile: (id) => request<void>("DELETE", `/profiles/${id}`),
    getCycles: (profileId) =>
      request<{ cycles: Cycle[] }>("GET", `/profiles/${profileId}/cycles`).then(
        (r) => r.cycles,
      ),
    putCycles: (profileId, cycles) =>
      request<{ cycles: Cycle[] }>("PUT", `/profiles/${profileId}/cycles`, {
        cycles,
      }).then((r) => r.cycles),
    importCycles: (profileId, cycles) =>
      request<{ cycles: Cycle[] }>("POST", `/profiles/${profileId}/import`, {
        cycles,
      }).then((r) => r.cycles),
    sendTestEmail: () =>
      request<{ sent: boolean; to: string }>("POST", "/me/test-email", {}),
  };
}

// Default client used outside account mode (and in tests). Every call rejects,
// so consumers fall back to local data without ever needing Clerk context.
export const nullApiClient: ApiClient = {
  isAuthenticated: false,
  getMe: () => Promise.reject(new Error("Not authenticated")),
  createProfile: () => Promise.reject(new Error("Not authenticated")),
  updateProfile: () => Promise.reject(new Error("Not authenticated")),
  deleteProfile: () => Promise.reject(new Error("Not authenticated")),
  getCycles: () => Promise.reject(new Error("Not authenticated")),
  putCycles: () => Promise.reject(new Error("Not authenticated")),
  importCycles: () => Promise.reject(new Error("Not authenticated")),
  sendTestEmail: () => Promise.reject(new Error("Not authenticated")),
};
