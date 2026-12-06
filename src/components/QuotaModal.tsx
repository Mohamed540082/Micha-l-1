import {
  CheckCircle2,
  ExternalLink,
  Infinity as InfinityIcon,
  KeyRound,
  Mail,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';

export interface QuotaState {
  credits: number;
  isUnlimited: boolean;
  email: string | null;
  gmailBonusClaimed: boolean;
  redeemedCount: number;
}

export interface GeminiStatus {
  rateLimited: boolean;
  resetAt: number | null;
  waitHint: string;
  successfulGenerations: number;
}

export interface ProviderSummary {
  id: 'gemini' | 'azure' | 'groq' | 'elevenlabs';
  label: string;
  freeTierNote: string;
  configured: boolean;
  rateLimited: boolean;
  waitHint: string;
  successfulGenerations: number;
}

interface QuotaModalProps {
  isOpen: boolean;
  quota: QuotaState;
  geminiStatus: GeminiStatus;
  providersStatus: ProviderSummary[];
  countriesCount: number;
  voicesCount: number;
  darkMode: boolean;
  sessionToken: string | null;
  onToggleDarkMode: () => void;
  onClose: () => void;
  onQuotaUpdated: (next: QuotaState, token?: string | null) => void;
}

export function QuotaModal({
  isOpen,
  quota,
  geminiStatus,
  providersStatus,
  countriesCount,
  voicesCount,
  darkMode,
  sessionToken,
  onToggleDarkMode,
  onClose,
  onQuotaUpdated,
}: QuotaModalProps) {
  const [gmailInput, setGmailInput] = useState('');
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailFeedback, setGmailFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const [codeInput, setCodeInput] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  if (!isOpen) return null;

  async function handleGmailSubmit(e: FormEvent) {
    e.preventDefault();
    setGmailFeedback(null);
    setGmailLoading(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'Usful',
      };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      const res = await fetch('/api/auth/gmail', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: gmailInput }),
      });
      const data = (await res.json()) as {
        quota?: QuotaState;
        sessionToken?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.quota) {
        setGmailFeedback({
          type: 'err',
          text: data.error || 'تعذر التسجيل ببريد Gmail. تأكد من الصيغة وحاول مجدداً.',
        });
        return;
      }
      onQuotaUpdated(data.quota, data.sessionToken ?? sessionToken);
      setGmailFeedback({
        type: 'ok',
        text: data.message || 'تم تفعيل حساب Gmail بنجاح.',
      });
      setGmailInput('');
    } catch {
      setGmailFeedback({
        type: 'err',
        text: 'حدث خطأ في الاتصال بالخادم.',
      });
    } finally {
      setGmailLoading(false);
    }
  }

  async function handleCodeSubmit(e: FormEvent) {
    e.preventDefault();
    setCodeFeedback(null);
    setCodeLoading(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'Usful',
      };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      const res = await fetch('/api/codes/redeem', {
        method: 'POST',
        headers,
        body: JSON.stringify({ code: codeInput }),
      });
      const data = (await res.json()) as {
        quota?: QuotaState;
        sessionToken?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.quota) {
        setCodeFeedback({
          type: 'err',
          text: data.error || 'الكود غير صالح.',
        });
        return;
      }
      onQuotaUpdated(data.quota, data.sessionToken ?? sessionToken);
      setCodeFeedback({
        type: 'ok',
        text: data.message || 'تم شحن الفرص بنجاح.',
      });
      setCodeInput('');
    } catch {
      setCodeFeedback({
        type: 'err',
        text: 'حدث خطأ أثناء التحقق من الكود.',
      });
    } finally {
      setCodeLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quota-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-xl max-h-[92vh] overflow-y-auto"
      >
        {/* Studio Header & Identity */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <span className="font-mono tracking-wide">Sticke_say01</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400">استوديو التحويل الصوتي</span>
            </div>
            <h2
              id="quota-modal-title"
              className="text-lg font-extrabold text-slate-900 dark:text-slate-100"
            >
              Usful — الإعدادات وحالة الحساب
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              أصوات العرب والأجانب · {countriesCount} بلداً · {voicesCount} صوتاً
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>فاتح</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>داكن</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الإعدادات"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Account Credits & Multi-Provider Routing Status */}
        <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-1">
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                الفرص المتبقية في حسابك
              </span>
              <div className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {quota.isUnlimited ? (
                  <span className="text-emerald-600 dark:text-emerald-400">غير محدود (∞)</span>
                ) : (
                  <span>{quota.credits} فرص</span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-1">
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                حالة محرك Gemini للصوت
              </span>
              <div className="text-xs font-bold leading-relaxed">
                {geminiStatus.rateLimited ? (
                  <span className="text-amber-700 dark:text-amber-400">
                    الحد المجاني ممتلئ مؤقتاً{geminiStatus.waitHint}
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                    متاح للتوليد · تم توليد {geminiStatus.successfulGenerations} صوت في هذه الجلسة
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Provider Zero-Loss Chain Table */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                سلسلة الربط التلقائي للمحركات المجانية
              </span>
              <span className="text-slate-500 dark:text-slate-400">بلا فواتير إضافية</span>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
              {providersStatus.map((p, index) => (
                <div
                  key={p.id}
                  className="px-3 py-2 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      0{index + 1}. {p.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {p.freeTierNote}
                    </div>
                  </div>
                  <div className="shrink-0 text-left font-semibold tabular-nums">
                    {!p.configured ? (
                      <span className="text-slate-500 dark:text-slate-400">غير مربوط بعد</span>
                    ) : p.rateLimited ? (
                      <span className="text-amber-700 dark:text-amber-400">ممتلئ مؤقتاً</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        مفعّل ({p.successfulGenerations})
                      </span>
                    )}
                  </div>
                </div>
              ))}
              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                    0{providersStatus.length + 1}. الكاش الدائم + صوت المتصفح
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    إعادة فورية للأصوات المحفوظة + تشغيل مجاني غير محدود دائماً
                  </div>
                </div>
                <span className="shrink-0 font-semibold text-emerald-700 dark:text-emerald-400">
                  شغّال دائماً
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              لإضافة محرك احتياطي مجاني (مثل <span dir="ltr" className="font-mono">GROQ_API_KEY</span> بدون بطاقة، أو <span dir="ltr" className="font-mono">AZURE_SPEECH_KEY</span> لـ 500 ألف حرف)، أضفه في <span dir="ltr" className="font-mono">Settings &gt; Secrets</span> وسيتم ربطه تلقائياً. ولرؤية استهلاك Gemini افتح{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 dark:text-blue-400 font-semibold underline hover:no-underline"
              >
                Google AI Studio
              </a>
              .
            </p>
          </div>
        </div>

        {/* Step 1: Gmail Sign-In Status (+3 chances ONLY) */}
        <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                1. حالة التسجيل بحساب Gmail (+3 فرص فقط)
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {quota.email ? 'مسجّل' : 'غير مسجّل'}
            </span>
          </div>

          {quota.email ? (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                مسجّل بالحساب: <strong dir="ltr" className="font-mono">{quota.email}</strong> (تم احتساب 3 فرص إضافية)
              </span>
            </div>
          ) : (
            <form onSubmit={handleGmailSubmit} className="space-y-2.5">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                أنت غير مسجّل بجيميل حالياً. سجّل ببريدك Gmail لتحصل على{' '}
                <strong className="text-slate-900 dark:text-slate-100">3 فرص إضافية فقط</strong>.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={gmailInput}
                  onChange={(e) => setGmailInput(e.target.value)}
                  placeholder="name@gmail.com"
                  aria-label="البريد الإلكتروني Gmail"
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={gmailLoading}
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {gmailLoading ? 'جاري التحقق...' : 'تسجيل (+3 فرص)'}
                </button>
              </div>
              {gmailFeedback && (
                <p
                  className={`text-xs ${
                    gmailFeedback.type === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {gmailFeedback.text}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Step 2: Instagram Channel @Sticke_say01 + 15-chance Promo Codes */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2. فرص إضافية من قناة إنستغرام (15+ فرصة)
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Sticke_say01
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              إذا بغيتي فرص أكثر، اشترك في قناة إنستغرام{' '}
              <strong className="font-mono text-slate-900 dark:text-white">@Sticke_say01</strong>{' '}
              حيث يتم نشر كودات تفعيل تمنحك <strong>15 فرصة إضافية</strong> في كل كود.
            </p>
            <a
              href="https://www.instagram.com/sticke_say01?evlk=MWhtMHAwaDhtZWhuZQ=="
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <span>زيارة قناة إنستغرام @sticke_say01</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <form onSubmit={handleCodeSubmit} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                dir="ltr"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="أدخل كود التفعيل (مثال: STICKE-15A)"
                aria-label="كود التفعيل"
                className="flex-1 px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              />
              <button
                type="submit"
                disabled={codeLoading}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {codeLoading ? 'جاري التفعيل...' : 'تفعيل الكود'}
              </button>
            </div>

            {codeFeedback && (
              <p
                className={`text-xs flex items-center gap-1.5 ${
                  codeFeedback.type === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {quota.isUnlimited && codeFeedback.type === 'ok' && (
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{codeFeedback.text}</span>
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
