import React from "react";
import type { Cycle } from "../data/ICycle";
import type {
  CreateProfileInput,
  Profile,
  UpdateProfileInput,
} from "../data/IProfile";
import { type ApiClient, nullApiClient } from "../data/apiClient";

interface ICyclesContext {
  cycles: Cycle[];
  updateCycles: (newCycles: Cycle[]) => void;
}

const cyclesInit: ICyclesContext = {
  cycles: [],
  updateCycles: (_newCycles) => {},
};

interface IThemeContext {
  theme: string;
  updateTheme: (newTheme: string) => void;
}

const themeInit: IThemeContext = {
  theme: "basic",
  updateTheme: (_newTheme) => {},
};

interface ISettingsContext {
  notificationEnabled: boolean;
  updateNotificationEnabled: (newStatus: boolean) => void;
  maxNumberOfDisplayedCycles: number;
  updateMaxNumberOfDisplayedCycles: (newValue: number) => void;
}

const settingsInit: ISettingsContext = {
  notificationEnabled: false,
  updateNotificationEnabled: (_newStatus) => {},
  maxNumberOfDisplayedCycles: 6,
  updateMaxNumberOfDisplayedCycles: (_newValue: number) => {},
};

// The API client is provided via context so components never import Clerk
// directly. Defaults to the null client (rejects everything) outside account mode.
interface IApiContext {
  api: ApiClient;
}

const apiInit: IApiContext = {
  api: nullApiClient,
};

// Multi-profile state. In local mode this stays empty and the app uses a single
// implicit profile.
interface IProfileContext {
  profiles: Profile[];
  activeProfileId: string | null;
  activeProfile: Profile | null;
  loading: boolean;
  setActiveProfile: (id: string) => void;
  addProfile: (input: CreateProfileInput) => Promise<Profile | null>;
  updateProfile: (id: string, patch: UpdateProfileInput) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const profileInit: IProfileContext = {
  profiles: [],
  activeProfileId: null,
  activeProfile: null,
  loading: false,
  setActiveProfile: (_id) => {},
  addProfile: (_input) => Promise.resolve(null),
  updateProfile: (_id, _patch) => Promise.resolve(),
  deleteProfile: (_id) => Promise.resolve(),
  refresh: () => Promise.resolve(),
};

export const CyclesContext = React.createContext<ICyclesContext>(cyclesInit);
export const ThemeContext = React.createContext<IThemeContext>(themeInit);
export const SettingsContext =
  React.createContext<ISettingsContext>(settingsInit);
export const ApiContext = React.createContext<IApiContext>(apiInit);
export const ProfileContext = React.createContext<IProfileContext>(profileInit);
