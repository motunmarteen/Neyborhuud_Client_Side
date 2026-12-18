/**
 * API Client with Axios
 * Handles HTTP requests with token management and interceptors
 */

import { loadNetCountry, netCountry } from "./netCountry";
import axios, { AxiosInstance, AxiosRequestConfig } from "axios";
import { ApiResponse } from "@/types/api";
import { compressImageForUpload, compressImagesForUpload } from "./media";
import { humanizeErrorMessage } from "./error-handler";

/** Auth routes that must not send a stored Bearer token (e.g. stale session on login). */
const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/signup",
  "/auth/create-account",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/auth/resend-verification",
  "/auth/social/",
];

/**
 * Anonymous id for this phone (Phase 7 anti-abuse). The server keeps only a salted hash, to
 * stop one person farming rewards with several accounts on one phone. It is not tied to
 * anything personal and is never shown to anyone.
 */
function deviceId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let id = localStorage.getItem("nh_device");
    if (!id || !/^[a-zA-Z0-9-]{16,64}$/.test(id)) {
      id = crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-nh`;
      localStorage.setItem("nh_device", id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Several calls can fail together when a sign-in has ended; act on it once. */
let sessionEndHandled = false;

function isPublicAuthRequest(url: string | undefined): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Request interceptor - add auth token
    this.client.interceptors.request.use(
      async (config) => {
        // Which country this connection is in (diaspora mode). Wait briefly the first time only.
        const country =
          netCountry() ??
          (await Promise.race([loadNetCountry(), new Promise<null>((r) => setTimeout(() => r(null), 1500))]));
        if (country) config.headers["X-NH-Country"] = country;
        // Anonymous phone/browser id on every request, sign-in included, so a sign-in on a new
        // device can be told to its owner (server auth/newDeviceAlert.ts).
        const device = deviceId();
        if (device) config.headers["X-NH-Device"] = device;
        if (isPublicAuthRequest(config.url)) {
          delete config.headers.Authorization;
          return config;
        }
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    // Response interceptor - handle errors
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const status = error.response?.status;
        const errorData = error.response?.data;
        const errorMessage = errorData?.message || errorData?.error || '';
        


        if (status === 401) {
          const errorMessageLower = (errorMessage || '').toLowerCase();

          const isTokenExpiredError =
            errorMessageLower.includes('token') &&
            (errorMessageLower.includes('expired') ||
              errorMessageLower.includes('malformed'));

          const isTokenInvalidError =
            errorMessageLower.includes('token') &&
            errorMessageLower.includes('invalid') &&
            !errorMessageLower.includes('user not active') &&
            !errorMessageLower.includes('credential') &&
            !errorMessageLower.includes('password');

          const sessionDead =
            /\bsession\b[^\n]{0,80}\b(invalid|expired|revoked)\b/i.test(
              String(errorMessage),
            ) ||
            /\b(invalid|expired)\b[^\n]{0,80}\bsession\b/i.test(
              String(errorMessage),
            );

          const hasToken = !!this.getToken();

          const genericAuthFailure =
            hasToken &&
            errorMessageLower.includes('authentication required') &&
            (errorMessageLower.includes('logged in') ||
              errorMessageLower.includes('session is valid') ||
              errorMessageLower.includes('session is invalid'));

          // Only redirect to login when we had a session and the server rejected it.
          // A 401 with no token is normal for guests (e.g. optional calls on `/`); never hijack that to /login.
          const shouldForceLogout =
            hasToken &&
            (isTokenExpiredError ||
              isTokenInvalidError ||
              sessionDead ||
              genericAuthFailure);

          if (shouldForceLogout) {
            this.clearToken();
            if (typeof window !== "undefined" && !sessionEndHandled) {
              sessionEndHandled = true;
              // On the map (where visitors join) an old, dead sign-in is just forgotten: the page
              // reloads in place as a visitor, keeping ?join=1. Sending people to /login threw
              // them out of the Join form a few seconds after opening it (2026-12-18).
              const onMap = /^\/huud(\/|$)/.test(window.location.pathname);
              setTimeout(() => {
                if (onMap) window.location.replace(window.location.pathname + window.location.search);
                else window.location.href = "/login";
              }, onMap ? 300 : 2000);
            }
          } else {
            return Promise.reject(error);
          }
        }
        
        // 403 = Forbidden (authorized but not allowed) - don't logout, just reject
        // This handles cases like "not verified" where user is logged in but can't perform action.
        // Exception: the server says the ACCOUNT itself is banned / suspended /
        // deleted. That decision is the server's; the session is dead.
        if (
          status === 403 &&
          ['ACCOUNT_BANNED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_DELETED'].includes(errorData?.code) &&
          this.getToken()
        ) {
          this.clearToken();
          if (typeof window !== "undefined") {
            const reason = encodeURIComponent(String(errorData.code).toLowerCase());
            setTimeout(() => {
              window.location.href = `/login?reason=${reason}`;
            }, 1500);
          }
        }
        // Screens often show error.message as it is. Give them plain words instead of
        // "Request failed with status code 429" (owner review 2026-12-02). Status stays on error.response.
        try {
          if (error && typeof error === "object" && "isAxiosError" in error) error.message = humanizeErrorMessage(error);
        } catch {
          /* keep the original message */
        }
        return Promise.reject(error);
      },
    );
  }

  /**
   * Set authentication token
   */
  setToken(token: string) {
    this.token = token;
    // localStorage is the synchronous read mirror (web + native WebView).
    if (typeof window !== "undefined") {
      localStorage.setItem("neyborhuud_access_token", token);
      // Native build: also persist to OS-backed secure storage (durable + sandboxed).
      // Fire-and-forget — reads always come from the localStorage mirror above.
      // No-op on web.
      void import("@/lib/secureToken")
        .then((m) => m.secureSet("neyborhuud_access_token", token))
        .catch(() => {
          /* secure storage is best-effort; localStorage mirror is authoritative */
        });
    }
  }

  /**
   * Get current authentication token
   */
  getToken(): string | null {
    if (!this.token && typeof window !== "undefined") {
      this.token = localStorage.getItem("neyborhuud_access_token");
    }
    return this.token;
  }

  /**
   * Clear authentication token
   */
  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("neyborhuud_access_token");
      localStorage.removeItem("neyborhuud_refresh_token");
      localStorage.removeItem("neyborhuud_user");
      localStorage.removeItem("neyborhuud_community");
      localStorage.removeItem("neyborhuud_needs_community");
      localStorage.removeItem("neyborhuud_picker_context");
      localStorage.removeItem("neyborhuud_needs_gps_verify");
      // Native build: also wipe tokens from secure storage. No-op on web.
      void import("@/lib/secureToken")
        .then((m) => {
          void m.secureRemove("neyborhuud_access_token");
          void m.secureRemove("neyborhuud_refresh_token");
        })
        .catch(() => {
          /* best-effort */
        });
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  /**
   * GET request
   */
  async get<T = any>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    const response = await this.client.get<ApiResponse<T>>(url, config);
    return response.data;
  }

  /**
   * POST request
   */
  async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    const response = await this.client.post<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    const response = await this.client.put<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    const response = await this.client.patch<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    const response = await this.client.delete<ApiResponse<T>>(url, config);
    return response.data;
  }

  /**
   * Upload a single file
   */
  async uploadFile<T = any>(
    url: string,
    file: File,
    additionalData?: Record<string, any>,
    onProgress?: (progress: number) => void,
    fieldName: string = "file",
  ): Promise<ApiResponse<T>> {
    const formData = new FormData();
    // Photos are downscaled/re-encoded on the device first (less mobile
    // data, faster upload, EXIF/GPS stripped). Videos pass through.
    formData.append(fieldName, await compressImageForUpload(file));

    if (additionalData) {
      Object.keys(additionalData).forEach((key) => {
        this.appendFormValue(formData, key, additionalData[key]);
      });
    }

    const response = await this.client.post<ApiResponse<T>>(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      // The default 30s client timeout matched the backend's old global
      // timeout 1:1 — both would give up around the same moment on a real
      // multi-MB upload over a slow mobile connection, before Cloudinary's
      // round-trip had a real chance to finish. The backend now allows 120s
      // for upload routes specifically; match it here.
      timeout: 120000,
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = (progressEvent.loaded / progressEvent.total) * 100;
          onProgress(Math.round(progress));
        }
      },
    });
    return response.data;
  }

  /**
   * Append a value to FormData in a backend-friendly way so arrays and objects
   * are sent in a format that multipart parsers can turn into real arrays/objects.
   */
  private appendFormValue(
    formData: FormData,
    key: string,
    value: unknown,
  ): void {
    if (value === undefined || value === null) return;
    if (value instanceof File || value instanceof Blob) {
      formData.append(key, value);
      return;
    }
    if (Array.isArray(value)) {
      // Send array as repeated keys (tags=safety, tags=event) so backends get real arrays
      value.forEach((item) => {
        if (typeof item === "object" && item !== null && !(item instanceof File) && !(item instanceof Blob)) {
          formData.append(key, JSON.stringify(item));
        } else {
          formData.append(key, String(item));
        }
      });
      return;
    }
    if (
      typeof value === "object" &&
      value !== null &&
      !(value instanceof File) &&
      !(value instanceof Blob)
    ) {
      const obj = value as Record<string, unknown>;
      Object.keys(obj).forEach((k) => {
        const v = obj[k];
        if (v === undefined || v === null) return;
        const subKey = `${key}[${k}]`;  
        if (typeof v === "object" && v !== null && !(v instanceof File) && !(v instanceof Blob) && !Array.isArray(v)) {
          this.appendFormValue(formData, subKey, v);
        } else if (Array.isArray(v)) {
          this.appendFormValue(formData, subKey, v);
        } else {
          formData.append(subKey, String(v));
        }
      });
      return;
    }
    formData.append(key, String(value));
  }

  /**
   * Upload multiple files
   */
  async uploadFiles<T = any>(
    url: string,
    files: File[],
    additionalData?: Record<string, any>,
    onProgress?: (progress: number) => void,
  ): Promise<ApiResponse<T>> {
    const formData = new FormData();
    const prepared = await compressImagesForUpload(files);
    prepared.forEach((file) => {
      formData.append("files", file);
    });

    if (additionalData) {
      Object.keys(additionalData).forEach((key) => {
        const value = additionalData[key];
        this.appendFormValue(formData, key, value);
      });
    }

    const response = await this.client.post<ApiResponse<T>>(url, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 120000,
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = (progressEvent.loaded / progressEvent.total) * 100;
          onProgress(Math.round(progress));
        }
      },
    });
    return response.data;
  }
}

/** API base URL — must match media URL resolution in @/lib/userAvatar. */
export const getApiBaseUrl = (): string => {
  const envUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl !== "undefined") {
    return envUrl;
  }
  return "https://api.neyborhuud.com/api/v1";
};

export function isLocalDevHost(url: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]/i.test(url);
}

export function isLocalApiHost(): boolean {
  return isLocalDevHost(getApiBaseUrl());
}

export function getSocketUrl(): string {
  return process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
}

/** Skip Socket.IO when pointed at localhost unless explicitly enabled (frontend-only dev). */
export function shouldConnectSocket(): boolean {
  const socketUrl = getSocketUrl();
  if (!isLocalDevHost(socketUrl)) return true;
  return process.env.NEXT_PUBLIC_ENABLE_LOCAL_SOCKET === "true";
}

// Export singleton instance
const apiClient = new ApiClient(getApiBaseUrl());

// Initialize token from localStorage on client side
if (typeof window !== "undefined") {
  const token = localStorage.getItem("neyborhuud_access_token");
  if (token) {
    apiClient.setToken(token);
    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ Token loaded from localStorage');
    }
  }
  // Don't warn if no token - user might not be logged in yet
}

export default apiClient;
