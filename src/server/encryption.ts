import nodeCrypto from "node:crypto";

const ENC_PREFIX = "enc:v1:";
const ENC_FORMAT_REGEX = /^enc:v1:([A-Za-z0-9+/=]+):([A-Za-z0-9+/=]+):([A-Za-z0-9+/=]+)$/;
const HKDF_INFO = Buffer.from("msarify:user-financial-key:v1", "utf8");

function parseMasterKey(rawKey?: string): Buffer | null {
  const trimmed = rawKey?.trim();
  if (!trimmed) return null;
  if (/^[a-fA-F0-9]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  return nodeCrypto.createHash("sha256").update(trimmed, "utf8").digest();
}

function getPrimaryMasterKey(): Buffer | null {
  return parseMasterKey(process.env.DATA_ENCRYPTION_KEY);
}

function getFallbackMasterKeys(): Buffer[] {
  const keys: Buffer[] = [];
  const prev = parseMasterKey(process.env.DATA_ENCRYPTION_PREVIOUS_KEY);
  if (prev) keys.push(prev);
  return keys;
}

export function isEncryptionEnabled(): boolean {
  return getPrimaryMasterKey() !== null;
}

export function isEncryptedValue(value: unknown): value is string {
  return typeof value === "string" && ENC_FORMAT_REGEX.test(value);
}

function deriveUserKey(masterKey: Buffer, userId: string): Buffer {
  const salt = Buffer.from(userId || "default", "utf8");
  const derived = nodeCrypto.hkdfSync("sha256", masterKey, salt, HKDF_INFO, 32);
  return Buffer.isBuffer(derived) ? derived : Buffer.from(derived);
}

function encryptRawString(plaintext: string, userId: string, aadContext: string): string {
  const masterKey = getPrimaryMasterKey();
  if (!masterKey) {
    return plaintext;
  }

  const key = deriveUserKey(masterKey, userId);
  const iv = nodeCrypto.randomBytes(12); // 96-bit unique random nonce per field
  const cipher = nodeCrypto.createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`${aadContext}:${userId || "default"}`, "utf8"));

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptWithMasterKey(
  masterKey: Buffer,
  encoded: string,
  userId: string,
  aadContext: string
): string | null {
  const match = encoded.match(ENC_FORMAT_REGEX);
  if (!match) return null;

  const iv = Buffer.from(match[1], "base64");
  const authTag = Buffer.from(match[2], "base64");
  const ciphertext = Buffer.from(match[3], "base64");

  const key = deriveUserKey(masterKey, userId);
  const decipher = nodeCrypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(`${aadContext}:${userId || "default"}`, "utf8"));
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

function decryptRawString(encoded: string, userId: string, aadContext: string): string | null {
  const candidates: Buffer[] = [];
  const primary = getPrimaryMasterKey();
  if (primary) candidates.push(primary);
  candidates.push(...getFallbackMasterKeys());

  for (const masterKey of candidates) {
    try {
      return decryptWithMasterKey(masterKey, encoded, userId, aadContext);
    } catch {
      // Try next candidate key if rotation is in progress
    }
  }
  return null;
}

export function encryptNumber(val: number, userId: string, aadContext: string): string | number {
  const safeVal = Number.isFinite(val) ? val : 0;
  if (!isEncryptionEnabled()) return safeVal;
  return encryptRawString(String(safeVal), userId, aadContext);
}

export function decryptNumber(raw: unknown, userId: string, aadContext: string, fallback = 0): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : fallback;
  }
  if (typeof raw === "string") {
    if (isEncryptedValue(raw)) {
      const plain = decryptRawString(raw, userId, aadContext);
      if (plain === null) return fallback;
      const parsed = Number(plain);
      return Number.isFinite(parsed) ? parsed : fallback;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function encryptText(val: string, userId: string, aadContext: string): string {
  const safeText = typeof val === "string" ? val : "";
  if (!isEncryptionEnabled()) return safeText;
  return encryptRawString(safeText, userId, aadContext);
}

export function decryptText(raw: unknown, userId: string, aadContext: string, fallback = ""): string {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== "string") return String(raw);
  if (!isEncryptedValue(raw)) return raw;

  const plain = decryptRawString(raw, userId, aadContext);
  return plain !== null ? plain : fallback;
}

/**
 * Safely encrypts any legacy plaintext financial records in-place inside SQLite
 * without dropping, recreating, or altering any tables.
 */
export function migratePlaintextFinancialData(db: any): {
  migratedUsers: number;
  migratedTransactions: number;
  migratedSubscriptions: number;
  migratedRecurring: number;
  migratedLoans: number;
  migratedSnapshots: number;
} {
  const stats = {
    migratedUsers: 0,
    migratedTransactions: 0,
    migratedSubscriptions: 0,
    migratedRecurring: 0,
    migratedLoans: 0,
    migratedSnapshots: 0,
  };

  if (!isEncryptionEnabled() || !db) {
    return stats;
  }

  const runMigration = db.transaction(() => {
    // 1. Users balances & thresholds
    const users = db.prepare(`
      SELECT id, budgetThreshold, initialCash, initialBank, emergencyFund, savingsFund
      FROM users
    `).all() as any[];

    const updateUser = db.prepare(`
      UPDATE users
      SET budgetThreshold = ?, initialCash = ?, initialBank = ?, emergencyFund = ?, savingsFund = ?
      WHERE id = ?
    `);

    for (const u of users) {
      const uid = u.id;
      const needsBudget = !isEncryptedValue(u.budgetThreshold);
      const needsCash = !isEncryptedValue(u.initialCash);
      const needsBank = !isEncryptedValue(u.initialBank);
      const needsEmergency = !isEncryptedValue(u.emergencyFund);
      const needsSavings = !isEncryptedValue(u.savingsFund);

      if (needsBudget || needsCash || needsBank || needsEmergency || needsSavings) {
        const bVal = needsBudget
          ? encryptNumber(decryptNumber(u.budgetThreshold, uid, "users:budgetThreshold", 0), uid, "users:budgetThreshold")
          : u.budgetThreshold;
        const cVal = needsCash
          ? encryptNumber(decryptNumber(u.initialCash, uid, "users:initialCash", 0), uid, "users:initialCash")
          : u.initialCash;
        const bkVal = needsBank
          ? encryptNumber(decryptNumber(u.initialBank, uid, "users:initialBank", 0), uid, "users:initialBank")
          : u.initialBank;
        const eVal = needsEmergency
          ? encryptNumber(decryptNumber(u.emergencyFund, uid, "users:emergencyFund", 0), uid, "users:emergencyFund")
          : u.emergencyFund;
        const sVal = needsSavings
          ? encryptNumber(decryptNumber(u.savingsFund, uid, "users:savingsFund", 0), uid, "users:savingsFund")
          : u.savingsFund;

        updateUser.run(bVal, cVal, bkVal, eVal, sVal, uid);
        stats.migratedUsers++;
      }
    }

    // 2. Transactions
    const txs = db.prepare("SELECT id, amount, description, userId FROM transactions").all() as any[];
    const updateTx = db.prepare("UPDATE transactions SET amount = ?, description = ? WHERE id = ?");
    for (const tx of txs) {
      const uid = tx.userId || "default";
      const needsAmount = !isEncryptedValue(tx.amount);
      const needsDesc = !isEncryptedValue(tx.description);
      if (needsAmount || needsDesc) {
        const encAmt = needsAmount
          ? encryptNumber(decryptNumber(tx.amount, uid, "transactions:amount", 0), uid, "transactions:amount")
          : tx.amount;
        const encDesc = needsDesc
          ? encryptText(decryptText(tx.description, uid, "transactions:description", ""), uid, "transactions:description")
          : tx.description;
        updateTx.run(encAmt, encDesc, tx.id);
        stats.migratedTransactions++;
      }
    }

    // 3. Subscriptions
    const subs = db.prepare("SELECT id, name, amount, userId FROM subscriptions").all() as any[];
    const updateSub = db.prepare("UPDATE subscriptions SET name = ?, amount = ? WHERE id = ?");
    for (const sub of subs) {
      const uid = sub.userId || "default";
      const needsName = !isEncryptedValue(sub.name);
      const needsAmount = !isEncryptedValue(sub.amount);
      if (needsName || needsAmount) {
        const encName = needsName
          ? encryptText(decryptText(sub.name, uid, "subscriptions:name", ""), uid, "subscriptions:name")
          : sub.name;
        const encAmt = needsAmount
          ? encryptNumber(decryptNumber(sub.amount, uid, "subscriptions:amount", 0), uid, "subscriptions:amount")
          : sub.amount;
        updateSub.run(encName, encAmt, sub.id);
        stats.migratedSubscriptions++;
      }
    }

    // 4. Recurring transactions
    const recs = db.prepare("SELECT id, amount, description, userId FROM recurring_transactions").all() as any[];
    const updateRec = db.prepare("UPDATE recurring_transactions SET amount = ?, description = ? WHERE id = ?");
    for (const rec of recs) {
      const uid = rec.userId || "default";
      const needsAmount = !isEncryptedValue(rec.amount);
      const needsDesc = !isEncryptedValue(rec.description);
      if (needsAmount || needsDesc) {
        const encAmt = needsAmount
          ? encryptNumber(decryptNumber(rec.amount, uid, "recurring_transactions:amount", 0), uid, "recurring_transactions:amount")
          : rec.amount;
        const encDesc = needsDesc
          ? encryptText(decryptText(rec.description, uid, "recurring_transactions:description", ""), uid, "recurring_transactions:description")
          : rec.description;
        updateRec.run(encAmt, encDesc, rec.id);
        stats.migratedRecurring++;
      }
    }

    // 5. Loans
    const loans = db.prepare("SELECT id, amount, remainingAmount, personName, description, userId FROM loans").all() as any[];
    const updateLoan = db.prepare(`
      UPDATE loans SET amount = ?, remainingAmount = ?, personName = ?, description = ? WHERE id = ?
    `);
    for (const loan of loans) {
      const uid = loan.userId || "default";
      const needsAmt = !isEncryptedValue(loan.amount);
      const needsRem = !isEncryptedValue(loan.remainingAmount);
      const needsPerson = !isEncryptedValue(loan.personName);
      const needsDesc = !isEncryptedValue(loan.description);
      if (needsAmt || needsRem || needsPerson || needsDesc) {
        const encAmt = needsAmt
          ? encryptNumber(decryptNumber(loan.amount, uid, "loans:amount", 0), uid, "loans:amount")
          : loan.amount;
        const encRem = needsRem
          ? encryptNumber(decryptNumber(loan.remainingAmount, uid, "loans:remainingAmount", 0), uid, "loans:remainingAmount")
          : loan.remainingAmount;
        const encPerson = needsPerson
          ? encryptText(decryptText(loan.personName, uid, "loans:personName", ""), uid, "loans:personName")
          : loan.personName;
        const encDesc = needsDesc
          ? encryptText(decryptText(loan.description, uid, "loans:description", ""), uid, "loans:description")
          : loan.description;
        updateLoan.run(encAmt, encRem, encPerson, encDesc, loan.id);
        stats.migratedLoans++;
      }
    }

    // 6. Snapshots
    const snaps = db.prepare("SELECT id, totalAmount, cashAmount, bankAmount, data, userId FROM snapshots").all() as any[];
    const updateSnap = db.prepare(`
      UPDATE snapshots SET totalAmount = ?, cashAmount = ?, bankAmount = ?, data = ? WHERE id = ?
    `);
    for (const snap of snaps) {
      const uid = snap.userId || "default";
      const needsTotal = !isEncryptedValue(snap.totalAmount);
      const needsCash = !isEncryptedValue(snap.cashAmount);
      const needsBank = !isEncryptedValue(snap.bankAmount);
      const needsData = !isEncryptedValue(snap.data);
      if (needsTotal || needsCash || needsBank || needsData) {
        const encTotal = needsTotal
          ? encryptNumber(decryptNumber(snap.totalAmount, uid, "snapshots:totalAmount", 0), uid, "snapshots:totalAmount")
          : snap.totalAmount;
        const encCash = needsCash
          ? encryptNumber(decryptNumber(snap.cashAmount, uid, "snapshots:cashAmount", 0), uid, "snapshots:cashAmount")
          : snap.cashAmount;
        const encBank = needsBank
          ? encryptNumber(decryptNumber(snap.bankAmount, uid, "snapshots:bankAmount", 0), uid, "snapshots:bankAmount")
          : snap.bankAmount;
        const encData = needsData
          ? encryptText(decryptText(snap.data, uid, "snapshots:data", "[]"), uid, "snapshots:data")
          : snap.data;
        updateSnap.run(encTotal, encCash, encBank, encData, snap.id);
        stats.migratedSnapshots++;
      }
    }
  });

  runMigration();
  return stats;
}
