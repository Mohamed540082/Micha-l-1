import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface AccountRecord {
  id: string;
  email: string | null;
  credits: number;
  isUnlimited: boolean;
  gmailBonusClaimed: boolean;
  redeemedCodes: string[];
  createdAt: string;
  updatedAt: string;
}

interface QuotaStoreData {
  sessions: Record<string, string>; // sessionId -> accountId
  accounts: Record<string, AccountRecord>; // accountId -> AccountRecord
  emailToAccount: Record<string, string>; // normalized gmail -> accountId
}

export interface QuotaSummary {
  credits: number;
  isUnlimited: boolean;
  email: string | null;
  gmailBonusClaimed: boolean;
  redeemedCount: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'quota-store.json');

const FIFTEEN_CHANCE_CODES = new Set([
  'STICKE-15A',
  'USFUL-15B',
  'ARAFAT-15C',
  'DARIJA-15D',
  'VOICE-15E',
  'MAROC-15F',
  'IG-STICK-15G',
  'STUDIO-15H',
  'CREATOR-15J',
  'REELS-15K',
]);

const DEFAULT_OWNER_INFINITE_CODE = 'USFUL-OWNER-INF99';

function isOwnerInfiniteCode(normalized: string): boolean {
  if (normalized === DEFAULT_OWNER_INFINITE_CODE) {
    return true;
  }
  const envCode = (process.env.OWNER_UNLIMITED_CODE || '').trim().toUpperCase();
  return envCode.length >= 6 && normalized === envCode;
}

function loadStore(): QuotaStoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<QuotaStoreData>;
      return {
        sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
        emailToAccount:
          parsed.emailToAccount && typeof parsed.emailToAccount === 'object'
            ? parsed.emailToAccount
            : {},
      };
    }
  } catch (err) {
    console.error('Failed to read quota store, starting fresh:', err);
  }
  return { sessions: {}, accounts: {}, emailToAccount: {} };
}

function saveStore(store: QuotaStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let storeCache: QuotaStoreData = loadStore();

export function toQuotaSummary(account: AccountRecord): QuotaSummary {
  return {
    credits: account.credits,
    isUnlimited: account.isUnlimited,
    email: account.email,
    gmailBonusClaimed: account.gmailBonusClaimed,
    redeemedCount: account.redeemedCodes.length,
  };
}

export function ensureSessionAccount(existingSessionId?: string): {
  sessionId: string;
  account: AccountRecord;
  isNewSession: boolean;
} {
  if (existingSessionId && typeof existingSessionId === 'string') {
    const mappedAccountId = storeCache.sessions[existingSessionId];
    if (mappedAccountId && storeCache.accounts[mappedAccountId]) {
      return {
        sessionId: existingSessionId,
        account: storeCache.accounts[mappedAccountId],
        isNewSession: false,
      };
    }
  }

  const sessionId = crypto.randomBytes(24).toString('hex');
  const accountId = `guest_${crypto.randomBytes(12).toString('hex')}`;
  const now = new Date().toISOString();

  const account: AccountRecord = {
    id: accountId,
    email: null,
    credits: 3, // Every new visitor starts with 3 free generation chances
    isUnlimited: false,
    gmailBonusClaimed: false,
    redeemedCodes: [],
    createdAt: now,
    updatedAt: now,
  };

  storeCache.accounts[accountId] = account;
  storeCache.sessions[sessionId] = accountId;
  saveStore(storeCache);

  return { sessionId, account, isNewSession: true };
}

export function canConsumeCredit(account: AccountRecord): boolean {
  return account.isUnlimited || account.credits > 0;
}

export function consumeCredit(accountId: string): AccountRecord | null {
  const account = storeCache.accounts[accountId];
  if (!account) return null;
  if (account.isUnlimited) {
    return account;
  }
  if (account.credits <= 0) {
    return null;
  }
  account.credits -= 1;
  account.updatedAt = new Date().toISOString();
  saveStore(storeCache);
  return account;
}

export function linkGmailAccount(
  sessionId: string,
  rawEmail: string,
): { ok: true; account: AccountRecord; bonusGranted: boolean } | { ok: false; error: string } {
  const email = rawEmail.trim().toLowerCase();
  const gmailRegex = /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/i;
  if (!gmailRegex.test(email) || email.length > 120) {
    return {
      ok: false,
      error: 'الرجاء إدخال بريد جيميل صحيح ينتهي بـ @gmail.com.',
    };
  }

  const currentAccountId = storeCache.sessions[sessionId];
  const currentAccount = currentAccountId ? storeCache.accounts[currentAccountId] : undefined;
  const existingGmailAccountId = storeCache.emailToAccount[email];

  if (existingGmailAccountId && storeCache.accounts[existingGmailAccountId]) {
    const targetAccount = storeCache.accounts[existingGmailAccountId];

    // If current guest session had unused/redeemed state before linking, merge safely once
    if (currentAccount && currentAccount.id !== targetAccount.id && currentAccount.email === null) {
      if (currentAccount.isUnlimited) {
        targetAccount.isUnlimited = true;
      }
      for (const code of currentAccount.redeemedCodes) {
        if (!targetAccount.redeemedCodes.includes(code)) {
          targetAccount.redeemedCodes.push(code);
          targetAccount.credits += 15;
        }
      }
      targetAccount.updatedAt = new Date().toISOString();
    }

    storeCache.sessions[sessionId] = targetAccount.id;
    saveStore(storeCache);
    return { ok: true, account: targetAccount, bonusGranted: false };
  }

  // First time this Gmail registers: grant +3 extra chances ONLY
  if (currentAccount && currentAccount.email === null) {
    currentAccount.email = email;
    if (!currentAccount.gmailBonusClaimed) {
      currentAccount.credits += 3;
      currentAccount.gmailBonusClaimed = true;
    }
    currentAccount.updatedAt = new Date().toISOString();
    storeCache.emailToAccount[email] = currentAccount.id;
    saveStore(storeCache);
    return { ok: true, account: currentAccount, bonusGranted: true };
  }

  const newAccountId = `gmail_${crypto.randomBytes(12).toString('hex')}`;
  const now = new Date().toISOString();
  const newAccount: AccountRecord = {
    id: newAccountId,
    email,
    credits: 3, // +3 Gmail bonus chances only
    isUnlimited: false,
    gmailBonusClaimed: true,
    redeemedCodes: [],
    createdAt: now,
    updatedAt: now,
  };
  storeCache.accounts[newAccountId] = newAccount;
  storeCache.emailToAccount[email] = newAccountId;
  storeCache.sessions[sessionId] = newAccountId;
  saveStore(storeCache);

  return { ok: true, account: newAccount, bonusGranted: true };
}

export function redeemPromoCode(
  accountId: string,
  rawCode: string,
):
  | { ok: true; account: AccountRecord; addedCredits: number; becameUnlimited: boolean }
  | { ok: false; error: string } {
  const account = storeCache.accounts[accountId];
  if (!account) {
    return { ok: false, error: 'الجلسة غير صالحة. أعد تحميل الصفحة.' };
  }

  const normalized = rawCode
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\s]/g, '')
    .toUpperCase();
  if (!normalized || normalized.length > 40) {
    return { ok: false, error: 'الرجاء إدخال كود تفعيل صحيح.' };
  }

  if (isOwnerInfiniteCode(normalized)) {
    account.isUnlimited = true;
    account.updatedAt = new Date().toISOString();
    saveStore(storeCache);
    return { ok: true, account, addedCredits: 0, becameUnlimited: true };
  }

  if (!FIFTEEN_CHANCE_CODES.has(normalized)) {
    return {
      ok: false,
      error: 'هذا الكود غير صحيح. تابع قناة إنستغرام @Sticke_say01 للحصول على الكودات الصحيحة.',
    };
  }

  if (account.redeemedCodes.includes(normalized)) {
    return {
      ok: false,
      error: 'سبق لك استعمال هذا الكود من قبل. جرّب كوداً جديداً من قناة إنستغرام.',
    };
  }

  account.redeemedCodes.push(normalized);
  account.credits += 15;
  account.updatedAt = new Date().toISOString();
  saveStore(storeCache);

  return { ok: true, account, addedCredits: 15, becameUnlimited: false };
}
