import { Transaction, Subscription, Snapshot, UserProfile, DiscordBotStatus, DiscordAdminSettings, UserActivityStats } from "../types";

const API_BASE = "/api";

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
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  },

  async login(credentials: any): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  },

  // User Profile
  async getUser(uid: string): Promise<UserProfile | null> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },
  
  async saveUser(uid: string, profile: Partial<UserProfile>): Promise<void> {
    await fetch(`${API_BASE}/users`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ id: uid, ...profile }),
    });
  },

  async convertCurrency(uid: string, ratio: number): Promise<void> {
    await fetch(`${API_BASE}/users/${encodeURIComponent(uid)}/convert-currency`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ ratio }),
    });
  },

  // Transactions
  async getTransactions(uid: string): Promise<Transaction[]> {
    const res = await fetch(`${API_BASE}/transactions/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async addTransaction(t: Transaction): Promise<void> {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(t),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Error ${res.status}`);
    }
  },

  async deleteTransaction(id: string): Promise<void> {
    await fetch(`${API_BASE}/transactions/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },

  async clearTransactions(uid: string): Promise<void> {
    await fetch(`${API_BASE}/transactions/user/${encodeURIComponent(uid)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },

  // Subscriptions
  async getSubscriptions(uid: string): Promise<Subscription[]> {
    const res = await fetch(`${API_BASE}/subscriptions/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async saveSubscription(s: Subscription): Promise<void> {
    await fetch(`${API_BASE}/subscriptions`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(s),
    });
  },

  async deleteSubscription(id: string): Promise<void> {
    await fetch(`${API_BASE}/subscriptions/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },

  // Snapshots
  async getSnapshots(uid: string): Promise<Snapshot[]> {
    const res = await fetch(`${API_BASE}/snapshots/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async addSnapshot(s: Snapshot): Promise<void> {
    await fetch(`${API_BASE}/snapshots`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(s),
    });
  },

  // Notifications
  async getNotifications(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async addNotification(n: any): Promise<void> {
    await fetch(`${API_BASE}/notifications`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(n),
    });
  },

  async markAllNotificationsRead(uid: string): Promise<void> {
    await fetch(`${API_BASE}/notifications/read-all/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
  },

  async markNotificationRead(id: string): Promise<void> {
    await fetch(`${API_BASE}/notifications/read/${encodeURIComponent(id)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
  },

  async deleteNotification(id: string): Promise<void> {
    await fetch(`${API_BASE}/notifications/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },

  // Loans
  async getLoans(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/loans/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async saveLoan(loan: any): Promise<void> {
    await fetch(`${API_BASE}/loans`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(loan),
    });
  },

  async repayLoan(id: string, amount: number): Promise<void> {
    await fetch(`${API_BASE}/loans/${encodeURIComponent(id)}/repay`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ amount }),
    });
  },

  async deleteLoan(id: string): Promise<void> {
    await fetch(`${API_BASE}/loans/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },

  // Recurring Transactions
  async getRecurring(uid: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/recurring/${encodeURIComponent(uid)}`, {
      headers: getSimpleHeaders(),
    });
    return res.json();
  },

  async saveRecurring(recurring: any): Promise<void> {
    await fetch(`${API_BASE}/recurring`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(recurring),
    });
  },

  async deleteRecurring(id: string): Promise<void> {
    await fetch(`${API_BASE}/recurring/${encodeURIComponent(id)}`, { 
      method: "DELETE",
      headers: getSimpleHeaders(),
    });
  },
  
  // Admin Endpoints
  async getAdminUsers(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/users`, {
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async broadcastNotification(title: string, message: string): Promise<void> {
    await fetch(`${API_BASE}/admin/broadcast`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ title, message }),
    });
  },

  async resetUserPassword(uid: string, newPassword: string): Promise<void> {
    await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}/reset-password`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ newPassword }),
    });
  },

  async deleteUser(uid: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to delete user");
    }
  },

  async setUserAiAccess(uid: string, aiAccess: boolean): Promise<{ status: string; aiAccess: boolean }> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(uid)}/ai-access`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ aiAccess }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to update AI access");
    }
    return data;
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
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Error ${res.status}`);
    }
    return data;
  },

  async getDiscordAdminSettings(): Promise<DiscordAdminSettings> {
    const res = await fetch(`${API_BASE}/admin/discord-settings`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to get admin discord settings");
    }
    return res.json();
  },

  async saveDiscordAdminSettings(settings: Partial<DiscordAdminSettings>): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/discord-settings`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to save admin discord settings");
    }
  },

  async setupDiscordChannels(targetId?: string): Promise<{ success: boolean; message: string; channelsList?: any[] }> {
    const res = await fetch(`${API_BASE}/admin/discord-setup-channels`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ targetId }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to setup Discord channels");
    }
    return data;
  },

  async sendDiscordTestLog(): Promise<{ status: string; message: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-test-log`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to send test log");
    }
    return data;
  },

  async triggerDiscordBackup(): Promise<{ success: boolean; message: string; channelName?: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-trigger-backup`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to trigger database backup");
    }
    return data;
  },

  async getUserActivityStats(): Promise<UserActivityStats> {
    const res = await fetch(`${API_BASE}/admin/user-activity-stats`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to fetch user activity statistics");
    }
    return data;
  },

  async sendDiscordActivityReport(type: 'daily' | 'weekly'): Promise<{ success: boolean; message: string; channelName?: string }> {
    const res = await fetch(`${API_BASE}/admin/discord-activity-report`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ type }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to send activity report");
    }
    return data;
  },

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const res = await fetch(`${API_BASE}/users/change-password`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, oldPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
  },

  async getExchangeRates(base: string = 'SAR'): Promise<any> {
    try {
      const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`);
      const data = await res.json();
      return data.rates;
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
    return res.json();
  },

  async regenerateDiscordKey(uid: string): Promise<{ discordAccessKey: string }> {
    const res = await fetch(`${API_BASE}/discord/regenerate-key/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async toggleDiscordNotifications(uid: string, enabled: boolean): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/toggle-notifications/${encodeURIComponent(uid)}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ enabled }),
    });
    return res.json();
  },

  async unlinkDiscord(uid: string): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/unlink/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async sendDiscordTestNotification(uid: string): Promise<{ success: boolean; message?: string; error?: string }> {
    const res = await fetch(`${API_BASE}/discord/test-notification/${encodeURIComponent(uid)}`, { 
      method: "POST",
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async linkDiscordManual(userId: string, discordUserId: string, discordUsername?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/discord/link-key`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, discordUserId, discordUsername }),
    });
    return res.json();
  }
};
