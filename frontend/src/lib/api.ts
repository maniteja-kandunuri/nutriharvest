export const API_BASE =
  typeof window === "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1"
    : "/api/v1";

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, code?: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const ACCESS_KEY = "nh_access_token";
const REFRESH_KEY = "nh_refresh_token";
const CART_SESSION_KEY = "nh_cart_session";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function setAuthTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearAuthTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function getOrCreateCartSession(): string {
  if (typeof window === "undefined") return "";
  let key = localStorage.getItem(CART_SESSION_KEY);
  if (!key) {
    key = "sess_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(CART_SESSION_KEY, key);
  }
  return key;
}

let refreshingPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  if (!refreshingPromise) {
    refreshingPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearAuthTokens();
          return null;
        }
        const data = await res.json();
        setAuthTokens(data.accessToken, data.refreshToken);
        return data.accessToken as string;
      })
      .catch(() => {
        clearAuthTokens();
        return null;
      })
      .finally(() => {
        refreshingPromise = null;
      });
  }
  return refreshingPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; isFormData?: boolean } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!options.isFormData && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  const token = !options.skipAuth ? getAccessToken() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (typeof window !== "undefined") {
    headers.set("X-Cart-Session", getOrCreateCartSession());
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (res.status === 401 && !options.skipAuth && getRefreshToken()) {
    const newToken = await attemptTokenRefresh();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        cache: "no-store",
      });
    }
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const errObj = (json || {}) as {
      message?: string;
      code?: string;
      fieldErrors?: Record<string, string>;
    };
    throw new ApiError(
      res.status,
      errObj.message || `Request failed (${res.status})`,
      errObj.code,
      errObj.fieldErrors
    );
  }

  return json as T;
}
