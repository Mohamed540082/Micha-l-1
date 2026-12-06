import { GoogleGenAI } from '@google/genai';
import type { CountryInfo, TonePreset, VoicePreset } from '../src/data/voices.ts';
import { analyzeAndRefineWav, wrapPcm16ToWav } from './audioRefiner.ts';

export type ProviderId = 'gemini' | 'azure' | 'groq' | 'elevenlabs';

export interface ProviderSummary {
  id: ProviderId;
  label: string;
  freeTierNote: string;
  configured: boolean;
  rateLimited: boolean;
  waitHint: string;
  successfulGenerations: number;
}

export interface PipelineSuccess {
  ok: true;
  provider: ProviderId;
  mimeType: string;
  buffer: Buffer;
}

export interface PipelineFailure {
  ok: false;
  rateLimited: boolean;
  authError: boolean;
  waitHint: string;
  errorMessage: string;
}

export type PipelineResult = PipelineSuccess | PipelineFailure;

interface ProviderRuntimeState {
  cooldownUntil: number;
  resetAt: number;
  waitHint: string;
  successfulGenerations: number;
}

const providerStates: Record<ProviderId, ProviderRuntimeState> = {
  gemini: { cooldownUntil: 0, resetAt: 0, waitHint: '', successfulGenerations: 0 },
  azure: { cooldownUntil: 0, resetAt: 0, waitHint: '', successfulGenerations: 0 },
  groq: { cooldownUntil: 0, resetAt: 0, waitHint: '', successfulGenerations: 0 },
  elevenlabs: { cooldownUntil: 0, resetAt: 0, waitHint: '', successfulGenerations: 0 },
};

function getEnvValue(name: string): string {
  const val = process.env[name]?.trim() || '';
  if (!val || val.startsWith('MY_')) return '';
  return val;
}

function isGeminiConfigured(): boolean {
  return Boolean(getEnvValue('GEMINI_API_KEY'));
}

function isAzureConfigured(): boolean {
  return Boolean(getEnvValue('AZURE_SPEECH_KEY') && getEnvValue('AZURE_SPEECH_REGION'));
}

function isGroqConfigured(): boolean {
  return Boolean(getEnvValue('GROQ_API_KEY'));
}

function isElevenLabsConfigured(): boolean {
  return Boolean(getEnvValue('ELEVENLABS_API_KEY'));
}

let cachedGeminiKey = '';
let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = getEnvValue('GEMINI_API_KEY');
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGeminiClient;
}

function markProviderSuccess(id: ProviderId): void {
  const st = providerStates[id];
  st.cooldownUntil = 0;
  st.resetAt = 0;
  st.waitHint = '';
  st.successfulGenerations += 1;
}

function markProviderRateLimited(id: ProviderId, retrySecs: number | null, customHint?: string): string {
  const st = providerStates[id];
  let waitHint = customHint || '';
  if (!waitHint && retrySecs) {
    if (retrySecs >= 3600) {
      waitHint = ` (يتجدد بعد حوالي ${Math.ceil(retrySecs / 3600)} ساعة)`;
    } else if (retrySecs >= 60) {
      waitHint = ` (أعد المحاولة بعد حوالي ${Math.ceil(retrySecs / 60)} دقيقة)`;
    } else {
      waitHint = ` (أعد المحاولة بعد حوالي ${retrySecs} ثانية)`;
    }
  }
  const cooldownMs = retrySecs
    ? retrySecs >= 3600
      ? 60_000
      : retrySecs >= 60
        ? 30_000
        : Math.min(retrySecs, 15) * 1000
    : 45_000;
  st.cooldownUntil = Date.now() + cooldownMs;
  st.resetAt = Date.now() + (retrySecs ? retrySecs * 1000 : 60_000);
  st.waitHint = waitHint;
  return waitHint;
}

export function getGeminiStatus() {
  const st = providerStates.gemini;
  const activeLimit = Date.now() < st.resetAt;
  return {
    rateLimited: activeLimit,
    resetAt: activeLimit ? st.resetAt : null,
    waitHint: activeLimit ? st.waitHint : '',
    successfulGenerations: st.successfulGenerations,
  };
}

export function getProvidersStatus(): ProviderSummary[] {
  const now = Date.now();
  return [
    {
      id: 'gemini',
      label: 'Gemini AI',
      freeTierNote: 'الحصة اليومية المجانية من Google AI Studio',
      configured: isGeminiConfigured(),
      rateLimited: now < providerStates.gemini.resetAt,
      waitHint: now < providerStates.gemini.resetAt ? providerStates.gemini.waitHint : '',
      successfulGenerations: providerStates.gemini.successfulGenerations,
    },
    {
      id: 'azure',
      label: 'Microsoft Azure F0',
      freeTierNote: '500,000 حرف/شهر مجاناً (يتوقف عند الحد بدون فواتير)',
      configured: isAzureConfigured(),
      rateLimited: now < providerStates.azure.resetAt,
      waitHint: now < providerStates.azure.resetAt ? providerStates.azure.waitHint : '',
      successfulGenerations: providerStates.azure.successfulGenerations,
    },
    {
      id: 'groq',
      label: 'Groq Orpheus',
      freeTierNote: 'مجاني بدون بطاقة بنكية (عربي وإنجليزي سريع)',
      configured: isGroqConfigured(),
      rateLimited: now < providerStates.groq.resetAt,
      waitHint: now < providerStates.groq.resetAt ? providerStates.groq.waitHint : '',
      successfulGenerations: providerStates.groq.successfulGenerations,
    },
    {
      id: 'elevenlabs',
      label: 'ElevenLabs',
      freeTierNote: '10,000 حرف/شهر مجاناً بدون بطاقة بنكية',
      configured: isElevenLabsConfigured(),
      rateLimited: now < providerStates.elevenlabs.resetAt,
      waitHint: now < providerStates.elevenlabs.resetAt ? providerStates.elevenlabs.waitHint : '',
      successfulGenerations: providerStates.elevenlabs.successfulGenerations,
    },
  ];
}

function describeSpeed(speed: number): string {
  if (speed <= 0.75) return 'very slow, deliberate pacing';
  if (speed < 0.95) return 'slightly slow, unhurried pacing';
  if (speed >= 1.3) return 'fast, brisk, energetic pacing';
  if (speed > 1.05) return 'slightly lively, upbeat pacing';
  return 'natural conversational pacing';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveAzureVoiceSpec(voice: VoicePreset, speed: number, toneId: string): {
  azureVoiceName: string;
  xmlLang: string;
  rateAttr: string;
  pitchAttr: string;
} {
  let azureVoiceName = voice.id;
  let pitchPct = 0;
  let rateFactor = speed;

  if (!voice.id.includes('Neural')) {
    if (voice.id === 'm-boy') {
      azureVoiceName = 'ar-MA-JamalNeural';
      pitchPct = 18;
      rateFactor *= 1.04;
    } else if (voice.id === 'm-girl') {
      azureVoiceName = 'ar-MA-MounaNeural';
      pitchPct = 16;
      rateFactor *= 1.03;
    } else if (voice.gender === 'female') {
      azureVoiceName = 'ar-MA-MounaNeural';
      if (voice.id === 'm-grand') {
        pitchPct = -8;
        rateFactor *= 0.9;
      } else if (voice.id === 'm-lively' || voice.id === 'm-ad') {
        pitchPct = 4;
        rateFactor *= 1.06;
      }
    } else {
      azureVoiceName = 'ar-MA-JamalNeural';
      if (voice.id === 'm-deep' || voice.id === 'm-elder') {
        pitchPct = -10;
        rateFactor *= voice.id === 'm-elder' ? 0.9 : 0.96;
      } else if (voice.id === 'm-young') {
        pitchPct = 5;
        rateFactor *= 1.06;
      } else if (voice.id === 'm-story') {
        pitchPct = -3;
        rateFactor *= 0.94;
      }
    }
  }

  if (toneId === 'lively' || toneId === 'ad') rateFactor *= 1.04;
  if (toneId === 'warm' || toneId === 'story') rateFactor *= 0.95;

  const ratePct = Math.round((Math.min(1.5, Math.max(0.6, rateFactor)) - 1) * 100);
  const rateAttr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;
  const pitchAttr = `${pitchPct >= 0 ? '+' : ''}${pitchPct}%`;

  const parts = azureVoiceName.split('-');
  const xmlLang = parts.length >= 2 ? `${parts[0]}-${parts[1]}` : voice.webLang || 'ar-MA';

  return { azureVoiceName, xmlLang, rateAttr, pitchAttr };
}

async function tryGeminiTts(
  text: string,
  voice: VoicePreset,
  tone: TonePreset,
  speed: number,
): Promise<{ ok: true; buffer: Buffer } | { ok: false; rateLimited: boolean; authError: boolean; waitHint: string }> {
  if (!isGeminiConfigured()) {
    return { ok: false, rateLimited: false, authError: false, waitHint: '' };
  }
  if (Date.now() < providerStates.gemini.cooldownUntil) {
    return {
      ok: false,
      rateLimited: true,
      authError: false,
      waitHint: providerStates.gemini.waitHint,
    };
  }

  const ai = getGeminiClient();
  const speedCue = describeSpeed(speed);
  const styleInstruction = `${voice.stylePrompt}. Delivery style: ${tone.styleModifier}. Pacing: ${speedCue}. Studio condenser microphone clarity: steady pitch, smooth consistent volume, clean articulation, no vocal fry, no raspiness, no crackle, no distortion, and read only the provided text naturally without extra commentary.`;

  const modelsToTry = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let lastErr: unknown = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    try {
      const response = await ai.models.generateContent({
        model: modelsToTry[i],
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: styleInstruction,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice.prebuiltVoice,
              },
            },
          },
        },
      });

      const audioPart = response?.candidates?.[0]?.content?.parts?.find((part) =>
        Boolean(part.inlineData?.data),
      );
      const base64Audio = audioPart?.inlineData?.data;
      if (!base64Audio) {
        return { ok: false, rateLimited: false, authError: false, waitHint: '' };
      }

      const rawWav = Buffer.from(base64Audio, 'base64');
      const { buffer } = analyzeAndRefineWav(rawWav);
      markProviderSuccess('gemini');
      return { ok: true, buffer };
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('503');
      if (!isTransient) {
        const isAuth =
          msg.includes('403') ||
          msg.includes('PERMISSION_DENIED') ||
          msg.includes('API_KEY_INVALID');
        return { ok: false, rateLimited: false, authError: isAuth, waitHint: '' };
      }
      const longRetry = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
      if (longRetry && Number(longRetry[1]) > 60) {
        break;
      }
      if (i < modelsToTry.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr || '');
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    const retryMatch =
      msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i) ??
      msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    const retrySecs = retryMatch ? Math.ceil(Number(retryMatch[1])) : null;
    const waitHint = markProviderRateLimited('gemini', retrySecs);
    return { ok: false, rateLimited: true, authError: false, waitHint };
  }

  return { ok: false, rateLimited: false, authError: false, waitHint: '' };
}

async function tryAzureTts(
  text: string,
  voice: VoicePreset,
  tone: TonePreset,
  speed: number,
): Promise<{ ok: true; buffer: Buffer } | { ok: false; rateLimited: boolean }> {
  const key = getEnvValue('AZURE_SPEECH_KEY');
  const region = getEnvValue('AZURE_SPEECH_REGION');
  if (!key || !region || Date.now() < providerStates.azure.cooldownUntil) {
    return { ok: false, rateLimited: Date.now() < providerStates.azure.cooldownUntil };
  }

  const { azureVoiceName, xmlLang, rateAttr, pitchAttr } = resolveAzureVoiceSpec(
    voice,
    speed,
    tone.id,
  );
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${escapeXml(xmlLang)}"><voice name="${escapeXml(azureVoiceName)}"><prosody rate="${rateAttr}" pitch="${pitchAttr}">${escapeXml(text)}</prosody></voice></speak>`;

  try {
    const res = await fetch(
      `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': key,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
          'User-Agent': 'UsfulStudioTTS',
        },
        body: ssml,
      },
    );

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') || '0') || null;
      markProviderRateLimited('azure', retryAfter, ' (تم بلوغ حد باقة Azure المجانية مؤقتاً)');
      return { ok: false, rateLimited: true };
    }

    if (!res.ok) {
      console.error('Azure TTS error:', res.status);
      return { ok: false, rateLimited: false };
    }

    const rawWav = Buffer.from(await res.arrayBuffer());
    const { buffer } = analyzeAndRefineWav(rawWav);
    markProviderSuccess('azure');
    return { ok: true, buffer };
  } catch (err) {
    console.error('Azure TTS request failed:', err instanceof Error ? err.message : String(err));
    return { ok: false, rateLimited: false };
  }
}

async function tryGroqTts(
  text: string,
  country: CountryInfo,
  voice: VoicePreset,
  speed: number,
): Promise<{ ok: true; buffer: Buffer } | { ok: false; rateLimited: boolean }> {
  const apiKey = getEnvValue('GROQ_API_KEY');
  if (!apiKey || Date.now() < providerStates.groq.cooldownUntil) {
    return { ok: false, rateLimited: Date.now() < providerStates.groq.cooldownUntil };
  }

  // Groq Orpheus supports Arabic and English models natively (skip French so accent stays accurate)
  if (country.region === 'french') {
    return { ok: false, rateLimited: false };
  }

  const isEnglish = country.region === 'english';
  const model = isEnglish ? 'canopylabs/orpheus-v1-english' : 'canopylabs/orpheus-arabic-saudi';

  const groqVoice = isEnglish
    ? voice.gender === 'female'
      ? 'autumn'
      : voice.id.includes('Guy') || voice.id.includes('Ryan')
        ? 'daniel'
        : 'troy'
    : voice.gender === 'female'
      ? 'noura'
      : voice.id === 'm-deep' || voice.id === 'm-elder'
        ? 'sultan'
        : 'fahad';

  try {
    const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input: text,
        voice: groqVoice,
        response_format: 'wav',
        speed: Number(Math.min(1.5, Math.max(0.6, speed)).toFixed(2)),
      }),
    });

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') || '0') || 60;
      markProviderRateLimited('groq', retryAfter);
      return { ok: false, rateLimited: true };
    }

    if (!res.ok) {
      console.error('Groq TTS error:', res.status);
      return { ok: false, rateLimited: false };
    }

    const rawWav = Buffer.from(await res.arrayBuffer());
    const { buffer } = analyzeAndRefineWav(rawWav);
    markProviderSuccess('groq');
    return { ok: true, buffer };
  } catch (err) {
    console.error('Groq TTS request failed:', err instanceof Error ? err.message : String(err));
    return { ok: false, rateLimited: false };
  }
}

async function tryElevenLabsTts(
  text: string,
  voice: VoicePreset,
): Promise<{ ok: true; buffer: Buffer } | { ok: false; rateLimited: boolean }> {
  const apiKey = getEnvValue('ELEVENLABS_API_KEY');
  if (!apiKey || Date.now() < providerStates.elevenlabs.cooldownUntil) {
    return { ok: false, rateLimited: Date.now() < providerStates.elevenlabs.cooldownUntil };
  }

  const elevenVoiceId =
    voice.gender === 'female'
      ? '21m00Tcm4TlvDq8ikWAM' // Rachel
      : voice.id === 'm-deep' || voice.id === 'm-elder'
        ? 'pNInz6obpgDQGcFmaJgB' // Adam
        : 'JBFqnCBsd6RMkjVDRZzb'; // George

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${elevenVoiceId}?output_format=pcm_24000`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
        }),
      },
    );

    if (res.status === 429 || res.status === 401 || res.status === 402) {
      if (res.status === 429) {
        markProviderRateLimited('elevenlabs', 3600);
        return { ok: false, rateLimited: true };
      }
      return { ok: false, rateLimited: false };
    }

    if (!res.ok) {
      console.error('ElevenLabs TTS error:', res.status);
      return { ok: false, rateLimited: false };
    }

    const rawPcm = Buffer.from(await res.arrayBuffer());
    const wav = wrapPcm16ToWav(rawPcm, 24000, 1);
    const { buffer } = analyzeAndRefineWav(wav);
    markProviderSuccess('elevenlabs');
    return { ok: true, buffer };
  } catch (err) {
    console.error('ElevenLabs TTS request failed:', err instanceof Error ? err.message : String(err));
    return { ok: false, rateLimited: false };
  }
}

export async function generateSpeechWithFallbackChain(params: {
  text: string;
  country: CountryInfo;
  voice: VoicePreset;
  tone: TonePreset;
  speed: number;
}): Promise<PipelineResult> {
  const { text, country, voice, tone, speed } = params;

  const anyConfigured =
    isGeminiConfigured() ||
    isAzureConfigured() ||
    isGroqConfigured() ||
    isElevenLabsConfigured();

  if (!anyConfigured) {
    return {
      ok: false,
      rateLimited: false,
      authError: false,
      waitHint: '',
      errorMessage:
        'لا يوجد أي مفتاح محرك صوت مُفعّل على الخادم حالياً. أضف GEMINI_API_KEY أو GROQ_API_KEY في Settings > Secrets أو استخدم الوضع المجاني غير المحدود.',
    };
  }

  let sawRateLimit = false;
  let sawAuthError = false;
  let latestWaitHint = '';

  // 1. Primary: Gemini AI Studio TTS
  if (isGeminiConfigured()) {
    const gem = await tryGeminiTts(text, voice, tone, speed);
    if (gem.ok) {
      return { ok: true, provider: 'gemini', mimeType: 'audio/wav', buffer: gem.buffer };
    }
    if (gem.rateLimited) {
      sawRateLimit = true;
      latestWaitHint = gem.waitHint;
    }
    if (gem.authError) sawAuthError = true;
  }

  // 2. Backup #1: Microsoft Azure F0 (500K chars/mo free, matches all 21 countries & Arabic dialects)
  if (isAzureConfigured()) {
    const az = await tryAzureTts(text, voice, tone, speed);
    if (az.ok) {
      return { ok: true, provider: 'azure', mimeType: 'audio/wav', buffer: az.buffer };
    }
    if (az.rateLimited) sawRateLimit = true;
  }

  // 3. Backup #2: Groq Orpheus (Free cardless API, Arabic & English)
  if (isGroqConfigured()) {
    const gr = await tryGroqTts(text, country, voice, speed);
    if (gr.ok) {
      return { ok: true, provider: 'groq', mimeType: 'audio/wav', buffer: gr.buffer };
    }
    if (gr.rateLimited) sawRateLimit = true;
  }

  // 4. Backup #3: ElevenLabs (Free 10K chars/mo cardless multilingual fallback)
  if (isElevenLabsConfigured()) {
    const el = await tryElevenLabsTts(text, voice);
    if (el.ok) {
      return { ok: true, provider: 'elevenlabs', mimeType: 'audio/wav', buffer: el.buffer };
    }
    if (el.rateLimited) sawRateLimit = true;
  }

  if (sawRateLimit) {
    return {
      ok: false,
      rateLimited: true,
      authError: false,
      waitHint: latestWaitHint,
      errorMessage: `تم بلوغ الحد المجاني لمحركات التوليد المفعّلة حالياً${latestWaitHint}. سيتم التحويل تلقائياً للوضع المجاني غير المحدود.`,
    };
  }

  if (sawAuthError) {
    return {
      ok: false,
      rateLimited: false,
      authError: true,
      waitHint: '',
      errorMessage: 'تعذر التحقق من صلاحية مفتاح الذكاء الاصطناعي في Settings > Secrets.',
    };
  }

  return {
    ok: false,
    rateLimited: false,
    authError: false,
    waitHint: '',
    errorMessage: 'لم يرجع أي محرك صوت ملفاً صوتياً الآن. يمكنك التبديل للوضع المجاني غير المحدود أو إعادة المحاولة.',
  };
}
