import {
  Download,
  Eraser,
  Infinity as InfinityIcon,
  KeyRound,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { RefObject } from 'react';
import { TONES, type CountryInfo, type ToneId, type VoicePreset } from '../data/voices';
import { CountryFlag } from './CountryFlag';
import type { QuotaState } from './QuotaModal';

export type EngineMode = 'auto' | 'free';

interface StudioPanelProps {
  text: string;
  country: CountryInfo;
  voice: VoicePreset;
  voiceGroupTitle: string;
  toneId: ToneId;
  speed: number;
  quota: QuotaState;
  isLoading: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  progress: number;
  audioUrl: string | null;
  errorMessage: string | null;
  noticeMessage: string | null;
  engineMode: EngineMode;
  quotaExhaustedError: boolean;
  canBrowserFallback: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  onTextChange: (value: string) => void;
  onLoadSample: () => void;
  onClearText: () => void;
  onSelectTone: (toneId: ToneId) => void;
  onSpeedChange: (speed: number) => void;
  onEngineModeChange: (mode: EngineMode) => void;
  onPlay: () => void;
  onPauseResume: () => void;
  onStop: () => void;
  onOpenQuotaModal: () => void;
  onBrowserFallback: () => void;
}

export function StudioPanel({
  text,
  country,
  voice,
  voiceGroupTitle,
  toneId,
  speed,
  quota,
  isLoading,
  isPlaying,
  isPaused,
  progress,
  audioUrl,
  errorMessage,
  noticeMessage,
  engineMode,
  quotaExhaustedError,
  canBrowserFallback,
  audioRef,
  onTextChange,
  onLoadSample,
  onClearText,
  onSelectTone,
  onSpeedChange,
  onEngineModeChange,
  onPlay,
  onPauseResume,
  onStop,
  onOpenQuotaModal,
  onBrowserFallback,
}: StudioPanelProps) {
  const isLatin = country.region === 'french' || country.region === 'english';

  return (
    <aside
      id="studio"
      aria-label="محرر النص والتشغيل"
      className="space-y-4 lg:sticky lg:top-6"
    >
      {/* Text Editor Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            النص المراد قراءته
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>جرّب مثال {country.name}</span>
            </button>
            <button
              type="button"
              onClick={onClearText}
              disabled={!text}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسح</span>
            </button>
          </div>
        </div>

        <textarea
          id="tts-text"
          value={text}
          maxLength={550}
          dir={isLatin ? 'ltr' : 'rtl'}
          lang={isLatin ? (country.region === 'french' ? 'fr' : 'en') : 'ary'}
          spellCheck={false}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder={
            isLatin
              ? country.sampleText
              : 'مثال: سلام، كيداير؟ اليوم بغيت نشارك معاكم واحد الفكرة زوينة...'
          }
          className="w-full min-h-[160px] resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-base leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        />

        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>نصيحة: الفاصلة والنقطة كيعطيو وقفات طبيعية.</span>
          <span className="tabular-nums font-mono">{text.length} / 550</span>
        </div>

        {/* Tone / Delivery + Speed Controls */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              طريقة الإلقاء والأسلوب
            </span>
            <div
              role="group"
              aria-label="طريقة الإلقاء"
              className="grid grid-cols-3 gap-1.5"
            >
              {TONES.map((t) => {
                const active = toneId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectTone(t.id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="speed-range" className="font-bold text-slate-700 dark:text-slate-300">
                السرعة
              </label>
              <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                {speed.toFixed(1)}×
              </span>
            </div>
            <input
              id="speed-range"
              type="range"
              min={0.6}
              max={1.5}
              step={0.1}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              وضع التشغيل
            </span>
            <div
              role="group"
              aria-label="وضع التشغيل"
              className="grid grid-cols-2 gap-1.5"
            >
              <button
                type="button"
                aria-pressed={engineMode === 'auto'}
                onClick={() => onEngineModeChange('auto')}
                className={`px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  engineMode === 'auto'
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                ذكاء اصطناعي + تلقائي
              </button>
              <button
                type="button"
                aria-pressed={engineMode === 'free'}
                onClick={() => onEngineModeChange('free')}
                className={`px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  engineMode === 'free'
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500'
                }`}
              >
                مجاني غير محدود
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              في وضع «تلقائي»، ينتقل الاستوديو تلقائياً بين Gemini والمحركات المجانية المربوطة (Azure F0 / Groq / ElevenLabs)، ثم صوت المتصفح اللامحدود دون توقف.
            </p>
          </div>
        </div>
      </div>

      {/* Selected Voice + Credits + Playback Deck */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        {/* Prominently displays "الصوت المختار" right above Play button */}
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              الصوت المختار
            </span>
            <button
              type="button"
              onClick={onOpenQuotaModal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
            >
              {quota.isUnlimited ? (
                <>
                  <InfinityIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-700 dark:text-emerald-400">فرص لا نهائية</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    الفرص المتبقية: {quota.credits} · زيادة الفرص
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <CountryFlag countryId={country.id} className="w-6 h-4" />
            <span className="text-base font-bold text-slate-900 dark:text-slate-100">
              {voice.name}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              · {country.name} · {voiceGroupTitle}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPlay}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            )}
            <span>
              {isLoading ? 'جاري التوليد...' : isPlaying && !isPaused ? 'عاود من الأول' : 'شغّل'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPauseResume}
            disabled={!isPlaying}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPaused ? (
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isPaused ? 'استأنف' : 'إيقاف مؤقت'}</span>
          </button>

          <button
            type="button"
            onClick={onStop}
            disabled={!isPlaying && !isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:border-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>إيقاف</span>
          </button>

          {audioUrl && (
            <a
              href={audioUrl}
              download={`usful-${voice.id}.wav`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:border-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>تحميل WAV</span>
            </a>
          )}
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-label="تقدم الصوت"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
        >
          <div
            className="h-full bg-blue-700 dark:bg-blue-500 transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Non-blocking Info Notice (when running via Unlimited Free Fallback) */}
        {noticeMessage && !errorMessage && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed"
          >
            {noticeMessage}
          </div>
        )}

        {/* Error Display + Quota CTA or Optional Device Fallback */}
        {errorMessage && (
          <div
            role="status"
            className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300 space-y-2"
          >
            <p>{errorMessage}</p>
            {quotaExhaustedError ? (
              <button
                type="button"
                onClick={onOpenQuotaModal}
                className="inline-flex items-center gap-1.5 text-xs font-bold underline hover:no-underline cursor-pointer text-blue-700 dark:text-blue-400"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>سجّل بجيميل (+3 فرص) أو فعّل كود إنستغرام (+15 فرصة)</span>
              </button>
            ) : (
              canBrowserFallback && (
                <button
                  type="button"
                  onClick={onBrowserFallback}
                  className="inline-flex items-center gap-1.5 text-xs font-bold underline hover:no-underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تجربة صوت المتصفح الاحتياطي</span>
                </button>
              )
            )}
          </div>
        )}

        {/* Native Audio Player */}
        <audio
          ref={audioRef}
          controls
          className={`w-full h-10 ${audioUrl ? 'block' : 'hidden'}`}
        />
      </div>
    </aside>
  );
}
