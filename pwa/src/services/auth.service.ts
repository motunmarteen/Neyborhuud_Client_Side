/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

import apiClient from "@/lib/api-client";
import { getAuthErrorMessage } from "@/lib/error-handler";
import {
  extractAccessToken,
  extractRefreshToken,
  applyAuthVerificationPayload,
  type AuthVerificationPayload,
} from "@/lib/authSession";
import {
  persistAuthSessionPayload,
  applyProfileMeCommunity,
  type PickerContext,
} from "@/lib/communityContext";
import {
  User,
  RegisterPayload,
  CommunitySummary,
  ConsentType,
  UserConsentRecord,
  ApiResponse,
} from "@/types/api";
import { normalizeAuthUser } from "@/lib/userAvatar";
import {
  extractUserFromProfileMeResponse,
  mergeAuthUserRecords,
} from "@/lib/profileMe";
import {
  hasSafetyProfileFields,
  resolveUserFirstName,
  resolveUserLastName,
  resolveUserPhone,
} from "@/lib/userProfileFields";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiErrors";

function buildProfilePatchForServer(data: {
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
  gender?: string;
  dob?: string;
}): Record<string, string> {
  const patch: Record<string, string> = {
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    first_name: data.firstName.trim(),
    last_name: data.lastName.trim(),
  };
  if (data.middleName?.trim()) patch.middleName = data.middleName.trim();
  const phone = data.phone?.trim();
  if (phone) {
    patch.phoneNumber = phone;
    patch.phone = phone;
    patch.phone_number = phone;
  }
  if (data.gender) patch.gender = String(data.gender);
  if (data.dob) {
    patch.dateOfBirth = data.dob;
    patch.date_of_birth = data.dob;
  }
  return patch;
}

async function fetchMergedUserFromServer(): Promise<User | null> {
  try {
    const res = await apiClient.get<unknown>("/profile/me");
    const fromMe = extractUserFromProfileMeResponse(res);
    // /profile/me is the complete, authoritative profile (the backend has no
    // GET /identity/profile — that call always 404'd).
    const merged = mergeAuthUserRecords(fromMe, null);
    if (merged) {
      return persistProfileUploadUser(merged);
    }
  } catch {
    /* offline */
  }
  return null;
}

/** Throttle session keepalive pings (rolling expiry on server). */
let lastSessionTouchAt = 0;
const SESSION_TOUCH_MIN_MS = 4 * 60 * 1000;

type AuthSessionData = AuthVerificationPayload & {
  user: User;
};

type RegisterResponseData = AuthSessionData & {
  emailDelivery?: {
    sent?: boolean;
    message?: string;
    canResend?: boolean;
  };
};

function persistLoginSession(data: AuthSessionData): boolean {
  const token = extractAccessToken(data);
  if (!token) return false;

  apiClient.setToken(token);
  if (typeof window !== "undefined") {
    const refreshToken = extractRefreshToken(data);
    if (refreshToken) {
      localStorage.setItem("neyborhuud_refresh_token", refreshToken);
    }
    persistAuthSessionPayload({
      user: data.user,
      community: data.community,
      assignedCommunityId: data.assignedCommunityId,
      needsCommunitySelection: data.needsCommunitySelection,
      needsGpsLocationVerification: data.needsGpsLocationVerification,
      pickerContext: data.pickerContext ?? null,
    });
  }
  return true;
}

/**
 * Try a list of (method, path) combinations for updating the user's profile.
 *
 * Different versions of the backend expose this on different routes
 * (`PUT /profile/me`, `PATCH /profile/me`, `PUT /auth/profile`, etc).
 * We try them in order and return the first one that doesn't 404.
 */
async function tryProfileUpdate(data: Record<string, unknown>) {
  const candidates: Array<{ method: "put" | "patch"; path: string }> = [
    { method: "put",   path: "/profile/me" },
    { method: "patch", path: "/profile/me" },
    { method: "put",   path: "/profile" },
    { method: "patch", path: "/profile" },
    { method: "put",   path: "/auth/profile" },
    { method: "patch", path: "/auth/profile" },
    { method: "put",   path: "/users/me" },
    { method: "patch", path: "/users/me" },
  ];

  let lastError: unknown = null;
  for (const c of candidates) {
    try {
      const res =
        c.method === "put"
          ? await apiClient.put<User>(c.path, data)
          : await apiClient.patch<User>(c.path, data);
      return res;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } } | undefined)
        ?.response?.status;
      // Only swallow "not found" / "method not allowed" so we keep probing.
      // Any other error (auth, validation, server) should bubble up so the
      // caller sees the real problem instead of a misleading 404 string.
      if (status === 404 || status === 405) {
        lastError = err;
        continue;
      }
      throw err;
    }
  }
  // None of the candidates were found
  throw lastError ?? new Error("No profile-update endpoint available on backend");
}

/** Merge a profile upload response into the cached auth user. */
function persistProfileUploadUser(userFragment?: Partial<User> | null): User | null {
  if (typeof window === "undefined" || !userFragment) return null;

  let current: User | null = null;
  const stored = localStorage.getItem("neyborhuud_user");
  if (stored) {
    try {
      current = JSON.parse(stored) as User;
    } catch {
      current = null;
    }
  }

  const merged = normalizeAuthUser({ ...current, ...userFragment } as User);
  localStorage.setItem("neyborhuud_user", JSON.stringify(merged));
  return merged;
}

type CompleteProfileInput = {
  firstName: string;
  lastName: string;
  /** Middle name, also called other name. Optional. */
  middleName?: string;
  phone?: string;
  gender?: string;
  dob?: string;
};

/** Backend expects camelCase on /auth/complete-profile (see auth.validation.ts). */
function buildCompleteProfilePayload(data: CompleteProfileInput) {
  const payload: Record<string, string> = {
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
  };
  if (data.middleName?.trim()) payload.middleName = data.middleName.trim();
  const phone = data.phone?.trim();
  if (phone) payload.phoneNumber = phone;
  if (data.gender) payload.gender = data.gender;
  if (data.dob) payload.dateOfBirth = data.dob;
  return payload;
}

/** Fallback when profile was already rewarded or /auth/complete-profile is slow. */
function buildIdentityProfilePayload(data: CompleteProfileInput) {
  const payload: Record<string, string> = {
    first_name: data.firstName.trim(),
    last_name: data.lastName.trim(),
  };
  if (data.gender) payload.gender = data.gender;
  if (data.dob) payload.date_of_birth = data.dob;
  return payload;
}

async function syncCachedUserFromProfileMe(): Promise<User | null> {
  return fetchMergedUserFromServer();
}

async function completeProfileViaIdentity(data: CompleteProfileInput): Promise<ApiResponse<User>> {
  const basePayload = buildIdentityProfilePayload(data);
  const phone = data.phone?.trim();

  try {
    let response = await apiClient.patch<{ user: User }>(
      "/identity/profile",
      phone ? { ...basePayload, phone_number: phone } : basePayload,
    );

    if (
      !response.success &&
      phone &&
      (response.message || "").toLowerCase().includes("password")
    ) {
      response = await apiClient.patch<{ user: User }>("/identity/profile", basePayload);
    }

    if (!response.success) {
      return { success: false, message: response.message || "Profile update failed." };
    }

    const user = response.data?.user
      ? persistProfileUploadUser(normalizeAuthUser(response.data.user))
      : await syncCachedUserFromProfileMe();

    return {
      success: true,
      message: response.message || "Profile updated successfully",
      data: user ?? undefined,
    };
  } catch (error: unknown) {
    return {
      success: false,
      message: getApiErrorMessage(error, "Profile update failed."),
    };
  }
}

/** Reward endpoint can hang on auth sync — keep this short and fall back quickly. */
const COMPLETE_PROFILE_TIMEOUT_MS = 12_000;

async function tryCompleteProfileReward(
  data: CompleteProfileInput,
): Promise<"success" | "already_completed" | "failed"> {
  try {
    const response = await apiClient.post(
      "/auth/complete-profile",
      buildCompleteProfilePayload(data),
      { timeout: COMPLETE_PROFILE_TIMEOUT_MS },
    );

    if (response.success) return "success";

    const msg = (response.message || "").toLowerCase();
    if (msg.includes("already completed")) return "already_completed";
    return "failed";
  } catch (error: unknown) {
    const status = getApiErrorStatus(error);
    const msg = getApiErrorMessage(error).toLowerCase();

    if (status === 401 || status === 403) throw error;
    if (status === 400 && msg.includes("already completed")) return "already_completed";
    return "failed";
  }
}

/** Best effort: tell the server to forget this browser's push subscription. Never blocks logout. */
async function unlinkPushFromThisDevice(): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    try { localStorage.removeItem("nh_push_backend_synced"); } catch { /* storage blocked */ }
    if (!("serviceWorker" in navigator)) return;
    const reg = await Promise.race([
      navigator.serviceWorker.getRegistration(),
      new Promise<undefined>((r) => setTimeout(() => r(undefined), 1500)),
    ]);
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub?.endpoint) return;
    await Promise.race([
      apiClient.post("/mobile/push/unsubscribe", { endpoint: sub.endpoint }),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* offline or not supported: logging out still works */
  }
}

/** Waits until the browser says it is online again, or `maxMs` passes. */
function waitForOnline(maxMs: number): Promise<void> {
  if (typeof navigator === "undefined" || navigator.onLine !== false) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener("online", done);
      clearTimeout(t);
      resolve();
    };
    const t = setTimeout(done, maxMs);
    window.addEventListener("online", done);
  });
}

/** Retries only when the request may never have reached the app: no answer, or 502/503/504. */
export async function withNetworkRetries<T>(
  send: () => Promise<T>,
  onRetry?: (attempt: number) => void,
  waits: number[] = [1500, 4000],
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (err) {
      const status = getApiErrorStatus(err);
      const retryable = !status || status === 502 || status === 503 || status === 504;
      if (!retryable || attempt >= waits.length) throw err;
      onRetry?.(attempt + 1);
      await waitForOnline(20000);
      await new Promise((r) => setTimeout(r, waits[attempt]));
    }
  }
}

export const authService = {
  /**
   * Register a new user
   */
  async register(payload: RegisterPayload, onRetry?: (attempt: number) => void) {
    // ✅ Safeguard: Explicitly remove assignedCommunityId, communityId, and communityName
    // Backend handles community assignment automatically - these fields cause BSON casting errors
    const sanitizedPayload = { ...payload };
    delete (sanitizedPayload as any).assignedCommunityId;
    delete (sanitizedPayload as any).communityId;
    delete (sanitizedPayload as any).communityName;
    if (sanitizedPayload.location) {
      delete (sanitizedPayload.location as any).assignedCommunityId;
      delete (sanitizedPayload.location as any).communityId;
      delete (sanitizedPayload.location as any).communityName;
    }

    const send = () =>
      apiClient.post<RegisterResponseData>("/auth/create-account", sanitizedPayload);
    // No answer (weak network), or the server briefly not answering (502/503/504): try up to
    // three times, waiting for the phone to be back online first (2026-12-19). Safe to repeat:
    // if an earlier try did make the account, the server sees the same email and password and
    // signs the person in.
    const response = await withNetworkRetries(send, onRetry);

    if (response.success && response.data) {
      persistLoginSession(response.data);
    }

    return response;
  },

  /**
   * Login user
   */
  async login(
    identifier: string,
    password: string,
    options?: { deviceLocation?: { lat?: number; lng?: number } },
  ) {
    try {
      // Weak network: try again, like Join (signing in twice is harmless).
      const response = await withNetworkRetries(() =>
        apiClient.post<AuthSessionData>("/auth/login", {
          identifier,
          password,
          ...(options?.deviceLocation && {
            deviceLocation: options.deviceLocation,
          }),
        }),
      );

      if (response.success && response.data) {
        const stored = persistLoginSession(response.data);
        if (!stored) {
          return {
            ...response,
            success: false,
            message: "Login succeeded but no session token was returned.",
          };
        }
      }

      return response;
    } catch (error) {
      return {
        success: false,
        message: getAuthErrorMessage(error),
      };
    }
  },

  /** Flow A: confirm ward/LGA-area after signup (Bearer token). */
  async confirmCommunity(body: {
    communityId: string;
    state: string;
    lga: string;
  }) {
    const response = await apiClient.post<{
      assignedCommunityId?: string | null;
      community?: CommunitySummary;
      needsCommunitySelection?: boolean;
      needsGpsLocationVerification?: boolean;
    }>("/auth/confirm-community", body);
    if (response.success && response.data && typeof window !== "undefined") {
      let existing: unknown;
      try {
        existing = JSON.parse(
          localStorage.getItem("neyborhuud_user") || "null",
        );
      } catch {
        existing = null;
      }
      persistAuthSessionPayload({
        user: existing && typeof existing === "object" ? existing : undefined,
        community: response.data.community,
        assignedCommunityId: response.data.assignedCommunityId,
        needsCommunitySelection: response.data.needsCommunitySelection ?? false,
        needsGpsLocationVerification:
          response.data.needsGpsLocationVerification ?? true,
        pickerContext: null,
      });
    }
    return response;
  },

  /**
   * Logout user
   */
  async logout() {
    // Unlink this phone's notifications from the account first (owner report 2026-12-06: after
    // someone else had logged in on the phone, its notifications still went to their account).
    await unlinkPushFromThisDevice();
    try {
      await apiClient.post("/auth/logout", { allDevices: false });
    } finally {
      apiClient.clearToken();
    }
  },

  /**
   * Get current authenticated user (full profile payload).
   */
  async getCurrentUser() {
    return await apiClient.get<User>("/profile/me");
  },

  /**
   * Sign in (or join) with a provider's ID token, e.g. Google's sign-in button.
   * POST /auth/social/:provider { id_token } → session token, stored like a normal login.
   */
  async socialWithIdToken(provider: "google", idToken: string): Promise<boolean> {
    const response = await apiClient.post<AuthSessionData>(`/auth/social/${provider}`, { id_token: idToken });
    if (!response.success || !response.data) return false;
    return persistLoginSession(response.data);
  },

  /**
   * Merged user from /profile/me + /identity/profile (fills phone/name gaps).
   */
  async fetchMergedCurrentUser(): Promise<User | null> {
    return fetchMergedUserFromServer();
  },

  /**
   * Light ping so Better Auth can roll session expiry while the app is open (social-style persistence).
   * Uses GET /profile/me — safe to call on an interval / visibility resume.
   */
  async touchSession(): Promise<boolean> {
    if (!apiClient.isAuthenticated()) return false;
    const now = Date.now();
    if (now - lastSessionTouchAt < SESSION_TOUCH_MIN_MS) return true;
    try {
      const res = await apiClient.get("/profile/me");
      if (res.success) {
        lastSessionTouchAt = Date.now();
        return true;
      }
    } catch {
      /* 401 etc. — caller / interceptor handles auth */
    }
    return false;
  },

  /**
   * Full GET /profile/me (user, community, username change policy).
   */
  async getMyProfileFull(): Promise<
    ApiResponse<{
      user: User & {
        usernameTimeline?: unknown;
        usernameChangeHistory?: unknown;
      };
      usernameChangePolicy?: {
        cooldownDays: number;
        canChangeUsername: boolean;
        nextUsernameChangeAt: string | null;
        lastUsernameRenameAt: string | null;
      };
      assignedCommunityId?: string | null;
      community?: CommunitySummary | null;
      needsCommunitySelection?: boolean;
      needsGpsLocationVerification?: boolean;
      pickerContext?: PickerContext | null;
    }>
  > {
    return await apiClient.get("/profile/me");
  },

  /** PATCH /profile/username — 429 when inside cooldown window. */
  async changeUsername(newUsername: string) {
    return await apiClient.patch<{
      username: string;
      usernameTimeline: unknown;
    }>("/profile/username", { newUsername });
  },

  /**
   * Sync assigned community from GET /profile/me (patches localStorage only).
   */
  async syncCommunityFromProfile(): Promise<void> {
    try {
      const response = await apiClient.get<{
        user?: unknown;
        community?: CommunitySummary;
        assignedCommunityId?: string | null;
        needsCommunitySelection?: boolean;
        needsGpsLocationVerification?: boolean;
        pickerContext?: PickerContext | null;
      }>("/profile/me");
      if (response.success && response.data && typeof window !== "undefined") {
        applyProfileMeCommunity({
          assignedCommunityId: response.data.assignedCommunityId,
          community: response.data.community,
          needsCommunitySelection: response.data.needsCommunitySelection,
          needsGpsLocationVerification:
            response.data.needsGpsLocationVerification,
          pickerContext: response.data.pickerContext ?? null,
        });
      }
    } catch {
      /* offline or old backend — ignore */
    }
  },

  /**
   * Update user profile
   */
  async updateProfile(data: Partial<User>) {
    const response = await tryProfileUpdate(data);

    if (response.success && response.data) {
      const merged = normalizeAuthUser(response.data as User);
      if (typeof window !== "undefined") {
        localStorage.setItem("neyborhuud_user", JSON.stringify(merged));
      }
      return { ...response, data: merged };
    }

    return response;
  },

  /**
   * Upload profile picture via POST /profile/avatar (multipart field: avatar).
   */
  async uploadProfilePicture(
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<ApiResponse<User>> {
    const uploadRes = await apiClient.uploadFile<{
      avatarUrl?: string;
      user?: User;
    }>("/profile/avatar", file, undefined, onProgress, "avatar");

    if (!uploadRes.success) {
      throw new Error(uploadRes.message || "Profile picture upload failed");
    }

    const avatarUrl =
      uploadRes.data?.avatarUrl ?? uploadRes.data?.user?.avatarUrl ?? undefined;
    if (!avatarUrl) {
      throw new Error("Upload succeeded but no avatar URL was returned by the server");
    }

    const merged = persistProfileUploadUser({
      ...uploadRes.data?.user,
      avatarUrl,
      profilePicture: avatarUrl,
    });

    return {
      success: uploadRes.success,
      message: uploadRes.message,
      data: merged ?? normalizeAuthUser({ avatarUrl, profilePicture: avatarUrl } as User),
    };
  },

  /**
   * Upload cover photo via POST /profile/cover (multipart field: cover).
   */
  async uploadCoverPhoto(
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<ApiResponse<User>> {
    const uploadRes = await apiClient.uploadFile<{
      coverPhoto?: string;
      user?: User;
    }>("/profile/cover", file, undefined, onProgress, "cover");

    if (!uploadRes.success) {
      throw new Error(uploadRes.message || "Cover photo upload failed");
    }

    const coverPhoto =
      uploadRes.data?.coverPhoto ?? uploadRes.data?.user?.coverPhoto ?? undefined;
    if (!coverPhoto) {
      throw new Error("Upload succeeded but no cover photo URL was returned by the server");
    }

    const merged = persistProfileUploadUser({
      ...uploadRes.data?.user,
      coverPhoto,
    });

    return {
      success: uploadRes.success,
      message: uploadRes.message,
      data: merged ?? normalizeAuthUser({ coverPhoto } as User),
    };
  },

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string) {
    const res = await apiClient.post<{ token?: string }>("/auth/change-password", {
      currentPassword,
      newPassword,
    });
    // The server signs out every other phone and browser and gives this one a fresh token.
    if (res.success && res.data?.token) apiClient.setToken(res.data.token);
    return res;
  },

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string) {
    const normalized = email.trim().toLowerCase();
    return await apiClient.post("/auth/forgot-password", {
      email: normalized,
      identifier: normalized,
    });
  },

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string) {
    return await apiClient.post("/auth/reset-password", {
      token,
      newPassword,
    });
  },

  /**
   * Verify email with link token
   */
  async verifyEmailWithToken(token: string) {
    const response = await apiClient.post<AuthVerificationPayload>(
      "/auth/verify-email",
      { token },
    );
    if (response.success && response.data) {
      applyAuthVerificationPayload(response.data);
    }
    return response;
  },

  /**
   * Verify email with 6-digit OTP code
   */
  async verifyEmailWithCode(email: string, code: string) {
    const response = await apiClient.post<AuthVerificationPayload>(
      "/auth/verify-email",
      {
        email: email.trim().toLowerCase(),
        code,
      },
    );
    if (response.success && response.data) {
      applyAuthVerificationPayload(response.data);
    }
    return response;
  },

  /** @deprecated Use verifyEmailWithToken */
  async verifyEmail(token: string) {
    return this.verifyEmailWithToken(token);
  },

  /**
   * Resend email verification
   */
  async resendVerificationEmail(email?: string) {
    if (email && email.trim()) {
      return await apiClient.post("/auth/resend-verification", {
        email: email.trim().toLowerCase(),
      });
    }
    return await apiClient.post("/auth/resend-verification");
  },

  /**
   * Complete optional profile enrichment after signup.
   * Uses PATCH /identity/profile for updates; only calls /auth/complete-profile
   * for first-time HuudCredit reward (skipped when name is already saved).
   */
  async completeProfile(data: CompleteProfileInput): Promise<ApiResponse<User>> {
    const phone = data.phone?.trim();
    const persistLocal = () => {
      persistProfileUploadUser({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phoneNumber: phone || undefined,
        gender: (data.gender as User["gender"]) || undefined,
        dateOfBirth: data.dob || undefined,
      });
    };

    const syncMainProfile = async (): Promise<User | null> => {
      try {
        await tryProfileUpdate(
          buildProfilePatchForServer({
            firstName: data.firstName,
            lastName: data.lastName,
            middleName: data.middleName,
            phone,
            gender: data.gender,
            dob: data.dob,
          }),
        );
      } catch {
        /* identity/reward path may still have saved fields */
      }
      return syncCachedUserFromProfileMe();
    };

    const cached = this.getCachedUser();
    const hasExistingName = !!(resolveUserFirstName(cached) && resolveUserLastName(cached));
    const needsPhoneOnMainProfile = !!phone && !resolveUserPhone(cached);

    if (!hasExistingName) {
      const rewardResult = await tryCompleteProfileReward(data);
      if (rewardResult === "success" || rewardResult === "already_completed") {
        persistLocal();
        const synced = await syncMainProfile();
        return {
          success: true,
          message:
            rewardResult === "success"
              ? "Profile completed successfully! 100 HuudCredit awarded."
              : "Profile saved.",
          data: synced ?? undefined,
        };
      }
    }

    if (needsPhoneOnMainProfile) {
      const synced = await syncMainProfile();
      if (synced && hasSafetyProfileFields(synced)) {
        return { success: true, message: "Phone number saved to your profile.", data: synced };
      }
    }

    const fallback = await completeProfileViaIdentity(data);
    if (fallback.success) {
      const synced = await syncMainProfile();
      return {
        ...fallback,
        data: synced ?? fallback.data,
      };
    }

    if (phone) {
      const synced = await syncMainProfile();
      if (synced && hasSafetyProfileFields(synced)) {
        return {
          success: true,
          message: "Profile saved for live tracking.",
          data: synced,
        };
      }
    }

    const synced = await syncCachedUserFromProfileMe();
    if (synced && hasSafetyProfileFields(synced)) {
      return {
        success: true,
        message: "Profile saved.",
        data: synced,
      };
    }

    if (synced && resolveUserFirstName(synced) && resolveUserLastName(synced)) {
      return {
        success: true,
        message: "Profile saved.",
        data: synced,
      };
    }

    return fallback;
  },

  /**
   * Update notification settings
   */
  async updateNotificationSettings(settings: any) {
    return await apiClient.put("/auth/settings/notifications", settings);
  },

  /**
   * Update privacy settings
   */
  async updatePrivacySettings(settings: any) {
    return await apiClient.put("/auth/settings/privacy", settings);
  },

  /**
   * NDPR consent ledger — GET /auth/consents (Bearer).
   */
  async getConsents() {
    return await apiClient.get<{ consents: UserConsentRecord[] }>(
      "/auth/consents",
    );
  },

  /**
   * Update one consent flag — POST /auth/consents (Bearer).
   */
  async updateConsent(consentType: ConsentType, granted: boolean) {
    return await apiClient.post<{ consent: UserConsentRecord }>(
      "/auth/consents",
      { consentType, granted },
    );
  },

  /**
   * NDPR: audit of who accessed this user’s data — GET /auth/data-access-history (Bearer).
   */
  async getDataAccessHistory(page = 1, limit = 20) {
    return await apiClient.get<{
      accessHistory: {
        id: string;
        accessType: string;
        reason?: string;
        ipAddress?: string;
        createdAt: string;
        accessor: {
          id: string;
          firstName?: string;
          lastName?: string;
          role?: string;
        } | null;
      }[];
      pagination: { page: number; limit: number; total: number };
    }>(`/auth/data-access-history?page=${page}&limit=${limit}`);
  },

  /**
   * NDPR export — GET /auth/export-data (Bearer).
   */
  async exportUserData() {
    return await apiClient.get<{ export?: unknown }>("/auth/export-data");
  },

  /**
   * Delete account — DELETE /auth/delete-account (Bearer). Backend soft-deletes PII; optional reason in body.
   */
  async deleteAccount(reason?: string) {
    const res = await apiClient.delete("/auth/delete-account", {
      data: reason ? { reason } : {},
    });
    if (res.success !== false && typeof window !== "undefined") {
      apiClient.clearToken();
    }
    return res;
  },

  /**
   * Get user from local storage (offline)
   */
  getCachedUser(): User | null {
    if (typeof window === "undefined") return null;
    const userData = localStorage.getItem("neyborhuud_user");
    if (!userData) return null;
    try {
      return normalizeAuthUser(JSON.parse(userData) as User);
    } catch {
      return null;
    }
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return apiClient.isAuthenticated();
  },
};
