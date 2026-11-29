/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TransactionCategory = 
  | 'salary'      // راتب
  | 'living'      // سكن ومعيشة
  | 'bills'       // فواتير والتزامات
  | 'food'        // طعام
  | 'transport'   // مواصلات
  | 'health'      // صحة
  | 'shopping'    // تسوق
  | 'entertainment' // ترفيه
  | 'investment'  // استثمار
  | 'gift'        // هدايا
  | 'other'       // أخرى
  | 'transfer';    // تحويل

export type TransactionType = 'expense' | 'income' | 'transfer';

export type WalletType = 'cash' | 'bank' | 'emergency' | 'savings';

export type NecessityType = 'necessity' | 'luxury'; // ضروريات vs كماليات

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  category: TransactionCategory;
  type: TransactionType;
  necessity?: NecessityType;
  wallet: WalletType;
  toWallet?: WalletType; // For transfers
  date: string; // ISO string
  userId: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  nextBillingDate: string;
  category: TransactionCategory;
  wallet?: WalletType;
  autoDeduct?: number | boolean;
  userId: string;
}

export interface Snapshot {
  id?: string;
  date: string;
  totalAmount: number;
  cashAmount: number;
  bankAmount: number;
  transactionCount: number;
  userId: string;
  transactions: Transaction[];
}

export interface UserProfile {
  displayName: string;
  email: string;
  budgetThreshold: number;
  initialCash?: number;
  initialBank?: number;
  currency?: string;
  emergencyFund?: number;
  savingsFund?: number;
  hasSeenTutorial?: boolean;
  isAdmin?: boolean;
  aiAccess?: boolean;
  siriToken?: string;
  theme?: 'dark' | 'light';
  language?: 'ar' | 'en';
  privacyMode?: boolean;
  discordAccessKey?: string;
  discordUserId?: string;
  discordUsername?: string;
  discordNotificationsEnabled?: boolean;
}

export interface DiscordBotStatus {
  botOnline: boolean;
  botUsername?: string;
  botId?: string;
  botAvatar?: string;
  botDmUrl?: string;
  isLinked: boolean;
  discordUsername?: string;
  discordUserId?: string;
  discordAccessKey?: string;
  notificationsEnabled?: boolean;
}

export interface DiscordAdminChannelInfo {
  id: string;
  name: string;
  topic: string;
  key: string;
}

export interface DiscordAdminSettings {
  targetId: string;
  logsEnabled: boolean;
  backupEnabled: boolean;
  lastBackupAt?: string;
  botOnline: boolean;
  targetName?: string;
  serverName?: string;
  categoryName?: string;
  channels?: DiscordAdminChannelInfo[];
  dailyActivityEnabled?: boolean;
  weeklyActivityEnabled?: boolean;
  lastDailyActivityAt?: string;
  lastWeeklyActivityAt?: string;
}

export interface UserActivityStats {
  totalUsers: number;
  activeToday: number;
  activeThisWeek: number;
  inactive3to7Days: number;
  inactive7to14Days: number;
  inactiveOver14Days: number;
  newUsersThisWeek: number;
  todayTransactionsCount: number;
  todayTransactionsVolume: number;
  weekTransactionsCount: number;
  weekTransactionsVolume: number;
  lastDailyReportAt?: string;
  lastWeeklyReportAt?: string;
  dailyEnabled: boolean;
  weeklyEnabled: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  userId: string;
}

export type LoanType = 'borrowed' | 'lent';
export type LoanStatus = 'active' | 'paid' | 'overdue';

export interface Loan {
  id: string;
  amount: number;
  remainingAmount: number;
  personName: string;
  description: string;
  type: LoanType;
  status: LoanStatus;
  dueDate: string;
  startDate: string;
  userId: string;
  wallet: WalletType;
}
