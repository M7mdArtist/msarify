import { Transaction, Subscription, Snapshot, UserProfile, DiscordBotStatus, DiscordAdminSettings, UserActivityStats } from "../types";

const API_BASE = "/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseResponse<T>(res: Response, fallbackError = `Error ${res.status}`): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (data && typeof data === "object" && "error" in data && typeof (data as any).error === "string")
      ? (data as any).error
      : fallbackError;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

async function parseArrayResponse<T>(res: Response): Promise<T[]> {
  const data = await parseResponse<unknown>(res);
  return Array.isArray(data) ? (data as T[]) : [];
}

/**
 * Helper to build secure headers with JWT Authorization token
 */
function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extraHeaders,
  };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
}

/**
 * Helper to build headers for GET/DELETE requests
 */
function getSimpleHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
}

export const api = {
  // Auth
  async signup(profile: any): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    return parseResponse<any>(res, "Failed to sign up");
  },

  async login(credentials: any): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    return parseResponse<any>(res, "Failed to log in");
  },

  // User Profile
  async getUser(uid: string): Promise<UserProfile | null> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseResponse<UserProfile | null>(res, "Failed to fetch user profile");
  },
  
  async saveUser(uid: string, profile: Partial<UserProfile>): Promise<void> {
    const res = await fetch(`${API_BASE}/users`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ id: uid, ...profile }),
    });
    await parseResponse<any>(res, "Failed to update user profile");
  },

  async convertCurrency(uid: string, ratio: number): Promise<void> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(uid)}/convert-currency`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ ratio }),
    });
    await parseResponse<any>(res, "Failed to convert currency");
  },

  // Transactions
  async getTransactions(uid: string): Promise<Transaction[]> {
    const res = await fetch(`${API_BASE}/transactions/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<Transaction>(res);
  },

  async addTransaction(t: Transaction): Promise<void> {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(t),
    });
    await parseResponse<any>(res, `Error ${res.status}`);
  },

  async deleteTransaction(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/transactions/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete transaction");
  },

  async clearTransactions(uid: string): Promise<void> {
    const res = await fetch(`${API_BASE}/transactions/user/${encodeURIComponent(uid)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to clear transactions");
  },

  // Subscriptions
  async getSubscriptions(uid: string): Promise<Subscription[]> {
    const res = await fetch(`${API_BASE}/subscriptions/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<Subscription>(res);
  },

  async saveSubscription(s: Subscription): Promise<void> {
    const res = await fetch(`${API_BASE}/subscriptions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(s),
    });
    await parseResponse<any>(res, "Failed to save subscription");
  },

  async deleteSubscription(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/subscriptions/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete subscription");
  },

  // Snapshots
  async getSnapshots(uid: string): Promise<Snapshot[]> {
    const res = await fetch(`${API_BASE}/snapshots/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<Snapshot>(res);
  },

  async addSnapshot(s: Snapshot): Promise<void> {
    const res = await fetch(`${API_BASE}/snapshots`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(s),
    });
    await parseResponse<any>(res, "Failed to save snapshot");
  },

  // Notifications
  async getNotifications(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<any>(res);
  },

  async addNotification(n: any): Promise<void> {
    const res = await fetch(`${API_BASE}/notifications`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(n),
    });
    await parseResponse<any>(res, "Failed to save notification");
  },

  async markAllNotificationsRead(uid: string): Promise<void> {
    const res = await fetch(`${API_BASE}/notifications/read-all/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    await parseResponse<any>(res, "Failed to mark notifications read");
  },

  async markNotificationRead(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/notifications/read/${encodeURIComponent(id)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    await parseResponse<any>(res, "Failed to mark notification read");
  },

  async deleteNotification(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete notification");
  },

  // Loans
  async getLoans(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/loans/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<any>(res);
  },

  async saveLoan(loan: any): Promise<void> {
    const res = await fetch(`${API_BASE}/loans`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(loan),
    });
    await parseResponse<any>(res, "Failed to save loan");
  },

  async repayLoan(id: string, amount: number): Promise<void> {
    const res = await fetch(`${API_BASE}/loans/${encodeURIComponent(id)}/repay`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ amount }),
    });
    await parseResponse<any>(res, "Failed to repay loan");
  },

  async deleteLoan(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/loans/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete loan");
  },

  // Recurring Transactions
  async getRecurring(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/recurring/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseArrayResponse<any>(res);
  },

  async saveRecurring(recurring: any): Promise<void> {
    const res = await fetch(`${API_BASE}/recurring`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(recurring),
    });
    await parseResponse<any>(res, "Failed to save recurring transaction");
  },

  async deleteRecurring(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/recurring/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete recurring transaction");
  },
  
  // Admin Endpoints
  async getAdminUsers(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/users`, {
      headers: getAuthHeaders(),
    });
    return parseArrayResponse<any>(res);
  },

  async broadcastNotification(title: string, message: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/broadcast`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ title, message }),
    });
    await parseResponse<any>(res, "Failed to broadcast notification");
  },

  async resetUserPassword(uid: string, newPassword: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}/reset-password`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ newPassword }),
    });
    await parseResponse<any>(res, "Failed to reset user password");
  },

  async deleteUser(uid: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    await parseResponse<any>(res, "Failed to delete user");
  },

  async setUserAiAccess(uid: string, aiAccess: boolean): Promise<{ status: string; aiAccess: boolean }> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}/ai-access`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ aiAccess }),
    });
    return parseResponse<{ status: string; aiAccess: boolean }>(res, "Failed to update AI access");
  },

  async analyzeReceipt(
    imageBase64: string,
    mimeType: string,
    language: 'ar' | 'en',
    appCurrency: string
  ): Promise<{ amount?: number; description?: string; category?: string; wallet?: string }> {
    const res = await fetch(`${API_BASE}/ai/analyze-receipt`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ imageBase64, mimeType, language, appCurrency }),
    });
    return parseResponse<{ amount?: number; description?: string; category?: string; wallet?: string }>(res, `Error ${res.status}`);
  },

  async getDiscordAdminSettings(): Promise<DiscordAdminSettings> {
    const res = await fetch(`${API_BASE}/admin/discord-settings`, {
      headers: getAuthHeaders(),
    });
    return parseResponse<DiscordAdminSettings>(res, "Failed to get admin discord settings");
  },

  async saveDiscordAdminSettings(settings: Partial<DiscordAdminSettings>): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/discord-settings`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(settings),
    });
    await parseResponse<any>(res, "Failed to save admin discord settings");
  },

  async setupDiscordChannels(targetId?: string): Promise<{ success: boolean; message: string; channelsList?: any[] }> {
    const res = await fetch(`${API_BASE}/admin/discord-setup-channels`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ targetId }),
    });
    return parseResponse<{ success: boolean; message: string; channelsList?: any[] }>(res, "Failed to setup Discord channels");
  },

  async sendDiscordTestLog(): Promise<{ status: string; message: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-test-log`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    return parseResponse<{ status: string; message: string }>(res, "Failed to send test log");
  },

  async triggerDiscordBackup(): Promise<{ success: boolean; message: string; channelName?: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-trigger-backup`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    return parseResponse<{ success: boolean; message: string; channelName?: string }>(res, "Failed to trigger database backup");
  },

  async getUserActivityStats(): Promise<UserActivityStats> {
    const res = await fetch(`${API_BASE}/admin/user-activity-stats`, {
      headers: getAuthHeaders(),
    });
    return parseResponse<UserActivityStats>(res, "Failed to fetch user activity statistics");
  },

  async sendDiscordActivityReport(type: 'daily' | 'weekly'): Promise<{ success: boolean; message: string; channelName?: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-activity-report`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ type }),
    });
    return parseResponse<{ success: boolean; message: string; channelName?: string }>(res, "Failed to send activity report");
  },

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const res = await fetch(`${API_BASE}/users/change-password`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, oldPassword, newPassword }),
    });
    await parseResponse<any>(res, "Failed to change password");
  },

  async getExchangeRates(base: string = 'SAR'): Promise<any> {
    try {
      const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`);
      const data = await res.json();
      return data.rates || { "USD": 0.27, "SAR": 1, "KWD": 0.082, "AED": 0.98 };
    } catch (err) {
      console.error("Failed to fetch exchange rates", err);
      return { "USD": 0.27, "SAR": 1, "KWD": 0.082, "AED": 0.98 };
    }
  },

  // Discord Bot
  async getDiscordStatus(uid: string): Promise<DiscordBotStatus> {
    const res = await fetch(`${API_BASE}/discord/status/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return parseResponse<DiscordBotStatus>(res, "Failed to fetch Discord status");
  },

  async regenerateDiscordKey(uid: string): Promise<{ discordAccessKey: string }> {
    const res = await fetch(`${API_BASE}/discord/regenerate-key/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    return parseResponse<{ discordAccessKey: string }>(res, "Failed to regenerate key");
  },

  async toggleDiscordNotifications(uid: string, enabled: boolean): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/toggle-notifications/${encodeURIComponent(uid)}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ enabled }),
    });
    return parseResponse<any>(res, "Failed to update notification settings");
  },

  async unlinkDiscord(uid: string): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/unlink/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    return parseResponse<any>(res, "Failed to unlink discord account");
  },

  async sendDiscordTestNotification(uid: string): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await fetch(`${API_BASE}/discord/test-notification/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      throw new ApiError(data?.error || "Unauthorized", 401);
    }
    return data;
  },

  async linkDiscordManual(userId: string, discordUserId: string, discordUsername?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/link-key`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, discordUserId, discordUsername }),
    });
    return parseResponse<any>(res, "Failed to link Discord account");
  }
};
