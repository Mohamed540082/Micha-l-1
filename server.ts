import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canConsumeCredit,
  consumeCredit,
  ensureSessionAccount,
  linkGmailAccount,
  redeemPromoCode,
  toQuotaSummary,
} from './server/quotaStore.ts';
import {
  generateSpeechWithFallbackChain,
  getGeminiStatus,
  getProvidersStatus,
} from './server/ttsProviders.ts';
import { findVoice, getCountryById, getToneById, type ToneId } from './src/data/voices.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_COOKIE_NAME = 'usful_sid';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function resolveSessionFromRequest(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME];
}

function setSessionCookie(req: Request, res: Response, sessionId: string): void {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = req.secure || proto === 'https';
  const base = `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}; Path=/; Max-Age=2592000; HttpOnly`;
  const cookieValue = isHttps ? `${base}; Secure; SameSite=None; Partitioned` : `${base}; SameSite=Lax`;
  res.setHeader('Set-Cookie', cookieValue);
}

function isSameOriginOrCustomHeader(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'Usful') return true;
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

const TTS_CACHE_MAX = 80;
const TTS_CACHE_DIR = path.resolve(process.cwd(), '.data', 'tts-cache');
const ttsAudioCache = new Map<string, { mimeType: string; buffer: Buffer }>();

function hashCacheKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function getCachedAudio(key: string): { mimeType: string; buffer: Buffer } | undefined {
  const hit = ttsAudioCache.get(key);
  if (hit) {
    ttsAudioCache.delete(key);
    ttsAudioCache.set(key, hit);
    return hit;
  }
  const diskPath = path.join(TTS_CACHE_DIR, `${hashCacheKey(key)}.wav`);
  try {
    if (fs.existsSync(diskPath)) {
      const buffer = fs.readFileSync(diskPath);
      if (buffer.length > 44) {
        const entry = { mimeType: 'audio/wav', buffer };
        setCachedAudioMemory(key, entry);
        return entry;
      }
    }
  } catch {
    // ignore disk cache read errors
  }
  return undefined;
}

function setCachedAudioMemory(key: string, value: { mimeType: string; buffer: Buffer }): void {
  if (ttsAudioCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsAudioCache.delete(oldestKey);
    }
  }
  ttsAudioCache.set(key, value);
}

function setCachedAudio(key: string, value: { mimeType: string; buffer: Buffer }): void {
  setCachedAudioMemory(key, value);
  try {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    const diskPath = path.join(TTS_CACHE_DIR, `${hashCacheKey(key)}.wav`);
    fs.writeFileSync(diskPath, value.buffer);
  } catch {
    // ignore disk cache write errors
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const port = process.env.PORT ? Number(process.env.PORT) : 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/quota', (req, res) => {
    const { sessionId, account, isNewSession } = ensureSessionAccount(
      resolveSessionFromRequest(req),
    );
    if (isNewSession) {
      setSessionCookie(req, res, sessionId);
    }
    res.json({
      quota: toQuotaSummary(account),
      sessionToken: sessionId,
      geminiStatus: getGeminiStatus(),
      providersStatus: getProvidersStatus(),
    });
  });

  app.post('/api/auth/gmail', (req, res) => {
    if (!isSameOriginOrCustomHeader(req)) {
      res.status(403).json({ error: 'طلب غير مصرح به.' });
      return;
    }

    const { sessionId, isNewSession } = ensureSessionAccount(resolveSessionFromRequest(req));
    if (isNewSession) {
      setSessionCookie(req, res, sessionId);
    }

    const body = req.body as { email?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const result = linkGmailAccount(sessionId, email);

    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }

    const message = result.bonusGranted
      ? 'تم تسجيل بريدك Gmail وإضافة 3 فرص جديدة لحسابك!'
      : 'مرحباً بعودتك! تم استرجاع رصيد الفرص الخاص ببريدك.';

    res.json({
      quota: toQuotaSummary(result.account),
      sessionToken: sessionId,
      bonusGranted: result.bonusGranted,
      message,
    });
  });

  app.post('/api/codes/redeem', (req, res) => {
    if (!isSameOriginOrCustomHeader(req)) {
      res.status(403).json({ error: 'طلب غير مصرح به.' });
      return;
    }

    const { sessionId, account, isNewSession } = ensureSessionAccount(
      resolveSessionFromRequest(req),
    );
    if (isNewSession) {
      setSessionCookie(req, res, sessionId);
    }

    const body = req.body as { code?: unknown };
    const code = typeof body.code === 'string' ? body.code : '';
    const result = redeemPromoCode(account.id, code);

    if (!result.ok) {
      res.status(400).json({ error: result.error, quota: toQuotaSummary(account) });
      return;
    }

    const message = result.becameUnlimited
      ? 'تم تفعيل كود المالك بنجاح! لديك الآن عدد لا نهائي من الفرص.'
      : `تم تفعيل الكود بنجاح! تمت إضافة ${result.addedCredits} فرصة لحسابك.`;

    res.json({
      quota: toQuotaSummary(result.account),
      sessionToken: sessionId,
      addedCredits: result.addedCredits,
      becameUnlimited: result.becameUnlimited,
      message,
    });
  });

  app.post('/api/tts', async (req, res) => {
    try {
      if (!isSameOriginOrCustomHeader(req)) {
        res.status(403).json({ error: 'طلب غير مصرح به.' });
        return;
      }

      const { sessionId, account, isNewSession } = ensureSessionAccount(
        resolveSessionFromRequest(req),
      );
      if (isNewSession) {
        setSessionCookie(req, res, sessionId);
      }

      if (!canConsumeCredit(account)) {
        res.status(403).json({
          code: 'QUOTA_EXCEEDED',
          error: account.gmailBonusClaimed
            ? 'انتهت فرصك المجانية. اشترك في قناة إنستغرام @Sticke_say01 للحصول على كودات +15 فرصة.'
            : 'انتهت الفرص الثلاث المجانية. سجّل ببريدك Gmail للحصول على 3 فرص إضافية فقط، أو فعّل كوداً من إنستغرام.',
          quota: toQuotaSummary(account),
        });
        return;
      }

      const body = req.body as {
        text?: unknown;
        countryId?: unknown;
        voiceId?: unknown;
        toneId?: unknown;
        speed?: unknown;
      };

      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'الرجاء إدخال النص المراد تحويله إلى صوت.' });
        return;
      }
      if (rawText.length > 550) {
        res.status(400).json({ error: 'النص يتجاوز الحد الأقصى المسموح به (550 حرفاً).' });
        return;
      }

      const countryId = typeof body.countryId === 'string' ? body.countryId : 'ma';
      const voiceId = typeof body.voiceId === 'string' ? body.voiceId : 'ar-MA-JamalNeural';
      const toneId = (typeof body.toneId === 'string' ? body.toneId : 'normal') as ToneId;
      const numericSpeed =
        typeof body.speed === 'number' && Number.isFinite(body.speed)
          ? Math.min(1.5, Math.max(0.6, body.speed))
          : 1;

      const country = getCountryById(countryId);
      const voice = findVoice(countryId, voiceId);
      const tone = getToneById(toneId);

      const cacheKey = `v2|${voice.id}|${tone.id}|${numericSpeed.toFixed(1)}|${rawText}`;
      const cached = getCachedAudio(cacheKey);
      if (cached) {
        const updatedAccount = consumeCredit(account.id) ?? account;
        res.setHeader('Content-Type', cached.mimeType);
        res.setHeader('Content-Length', String(cached.buffer.length));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Usful-Credits', String(updatedAccount.credits));
        res.setHeader('X-Usful-Unlimited', updatedAccount.isUnlimited ? '1' : '0');
        res.setHeader('X-Usful-Provider', 'cache');
        res.send(cached.buffer);
        return;
      }

      const result = await generateSpeechWithFallbackChain({
        text: rawText,
        country,
        voice,
        tone,
        speed: numericSpeed,
      });

      if (!result.ok) {
        if (result.rateLimited) {
          res.status(429).json({
            code: 'UPSTREAM_QUOTA',
            geminiStatus: getGeminiStatus(),
            providersStatus: getProvidersStatus(),
            error: result.errorMessage,
          });
          return;
        }
        if (result.authError) {
          res.status(403).json({
            geminiStatus: getGeminiStatus(),
            providersStatus: getProvidersStatus(),
            error: result.errorMessage,
          });
          return;
        }
        res.status(502).json({
          geminiStatus: getGeminiStatus(),
          providersStatus: getProvidersStatus(),
          error: result.errorMessage,
        });
        return;
      }

      setCachedAudio(cacheKey, { mimeType: result.mimeType, buffer: result.buffer });

      const updatedAccount = consumeCredit(account.id) ?? account;
      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Content-Length', String(result.buffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Usful-Credits', String(updatedAccount.credits));
      res.setHeader('X-Usful-Unlimited', updatedAccount.isUnlimited ? '1' : '0');
      res.setHeader('X-Usful-Provider', result.provider);
      res.send(result.buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown TTS error';
      console.error('TTS generation error:', message);
      res.status(500).json({
        error: 'حدث خطأ أثناء توليد الصوت بالذكاء الاصطناعي. حاول مجدداً.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
