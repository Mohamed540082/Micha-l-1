import { Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  QuotaModal,
  type GeminiStatus,
  type ProviderSummary,
  type QuotaState,
} from './components/QuotaModal';
import { StudioPanel, type EngineMode } from './components/StudioPanel';
import { VoiceLibrary, type LibraryStep } from './components/VoiceLibrary';
import {
  COUNTRIES,
  REGIONS,
  findVoice,
  getAllVoicesForCountry,
  getCountryById,
  type RegionId,
  type ToneId,
} from './data/voices';

const DEFAULT_QUOTA: QuotaState = {
  credits: 3,
  isUnlimited: false,
  email: null,
  gmailBonusClaimed: false,
  redeemedCount: 0,
};

const DEFAULT_GEMINI_STATUS: GeminiStatus = {
  rateLimited: false,
  resetAt: null,
  waitHint: '',
  successfulGenerations: 0,
};

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('sd_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [selectedRegion, setSelectedRegion] = useState<RegionId>('maghreb');
  const [selectedCountryId, setSelectedCountryId] = useState<string>('ma');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('m-arafat');
  const [toneId, setToneId] = useState<ToneId>('normal');
  const [speed, setSpeed] = useState<number>(1.0);
  const [text, setText] = useState<string>('');

  const [quota, setQuota] = useState<QuotaState>(DEFAULT_QUOTA);
  const [geminiStatus, setGeminiStatus] = useState<GeminiStatus>(DEFAULT_GEMINI_STATUS);
  const [providersStatus, setProvidersStatus] = useState<ProviderSummary[]>([]);
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem('usful_sid_token');
    } catch {
      return null;
    }
  });
  const [quotaModalOpen, setQuotaModalOpen] = useState<boolean>(false);
  const [quotaExhaustedError, setQuotaExhaustedError] = useState<boolean>(false);
  const [externalNav, setExternalNav] = useState<{
    step: LibraryStep;
    countryId?: string;
    nonce: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playbackMode, setPlaybackMode] = useState<'idle' | 'server' | 'browser'>('idle');
  const [activePlayingVoiceId, setActivePlayingVoiceId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [engineMode, setEngineMode] = useState<EngineMode>(() => {
    if (typeof window === 'undefined') return 'auto';
    const saved = window.localStorage.getItem('usful_engine_mode');
    return saved === 'free' ? 'free' : 'auto';
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const connectedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const generatedSpeedRef = useRef<number>(1.0);
  const speechTokenRef = useRef<number>(0);
  const speechProgressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('sd_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('sd_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    let cancelled = false;
    const savedToken =
      typeof window !== 'undefined'
        ? (() => {
            try {
              return window.localStorage.getItem('usful_sid_token');
            } catch {
              return null;
            }
          })()
        : null;

    const headers: Record<string, string> = {};
    if (savedToken) {
      headers.Authorization = `Bearer ${savedToken}`;
    }

    fetch('/api/quota', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            quota?: QuotaState;
            sessionToken?: string;
            geminiStatus?: GeminiStatus;
            providersStatus?: ProviderSummary[];
          } | null,
        ) => {
          if (!cancelled && data?.quota) {
            setQuota(data.quota);
          }
          if (!cancelled && data?.geminiStatus) {
            setGeminiStatus(data.geminiStatus);
          }
          if (!cancelled && Array.isArray(data?.providersStatus)) {
            setProvidersStatus(data.providersStatus);
          }
          if (!cancelled && data?.sessionToken) {
            setSessionToken(data.sessionToken);
            try {
              window.localStorage.setItem('usful_sid_token', data.sessionToken);
            } catch {
              // ignore storage write failures
            }
          }
        },
      )
      .catch(() => {
        // silent fallback to default display until user interacts
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentCountry = useMemo(
    () => getCountryById(selectedCountryId),
    [selectedCountryId],
  );

  const currentVoice = useMemo(
    () => findVoice(selectedCountryId, selectedVoiceId),
    [selectedCountryId, selectedVoiceId],
  );

  const currentGroupTitle = useMemo(() => {
    const found = currentCountry.groups.find((g) =>
      g.voices.some((v) => v.id === currentVoice.id),
    );
    return found?.title ?? '';
  }, [currentCountry, currentVoice]);

  const totalVoicesCount = useMemo(
    () => COUNTRIES.reduce((acc, c) => acc + getAllVoicesForCountry(c).length, 0),
    [],
  );

  const stopAll = useCallback(() => {
    speechTokenRef.current += 1;
    if (speechProgressTimerRef.current !== null) {
      window.clearInterval(speechProgressTimerRef.current);
      speechProgressTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore media reset errors
      }
    }
    setIsLoading(false);
    setIsPlaying(false);
    setIsPaused(false);
    setPlaybackMode('idle');
    setActivePlayingVoiceId(null);
    setProgress(0);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setPlaybackMode('idle');
      setActivePlayingVoiceId(null);
      setProgress(100);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      if (speechProgressTimerRef.current !== null) {
        window.clearInterval(speechProgressTimerRef.current);
      }
      if (abortRef.current) abortRef.current.abort();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const ensureAudioPipeline = useCallback(async (audio: HTMLAudioElement) => {
    if (typeof window === 'undefined') return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;

      if (connectedAudioElRef.current !== audio) {
        const source = ctx.createMediaElementSource(audio);
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 72;

        const deHarsh = ctx.createBiquadFilter();
        deHarsh.type = 'peaking';
        deHarsh.frequency.value = 4100;
        deHarsh.Q.value = 1.2;
        deHarsh.gain.value = -2.5;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 8600;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 12;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.14;

        const gain = ctx.createGain();
        gain.gain.value = 0.96;

        source.connect(highpass);
        highpass.connect(deHarsh);
        deHarsh.connect(lowpass);
        lowpass.connect(compressor);
        compressor.connect(gain);
        gain.connect(ctx.destination);

        connectedAudioElRef.current = audio;
      }

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // fallback to native HTMLAudioElement playback if Web Audio is unavailable
    }
  }, []);

  const handleSpeedChange = useCallback(
    (nextSpeed: number) => {
      setSpeed(nextSpeed);
      const audio = audioRef.current;
      if (audio && playbackMode === 'server') {
        const ratio = nextSpeed / (generatedSpeedRef.current || 1);
        audio.preservesPitch = true;
        audio.playbackRate = Math.min(2.0, Math.max(0.5, ratio));
      }
    },
    [playbackMode],
  );

  const speakWithBrowserEngine = useCallback(
    (targetText: string, countryId: string, voiceId: string, reasonNotice?: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsLoading(false);
        setActivePlayingVoiceId(null);
        setErrorMessage('المتصفح الحالي لا يدعم تشغيل الصوت المجاني الاحتياطي.');
        return;
      }

      const targetCountry = getCountryById(countryId);
      const targetVoice = findVoice(countryId, voiceId);
      const cleanText = (targetText.trim() || targetCountry.sampleText).trim();
      if (!cleanText) return;

      stopAll();
      setErrorMessage(null);
      setQuotaExhaustedError(false);
      setNoticeMessage(reasonNotice ?? null);

      const token = ++speechTokenRef.current;
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();
      const targetLang = targetVoice.webLang.toLowerCase();
      const targetPrefix = targetLang.split('-')[0];

      const langMatches = voices.filter((v) => {
        const l = v.lang.toLowerCase();
        return l === targetLang || l.startsWith(targetPrefix);
      });

      const maleNames = [
        'naayf', 'shakir', 'hamed', 'hamdan', 'maged', 'majed', 'tarik', 'tarek',
        'jamal', 'basel', 'bassel', 'ismael', 'omar', 'rami', 'laith', 'taim',
        'ameer', 'fahed', 'moaz', 'henri', 'thomas', 'daniel', 'alain', 'paul',
        'antoine', 'nicolas', 'remi', 'andrew', 'ryan', 'guy', 'christopher',
        'william', 'george', 'oliver', 'david', 'mark', 'james', 'alex',
      ];
      const femaleNames = [
        'hoda', 'salma', 'zariyah', 'fatima', 'mouna', 'amany', 'laila', 'layla',
        'mariam', 'maryam', 'amina', 'noura', 'rana', 'sana', 'reem', 'zira',
        'hazel', 'samantha', 'victoria', 'karen', 'amelie', 'denise', 'audrey',
        'celine', 'charlotte', 'marie', 'julie', 'eloise', 'aria', 'jenny',
        'sonia', 'libby', 'clara', 'natasha', 'google العربية', 'google arabic',
        'google français', 'google us english', 'google uk english female',
      ];
      const naturalHints = ['natural', 'online', 'neural', 'google', 'enhanced', 'premium', 'siri', 'microsoft'];
      const roboticHints = ['espeak', 'festival', 'pico', 'mbrola'];

      const isKnownMale = (v: SpeechSynthesisVoice): boolean => {
        const lower = v.name.toLowerCase();
        return /\b(male|homme|man)\b/.test(lower) || maleNames.some((h) => lower.includes(h));
      };

      const isKnownFemale = (v: SpeechSynthesisVoice): boolean => {
        const lower = v.name.toLowerCase();
        if (/\b(male)\b/.test(lower) && !/\bfemale\b/.test(lower)) return false;
        return /\b(female|femme|woman)\b/.test(lower) || femaleNames.some((h) => lower.includes(h));
      };

      const scoreVoice = (v: SpeechSynthesisVoice): number => {
        const lowerName = v.name.toLowerCase();
        const lowerLang = v.lang.toLowerCase();
        let score = 0;
        if (lowerLang === targetLang) score += 8;
        if (naturalHints.some((h) => lowerName.includes(h))) score += 10;
        if (!v.localService) score += 4;
        if (roboticHints.some((h) => lowerName.includes(h))) score -= 25;

        const vMale = isKnownMale(v);
        const vFemale = isKnownFemale(v);

        if (targetVoice.gender === 'male') {
          if (vMale && !vFemale) score += 45;
          else if (vFemale) score -= 70;
        } else {
          if (vFemale && !vMale) score += 45;
          else if (vMale) score -= 70;
        }
        return score;
      };

      const ranked = [...langMatches].sort((a, b) => scoreVoice(b) - scoreVoice(a));
      const matched = ranked[0];
      if (matched) utterance.voice = matched;

      const matchedIsWrongFemaleForMale =
        targetVoice.gender === 'male' && matched !== undefined && isKnownFemale(matched);

      let hash = 0;
      for (let i = 0; i < targetVoice.id.length; i++) {
        hash = (hash * 31 + targetVoice.id.charCodeAt(i)) % 100;
      }
      const subtleOffset = ((hash % 3) - 1) * 0.02;
      const basePitch =
        targetVoice.gender === 'child'
          ? 1.16
          : targetVoice.gender === 'female'
            ? 1.05
            : matchedIsWrongFemaleForMale
              ? 0.72
              : 0.96;
      const toneRate =
        toneId === 'lively' || toneId === 'ad'
          ? 1.04
          : toneId === 'warm' || toneId === 'story'
            ? 0.96
            : 1.0;

      utterance.lang = matched?.lang || targetVoice.webLang;
      utterance.rate = Math.min(1.32, Math.max(0.78, Number((speed * toneRate).toFixed(2))));
      utterance.pitch = Math.min(
        1.18,
        Math.max(matchedIsWrongFemaleForMale ? 0.68 : 0.9, Number((basePitch + subtleOffset).toFixed(2))),
      );

      if (matchedIsWrongFemaleForMale) {
        const missingMaleHint =
          'ملاحظة: متصفحك الحالي يوفّر صوتاً أنثوياً فقط لهذه اللغة في الوضع الاحتياطي — تم خفض النبرة لمحاكاة صوت الرجل. للحصول على صوت رجل طبيعي بدون طابع آلي استخدم متصفح Microsoft Edge أو مفتاح Gemini.';
        setNoticeMessage(reasonNotice ? `${reasonNotice} (${missingMaleHint})` : missingMaleHint);
      }

      setPlaybackMode('browser');
      setIsPlaying(true);
      setIsPaused(false);
      setActivePlayingVoiceId(targetVoice.id);
      setProgress(12);

      const estimatedMs = Math.max(1800, (cleanText.length / 13) * (1000 / utterance.rate));
      const startedAt = Date.now();
      speechProgressTimerRef.current = window.setInterval(() => {
        if (token !== speechTokenRef.current) return;
        const pct = Math.min(92, 12 + Math.round(((Date.now() - startedAt) / estimatedMs) * 80));
        setProgress(pct);
      }, 180);

      utterance.onend = () => {
        if (token !== speechTokenRef.current) return;
        if (speechProgressTimerRef.current !== null) {
          window.clearInterval(speechProgressTimerRef.current);
          speechProgressTimerRef.current = null;
        }
        setIsPlaying(false);
        setIsPaused(false);
        setPlaybackMode('idle');
        setActivePlayingVoiceId(null);
        setProgress(100);
      };

      utterance.onerror = () => {
        if (token !== speechTokenRef.current) return;
        if (speechProgressTimerRef.current !== null) {
          window.clearInterval(speechProgressTimerRef.current);
          speechProgressTimerRef.current = null;
        }
        setIsPlaying(false);
        setPlaybackMode('idle');
        setActivePlayingVoiceId(null);
        setErrorMessage('تعذر تشغيل الصوت على هذا المتصفح. جرّب فتح الموقع على Chrome أو متصفح يدعم القراءة الصوتية.');
      };

      window.setTimeout(() => {
        if (token !== speechTokenRef.current) return;
        window.speechSynthesis.speak(utterance);
      }, 40);
    },
    [speed, stopAll, toneId],
  );

  const synthesizeAndPlay = useCallback(
    async (targetText: string, countryId: string, voiceId: string) => {
      const cleanText = targetText.trim();
      if (!cleanText) {
        setQuotaExhaustedError(false);
        setNoticeMessage(null);
        setErrorMessage('اكتب النص اللي بغيتي تسمع أولاً، أو اضغط على «جرّب مثال».');
        return;
      }

      if (engineMode === 'free') {
        speakWithBrowserEngine(cleanText, countryId, voiceId);
        return;
      }

      stopAll();
      setErrorMessage(null);
      setNoticeMessage(null);
      setQuotaExhaustedError(false);
      setIsLoading(true);
      setActivePlayingVoiceId(voiceId);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Usful',
        };
        if (sessionToken) {
          headers.Authorization = `Bearer ${sessionToken}`;
        }
        const response = await fetch('/api/tts', {
          method: 'POST',
          signal: ctrl.signal,
          headers,
          body: JSON.stringify({
            text: cleanText,
            countryId,
            voiceId,
            toneId,
            speed,
          }),
        });

        if (!response.ok) {
          if (response.status === 429) {
            try {
              const payload = (await response.json()) as {
                geminiStatus?: GeminiStatus;
                providersStatus?: ProviderSummary[];
              };
              if (payload.geminiStatus) {
                setGeminiStatus(payload.geminiStatus);
              }
              if (Array.isArray(payload.providersStatus)) {
                setProvidersStatus(payload.providersStatus);
              }
            } catch {
              // ignore JSON parse failure
            }
            speakWithBrowserEngine(
              cleanText,
              countryId,
              voiceId,
              'تم بلوغ الحد المجاني للمحركات السحابية حالياً — تم تشغيل الصوت تلقائياً بالوضع المجاني غير المحدود بدون انقطاع.',
            );
            return;
          }

          let errMsg = `تعذر توليد الصوت (رمز ${response.status}).`;
          let isQuotaError = false;
          try {
            const payload = (await response.json()) as {
              error?: string;
              code?: string;
              quota?: QuotaState;
              geminiStatus?: GeminiStatus;
              providersStatus?: ProviderSummary[];
            };
            if (payload.error) errMsg = payload.error;
            if (payload.quota) setQuota(payload.quota);
            if (payload.geminiStatus) setGeminiStatus(payload.geminiStatus);
            if (Array.isArray(payload.providersStatus)) setProvidersStatus(payload.providersStatus);
            if (payload.code === 'QUOTA_EXCEEDED' || response.status === 403) {
              isQuotaError = true;
            }
          } catch {
            // keep generic error message
          }
          setIsLoading(false);
          setActivePlayingVoiceId(null);
          setQuotaExhaustedError(isQuotaError);
          setErrorMessage(errMsg);
          if (isQuotaError) {
            setQuotaModalOpen(true);
          }
          return;
        }

        const creditsHeader = response.headers.get('X-Usful-Credits');
        const unlimitedHeader = response.headers.get('X-Usful-Unlimited');
        const usedProvider = response.headers.get('X-Usful-Provider');
        if (creditsHeader !== null || unlimitedHeader !== null) {
          setQuota((prev) => ({
            ...prev,
            credits: creditsHeader !== null ? Number(creditsHeader) : prev.credits,
            isUnlimited: unlimitedHeader === '1' ? true : prev.isUnlimited,
          }));
        }
        if (usedProvider === 'gemini') {
          setGeminiStatus((prev) => ({
            rateLimited: false,
            resetAt: null,
            waitHint: '',
            successfulGenerations: prev.successfulGenerations + 1,
          }));
        } else if (usedProvider === 'azure') {
          setNoticeMessage('تم التوليد تلقائياً عبر المحرك الاحتياطي Microsoft Azure F0 دون انقطاع.');
        } else if (usedProvider === 'groq') {
          setNoticeMessage('تم التوليد تلقائياً عبر المحرك الاحتياطي Groq Orpheus دون انقطاع.');
        } else if (usedProvider === 'elevenlabs') {
          setNoticeMessage('تم التوليد تلقائياً عبر المحرك الاحتياطي ElevenLabs دون انقطاع.');
        }
        if (
          usedProvider === 'gemini' ||
          usedProvider === 'azure' ||
          usedProvider === 'groq' ||
          usedProvider === 'elevenlabs'
        ) {
          setProvidersStatus((prev) =>
            prev.map((item) =>
              item.id === usedProvider
                ? {
                    ...item,
                    rateLimited: false,
                    waitHint: '',
                    successfulGenerations: item.successfulGenerations + 1,
                  }
                : item,
            ),
          );
        }

        const blob = await response.blob();
        if (ctrl.signal.aborted) return;

        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(blob);
        audioUrlRef.current = nextUrl;
        setAudioUrl(nextUrl);

        generatedSpeedRef.current = speed;
        const audio = audioRef.current;
        if (audio) {
          audio.src = nextUrl;
          audio.playbackRate = 1.0;
          setIsLoading(false);
          setPlaybackMode('server');
          setIsPlaying(true);
          setIsPaused(false);
          setProgress(0);
          try {
            await ensureAudioPipeline(audio);
            await audio.play();
          } catch (playErr: unknown) {
            if (playErr instanceof DOMException && playErr.name === 'AbortError') {
              return;
            }
            setIsPlaying(false);
            setActivePlayingVoiceId(null);
            setErrorMessage('تم توليد الصوت بنجاح. اضغط على زر التشغيل في المشغّل بالأسفل للاستماع.');
          }
        } else {
          setIsLoading(false);
          setActivePlayingVoiceId(null);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setIsLoading(false);
        setIsPlaying(false);
        setActivePlayingVoiceId(null);
        setQuotaExhaustedError(false);
        setErrorMessage('تعذر الاتصال بمحرك الصوت. تأكد من الاتصال وأعد المحاولة.');
      }
    },
    [engineMode, ensureAudioPipeline, sessionToken, speakWithBrowserEngine, speed, stopAll, toneId],
  );

  const handleSelectRegion = useCallback((regionId: RegionId) => {
    setSelectedRegion(regionId);
    const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
    const firstCountryId = region.countryIds[0];
    if (firstCountryId) {
      setSelectedCountryId(firstCountryId);
      const firstCountry = getCountryById(firstCountryId);
      const firstVoice = getAllVoicesForCountry(firstCountry)[0];
      if (firstVoice) setSelectedVoiceId(firstVoice.id);
    }
    setErrorMessage(null);
    setQuotaExhaustedError(false);
  }, []);

  const handleSelectCountry = useCallback((countryId: string) => {
    setSelectedCountryId(countryId);
    const country = getCountryById(countryId);
    setSelectedRegion(country.region);
    const firstVoice = getAllVoicesForCountry(country)[0];
    if (firstVoice) setSelectedVoiceId(firstVoice.id);
    setErrorMessage(null);
    setQuotaExhaustedError(false);
  }, []);

  const handleSelectVoice = useCallback((countryId: string, voiceId: string) => {
    setSelectedCountryId(countryId);
    setSelectedVoiceId(voiceId);
    setErrorMessage(null);
    setQuotaExhaustedError(false);
  }, []);

  const handlePreviewVoice = useCallback(
    (countryId: string, voiceId: string) => {
      setSelectedCountryId(countryId);
      setSelectedVoiceId(voiceId);
      const country = getCountryById(countryId);
      const textToSpeak = text.trim() || country.sampleText;
      void synthesizeAndPlay(textToSpeak, countryId, voiceId);
    },
    [synthesizeAndPlay, text],
  );

  const handlePlay = useCallback(() => {
    void synthesizeAndPlay(text, selectedCountryId, selectedVoiceId);
  }, [selectedCountryId, selectedVoiceId, synthesizeAndPlay, text]);

  const handlePauseResume = useCallback(() => {
    if (playbackMode === 'server' && audioRef.current) {
      if (isPaused) {
        void ensureAudioPipeline(audioRef.current).then(() => audioRef.current?.play());
        setIsPaused(false);
      } else {
        audioRef.current.pause();
        setIsPaused(true);
      }
    } else if (playbackMode === 'browser' && 'speechSynthesis' in window) {
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
    }
  }, [ensureAudioPipeline, isPaused, playbackMode]);

  const handleBrowserFallback = useCallback(() => {
    speakWithBrowserEngine(text, selectedCountryId, selectedVoiceId);
  }, [selectedCountryId, selectedVoiceId, speakWithBrowserEngine, text]);

  const handleLoadSample = useCallback(() => {
    stopAll();
    setText(currentCountry.sampleText);
    setErrorMessage(null);
    setQuotaExhaustedError(false);
  }, [currentCountry.sampleText, stopAll]);

  const handleClearText = useCallback(() => {
    stopAll();
    setText('');
    setErrorMessage(null);
    setQuotaExhaustedError(false);
  }, [stopAll]);

  const jumpToMorocco = useCallback(() => {
    handleSelectRegion('maghreb');
    handleSelectCountry('ma');
    setExternalNav({ step: 'groups', countryId: 'ma', nonce: Date.now() });
    document.getElementById('voices')?.scrollIntoView({ behavior: 'smooth' });
  }, [handleSelectCountry, handleSelectRegion]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Usful
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              محرر النص
            </button>
            <button
              type="button"
              onClick={() => {
                setExternalNav({ step: 'countries', nonce: Date.now() });
                document.getElementById('voices')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              أصوات العرب والأجانب
            </button>
            <button
              type="button"
              onClick={jumpToMorocco}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              أصوات المغرب
            </button>
            <button
              type="button"
              onClick={() => setQuotaModalOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {quota.isUnlimited ? 'الفرص: ∞' : `الفرص (${quota.credits})`}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
            </button>
          </nav>

          {/* Zone 3: Settings Button + Social Channel Links */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              aria-expanded={quotaModalOpen}
              onClick={() => setQuotaModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quotaModalOpen
                  ? 'border-blue-600 bg-blue-700 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:border-blue-500'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>الإعدادات</span>
            </button>

            <a
              href="https://www.instagram.com/sticke_say01?evlk=MWhtMHAwaDhtZWhuZQ=="
              target="_blank"
              rel="noopener noreferrer"
              aria-label="قناة إنستغرام sticke_say01"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-pink-500 transition-colors whitespace-nowrap shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 shrink-0 text-pink-600 dark:text-pink-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span dir="ltr" className="font-mono hidden sm:inline">sticke_say01</span>
            </a>

            <a
              href="https://youtube.com/@sticke_say001?si=6v7_MBqqTLH5yZkK"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="قناة يوتيوب Sticke_say01"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-red-500 transition-colors whitespace-nowrap shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 shrink-0 text-red-600 dark:text-red-500"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
              <span dir="ltr" className="font-mono hidden sm:inline">Sticke_say01</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* 2-Column Studio Grid: Right = Text & Playback (Sticky), Left = Organized Regions & Voices */}
        <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] items-start gap-6">
          <StudioPanel
            text={text}
            country={currentCountry}
            voice={currentVoice}
            voiceGroupTitle={currentGroupTitle}
            toneId={toneId}
            speed={speed}
            quota={quota}
            isLoading={isLoading}
            isPlaying={isPlaying}
            isPaused={isPaused}
            progress={progress}
            audioUrl={audioUrl}
            errorMessage={errorMessage}
            noticeMessage={noticeMessage}
            engineMode={engineMode}
            quotaExhaustedError={quotaExhaustedError}
            canBrowserFallback={typeof window !== 'undefined' && 'speechSynthesis' in window}
            audioRef={audioRef}
            onTextChange={(val) => {
              setText(val);
              if (errorMessage || noticeMessage) {
                setErrorMessage(null);
                setNoticeMessage(null);
                setQuotaExhaustedError(false);
              }
            }}
            onLoadSample={handleLoadSample}
            onClearText={handleClearText}
            onSelectTone={setToneId}
            onSpeedChange={handleSpeedChange}
            onEngineModeChange={(nextMode) => {
              setEngineMode(nextMode);
              setErrorMessage(null);
              setNoticeMessage(null);
              setQuotaExhaustedError(false);
              try {
                window.localStorage.setItem('usful_engine_mode', nextMode);
              } catch {
                // ignore storage write failures
              }
            }}
            onPlay={handlePlay}
            onPauseResume={handlePauseResume}
            onStop={stopAll}
            onOpenQuotaModal={() => setQuotaModalOpen(true)}
            onBrowserFallback={handleBrowserFallback}
          />

          <VoiceLibrary
            selectedRegion={selectedRegion}
            selectedCountryId={selectedCountryId}
            selectedVoiceId={selectedVoiceId}
            activePlayingVoiceId={activePlayingVoiceId}
            isLoading={isLoading}
            isPlaying={isPlaying}
            externalNav={externalNav}
            onSelectRegion={handleSelectRegion}
            onSelectCountry={handleSelectCountry}
            onSelectVoice={handleSelectVoice}
            onPreviewVoice={handlePreviewVoice}
            onStopPreview={stopAll}
          />
        </div>
      </main>

      <QuotaModal
        isOpen={quotaModalOpen}
        quota={quota}
        geminiStatus={geminiStatus}
        providersStatus={providersStatus}
        countriesCount={COUNTRIES.length}
        voicesCount={totalVoicesCount}
        darkMode={darkMode}
        sessionToken={sessionToken}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onClose={() => setQuotaModalOpen(false)}
        onQuotaUpdated={(next, token) => {
          setQuota(next);
          if (token) {
            setSessionToken(token);
            try {
              window.localStorage.setItem('usful_sid_token', token);
            } catch {
              // ignore storage write failures
            }
          }
          if (next.isUnlimited || next.credits > 0) {
            setErrorMessage(null);
            setQuotaExhaustedError(false);
          }
        }}
      />
    </div>
  );
}
