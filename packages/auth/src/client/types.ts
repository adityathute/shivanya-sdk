export type Language = "en" | "mr" | "hi";

export interface UserSettings {
  theme?: string;
  language?: Language;
}
export interface AuthUser {
  id: string;
  email: string;
  username?: string | null;
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  bio?: string | null;
  date_of_birth?: string | null;
  location?: string | null;
  website?: string | null;
  avatar?: string | null;
  email_verified?: boolean;
  phone_verified?: boolean;
  date_joined?: string;
  roles?: string[];
  settings?: UserSettings | null;
  is_deletion_scheduled?: boolean;
  deletion_scheduled_at?: string | null;
}

export interface AuthSession {
  id: string;
  device?: string | null;
  ip_address?: string | null;
  created_at: string;
  last_active_at?: string | null;
  current?: boolean;
}

export type AuthMode = "cookie" | "token";

export type AuthFeature =
  | "login"
  | "register"
  | "forgot"
  | "reset"
  | "verify"
  | "google"
  | "account";

export interface AuthConfig {
  /** Read at signup time, so a language change does not reset the auth session. */
  getRegistrationLanguage?: () => Language | null | undefined;
  baseUrl: string;
  apiPrefix?: string;
  mode?: AuthMode;
  authUrl?: string;
  csrfCookieName?: string;
  csrfHeaderName?: string;
  credentials?: RequestCredentials;
  tokenStorage?: import("./token-storage").AuthTokenStorage;
  tokenRefreshPath?: string;
  /** Opt-in cookie credential-presence endpoint; never a substitute for authentication. */
  sessionProbePath?: string;
}

export interface AuthTokenResponse {
  accessToken?: string;
  access_token?: string;
  refreshToken?: string | null;
  refresh_token?: string | null;
  user?: AuthUser;
}

export interface RegisterInput {
  language?: Language;
  first_name: string;
  last_name?: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ResetPasswordInput {
  token: string;
  new_password: string;
  confirm_password: string;
}

export interface ProfileInput {
  first_name?: string;
  last_name?: string;
  phone?: string;
  bio?: string;
  date_of_birth?: string | null;
  location?: string;
  website?: string;
  avatar?: File | null;
}

export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  errors?: unknown;
  [key: string]: unknown;
}

export class AuthError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status = 0, data?: unknown) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.data = data;
  }
}

export interface UsernameAvailability {
  available: boolean;
  valid: boolean;
}

export interface UpdateSettingsInput {
  theme?: string;
  language?: Language;
}