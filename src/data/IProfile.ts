// A tracked person under the logged-in account. The account owner receives
// email notifications for all of their profiles.
export interface Profile {
  id: string;
  name: string;
  color: string | null;
  timezone: string;
  maxDisplayedCycles: number;
  notifyPeriod: boolean;
  notifyOvulation: boolean;
  notifyPhaseChange: boolean;
  isDefault: boolean;
}

export interface Account {
  id: string;
  email: string;
  emailOptIn: boolean;
  language: string;
  profiles: Profile[];
}

export interface CreateProfileInput {
  name: string;
  color?: string;
  timezone?: string;
}

export type UpdateProfileInput = Partial<
  Pick<
    Profile,
    | "name"
    | "color"
    | "timezone"
    | "maxDisplayedCycles"
    | "notifyPeriod"
    | "notifyOvulation"
    | "notifyPhaseChange"
  >
>;
