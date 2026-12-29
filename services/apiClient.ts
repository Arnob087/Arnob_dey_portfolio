import { PortfolioData } from "@/types";

export interface AdminAuthStatus {
  authenticated: boolean;
  passkeyAvailable: boolean;
  strictPasskeyLock: boolean;
  maskedEmail: string;
}

export interface AdminLoginStep1Result {
  success: boolean;
  requiresStep2?: boolean;
  methods?: Array<"passkey" | "email_otp">;
  strictPasskeyLock?: boolean;
  maskedEmail?: string;
  message?: string;
  error?: string;
}

function getLocalVisitorId(): string {
  try {
    return window.localStorage.getItem("ad_portfolio_vid") || "";
  } catch {
    return "";
  }
}

function markOwnerDeviceLocally(): void {
  try {
    window.localStorage.setItem("ad_owner_device", "1");
  } catch {
    // ignore storage errors
  }
}

export const apiClient = {
  getAuthStatus: async (): Promise<AdminAuthStatus> => {
    try {
      const res = await fetch("/api/auth/admin", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      return {
        authenticated: Boolean(json?.authenticated),
        passkeyAvailable: Boolean(json?.passkeyAvailable),
        strictPasskeyLock: Boolean(json?.strictPasskeyLock),
        maskedEmail: String(json?.maskedEmail || ""),
      };
    } catch {
      return {
        authenticated: false,
        passkeyAvailable: false,
        strictPasskeyLock: false,
        maskedEmail: "",
      };
    }
  },

  checkAuth: async (): Promise<boolean> => {
    const status = await apiClient.getAuthStatus();
    return status.authenticated;
  },

  login: async (password: string): Promise<AdminLoginStep1Result> => {
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        credentials: "include", // Important: sends/receives cookies
      });
      return await res.json();
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  },

  verifyOtp: async (
    code: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, visitorId: getLocalVisitorId() }),
        credentials: "include",
      });
      const json = await res.json();
      if (json?.success) markOwnerDeviceLocally();
      return json;
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  },

  startRecovery: async (
    email: string,
    password?: string
  ): Promise<{
    success: boolean;
    maskedEmail?: string;
    message?: string;
    error?: string;
  }> => {
    try {
      const res = await fetch("/api/auth/admin/recovery/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...(password ? { password } : {}) }),
        credentials: "include",
      });
      return await res.json();
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  },

  verifyRecovery: async (
    code: string
  ): Promise<{ success: boolean; recovered?: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/admin/recovery/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, visitorId: getLocalVisitorId() }),
        credentials: "include",
      });
      const json = await res.json();
      if (json?.success) markOwnerDeviceLocally();
      return json;
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  },

  loginWithPasskey: async (): Promise<{
    success: boolean;
    deviceName?: string;
    error?: string;
  }> => {
    try {
      const { startAuthentication, browserSupportsWebAuthn } = await import(
        "@simplewebauthn/browser"
      );
      if (!browserSupportsWebAuthn()) {
        return {
          success: false,
          error: "This browser does not support Fingerprint / Passkeys.",
        };
      }

      const optRes = await fetch("/api/auth/admin/passkey/auth-options", {
        method: "POST",
        credentials: "include",
      });
      const optJson = await optRes.json();
      if (!optRes.ok || !optJson.success) {
        return {
          success: false,
          error: optJson.error || "Could not start Passkey verification.",
        };
      }

      const assertion = await startAuthentication({
        optionsJSON: optJson.options,
      });

      const verifyRes = await fetch("/api/auth/admin/passkey/auth-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: assertion,
          visitorId: getLocalVisitorId(),
        }),
        credentials: "include",
      });
      const json = await verifyRes.json();
      if (json?.success) markOwnerDeviceLocally();
      return json;
    } catch (err) {
      const msg = (err as Error)?.message || "";
      if (msg.toLowerCase().includes("cancel") || msg.includes("NotAllowedError")) {
        return {
          success: false,
          error:
            "Fingerprint / Passkey prompt was cancelled or no matching passkey exists on this device.",
        };
      }
      return {
        success: false,
        error: msg || "Fingerprint / Passkey authentication failed.",
      };
    }
  },

  logout: async (): Promise<void> => {
    try {
      await fetch("/api/auth/admin", {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // Silently fail — just clear client state
    }
  },

  getData: async (): Promise<PortfolioData | null> => {
    try {
      const res = await fetch("/api/portfolio");
      const json = await res.json();
      return json.success ? json.data : null;
    } catch {
      return null;
    }
  },

  updateData: async (data: PortfolioData): Promise<boolean> => {
    try {
      const res = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      const json = await res.json();
      return json.success;
    } catch {
      return false;
    }
  },

  uploadImage: async (file: File, filename?: string): Promise<string | null> => {
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: base64,
          filename: filename || file.name.replace(/\.[^/.]+$/, ""), // strip extension
        }),
        credentials: "include",
      });

      const json = await res.json();
      return json.success ? json.url : null;
    } catch {
      return null;
    }
  },

  uploadAsset: async (
    file: File,
    filename?: string
  ): Promise<{ success: boolean; url?: string; error?: string; filename?: string }> => {
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: base64,
          filename: filename || file.name.replace(/\.[^/.]+$/, ""),
        }),
        credentials: "include",
      });

      return await res.json();
    } catch {
      return { success: false, error: "Network error during upload." };
    }
  },

  sendEmail: async (
    data: { name: string; email: string; message: string }
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch {
      return { success: false, error: "Network error. Please try again." };
    }
  },

  revalidatePages: async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/revalidate-internal", {
        method: "POST",
        credentials: "include",
      });
      const json = await res.json();
      return json.success;
    } catch {
      return false;
    }
  },

  chat: async (
    message: string
  ): Promise<{ reply: string; loading?: boolean }> => {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const json = await res.json();
      return { reply: json.reply, loading: json.loading };
    } catch {
      return { reply: "Network error. Please check your connection." };
    }
  },
};