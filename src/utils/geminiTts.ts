import { GoogleGenAI } from '@google/genai';
import { buildBanglaTtsPrompt, GEMINI_TTS_CONFIG } from '../config/ttsConfig';

export interface GenerateBanglaVoiceoverOptions {
  text: string;
  apiKey: string;
  voiceName?: string;
  deliveryInstruction?: string;
  model?: string;
  fallbackModel?: string;
  signal?: AbortSignal;
}

export interface GeneratedVoiceoverResult {
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
  model: string;
  voiceName: string;
}

interface ParsedApiError {
  status?: number;
  apiStatus?: string;
  detail: string;
}

export function validateApiKeyInput(rawKey: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return {
      valid: false,
      trimmed,
      error: 'অনুগ্রহ করে আপনার Gemini API-কি লিখুন বা পেস্ট করুন।',
    };
  }
  if (trimmed.length < GEMINI_TTS_CONFIG.minApiKeyLength) {
    return {
      valid: false,
      trimmed,
      error: 'API-কি খুবই ছোট — অনুগ্রহ করে সম্পূর্ণ API-কি লিখুন বা পেস্ট করুন।',
    };
  }
  return { valid: true, trimmed, error: null };
}

export function getStoredGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_TTS_CONFIG.apiKeyStorageKey)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  try {
    if (trimmed) {
      localStorage.setItem(GEMINI_TTS_CONFIG.apiKeyStorageKey, trimmed);
    } else {
      localStorage.removeItem(GEMINI_TTS_CONFIG.apiKeyStorageKey);
    }
  } catch {
    // স্টোরেজ সীমাবদ্ধ থাকলে উপেক্ষা করুন
  }
  return trimmed;
}

export function clearStoredGeminiApiKey(): void {
  try {
    localStorage.removeItem(GEMINI_TTS_CONFIG.apiKeyStorageKey);
  } catch {
    // স্টোরেজ সীমাবদ্ধ থাকলে উপেক্ষা করুন
  }
}

export function maskGeminiApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 10) return '••••••••';
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function parseSampleRateFromMime(mimeType?: string): number {
  if (!mimeType) return GEMINI_TTS_CONFIG.defaultSampleRate;
  const match = mimeType.match(/rate\s*=\s*(\d+)/i);
  if (!match) return GEMINI_TTS_CONFIG.defaultSampleRate;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000
    ? parsed
    : GEMINI_TTS_CONFIG.defaultSampleRate;
}

function isRawPcmMime(mimeType?: string): boolean {
  if (!mimeType) return true;
  const lower = mimeType.toLowerCase();
  return (
    lower.includes('audio/l16') ||
    lower.includes('audio/pcm') ||
    (!lower.includes('wav') &&
      !lower.includes('mpeg') &&
      !lower.includes('mp3') &&
      !lower.includes('ogg') &&
      !lower.includes('webm') &&
      !lower.includes('aac') &&
      !lower.includes('flac'))
  );
}

/**
 * Gemini TTS থেকে পাওয়া 16-bit LE Mono PCM ডেটাকে স্ট্যান্ডার্ড 44-বাইট RIFF/WAVE ফাইলে রূপান্তর করে,
 * যাতে <audio> প্লেয়ার ও AudioContext.decodeAudioData-এ ১০০% নির্ভুলভাবে চলে।
 */
export function wrapPcm16AsWav(
  pcmBytes: Uint8Array,
  sampleRate: number = GEMINI_TTS_CONFIG.defaultSampleRate,
  numChannels: number = 1,
  bitsPerSample: number = 16
): Blob {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  new Uint8Array(buffer, 44).set(pcmBytes);
  return new Blob([buffer], { type: 'audio/wav' });
}

async function estimateBlobDuration(
  blob: Blob,
  fallbackDurationSeconds: number
): Promise<number> {
  if (typeof window === 'undefined') return fallbackDurationSeconds;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return fallbackDurationSeconds;

  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioCtx();
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    return Number.isFinite(decoded.duration) && decoded.duration > 0
      ? decoded.duration
      : fallbackDurationSeconds;
  } catch {
    return fallbackDurationSeconds;
  } finally {
    if (ctx) {
      ctx.close().catch(() => {});
    }
  }
}

function extractApiErrorDetails(error: unknown): ParsedApiError {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return { detail: 'ভয়েসওভার তৈরি বাতিল করা হয়েছে।' };
  }

  let status: number | undefined;
  let apiStatus: string | undefined;
  let detail = '';

  if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.status === 'number') {
      status = obj.status;
    } else if (typeof obj.code === 'number') {
      status = obj.code;
    }
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (!status && typeof nested.code === 'number') status = nested.code;
      if (typeof nested.status === 'string') apiStatus = nested.status;
      if (typeof nested.message === 'string') detail = nested.message;
    }
  }

  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  if (!detail) {
    detail = rawMessage;
  }

  // @google/genai অনেক সময় পুরো JSON এরর মেসেজ স্ট্রিং হিসেবে পাঠায়
  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
        status?: string;
        code?: number;
      };
      const nested = parsed.error ?? parsed;
      if (!status && typeof nested.code === 'number') {
        status = nested.code;
      }
      if (!apiStatus && typeof nested.status === 'string') {
        apiStatus = nested.status;
      }
      if (typeof nested.message === 'string' && nested.message.trim()) {
        detail = nested.message.trim();
      }
    } catch {
      // JSON না হলে মূল মেসেজই রাখুন
    }
  }

  if (!status) {
    const statusMatch = rawMessage.match(/\b(400|401|403|404|429|500|502|503)\b/);
    if (statusMatch) {
      status = Number.parseInt(statusMatch[1], 10);
    }
  }

  return {
    status,
    apiStatus,
    detail: detail.trim() || 'অজানা ত্রুটি ঘটেছে।',
  };
}

function isModelFallbackCandidate(parsed: ParsedApiError): boolean {
  const lower = `${parsed.apiStatus ?? ''} ${parsed.detail}`.toLowerCase();
  return (
    parsed.status === 404 ||
    parsed.status === 503 ||
    lower.includes('not_found') ||
    lower.includes('not found') ||
    lower.includes('not supported') ||
    lower.includes('overloaded') ||
    lower.includes('unavailable')
  );
}

function mapGeminiTtsError(error: unknown, modelName: string): Error {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new Error('ভয়েসওভার তৈরি বাতিল করা হয়েছে।');
  }

  const parsed = extractApiErrorDetails(error);
  const lower = `${parsed.apiStatus ?? ''} ${parsed.detail}`.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('api key expired')
  ) {
    return new Error(
      `HTTP ${parsed.status ?? 400} (Invalid Key): প্রদত্ত Gemini API-কি সঠিক নয় বা মেয়াদোত্তীর্ণ (${parsed.detail})।`
    );
  }

  if (parsed.status === 400) {
    return new Error(
      `HTTP 400 (Bad Request): অনুরোধটি গ্রহণযোগ্য হয়নি — ${parsed.detail}`
    );
  }

  if (parsed.status === 401 || lower.includes('unauthenticated')) {
    return new Error(
      `HTTP ${parsed.status ?? 401} (Unauthorized): API-কি অনুমোদিত নয় — ${parsed.detail}`
    );
  }

  if (parsed.status === 403 || lower.includes('permission_denied')) {
    return new Error(
      `HTTP 403 (Permission Denied): এই API-কি দিয়ে "${modelName}" মডেল ব্যবহারের অনুমতি নেই — ${parsed.detail}`
    );
  }

  if (
    parsed.status === 404 ||
    lower.includes('not_found') ||
    lower.includes('not found')
  ) {
    return new Error(
      `HTTP 404 (Model Not Found): "${modelName}" মডেলটি পাওয়া যায়নি বা সমর্থিত নয় — ${parsed.detail}`
    );
  }

  if (
    parsed.status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new Error(
      `HTTP 429 (Quota Exceeded): API ব্যবহারের কোটা বা রেট-লিমিট শেষ হয়েছে, কিছুক্ষণ পর চেষ্টা করুন — ${parsed.detail}`
    );
  }

  if (parsed.status === 500 || parsed.status === 502 || parsed.status === 503) {
    return new Error(
      `HTTP ${parsed.status} (Server Error): Gemini সার্ভারে সাময়িক সমস্যা হয়েছে — ${parsed.detail}`
    );
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network') ||
    lower.includes('offline')
  ) {
    return new Error(
      `নেটওয়ার্ক এরর: ইন্টারনেট সংযোগ বা ব্রাউজার রিকোয়েস্ট ব্যর্থ হয়েছে (${parsed.detail})।`
    );
  }

  return new Error(
    parsed.status
      ? `HTTP ${parsed.status} এরর: ${parsed.detail}`
      : `TTS এরর: ${parsed.detail}`
  );
}

async function requestTtsAudioFromModel(
  ai: GoogleGenAI,
  model: string,
  cleanText: string,
  voiceName: string,
  deliveryInstruction: string,
  signal?: AbortSignal
): Promise<{ rawAudioBase64: string; rawMimeType: string }> {
  if (model.includes('3.8')) {
    const interaction = await ai.interactions.create({
      model,
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: deliveryInstruction,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'bn-BD',
            voice: voiceName,
          },
        ],
      },
      store: false,
    });

    const data = interaction.output_audio?.data;
    const mimeType = interaction.output_audio?.mime_type || 'audio/wav';
    if (!data) {
      throw new Error(`"${model}" মডেল থেকে কোনো অডিও ডেটা পাওয়া যায়নি।`);
    }
    return { rawAudioBase64: data, rawMimeType: mimeType };
  }

  const prompt = buildBanglaTtsPrompt(cleanText, deliveryInstruction);
  const response = await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
      ...(signal ? { abortSignal: signal } : {}),
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        rawAudioBase64: part.inlineData.data,
        rawMimeType: part.inlineData.mimeType || 'audio/L16;rate=24000',
      };
    }
  }

  throw new Error(`"${model}" মডেল থেকে কোনো অডিও ডেটা পাওয়া যায়নি।`);
}

export async function generateBanglaVoiceover({
  text,
  apiKey,
  voiceName = GEMINI_TTS_CONFIG.defaultVoice,
  deliveryInstruction = GEMINI_TTS_CONFIG.deliveryInstruction,
  model = GEMINI_TTS_CONFIG.model,
  fallbackModel = GEMINI_TTS_CONFIG.fallbackModel,
  signal,
}: GenerateBanglaVoiceoverOptions): Promise<GeneratedVoiceoverResult> {
  const cleanText = text.trim();
  const keyCheck = validateApiKeyInput(apiKey);

  if (!cleanText) {
    throw new Error('ভয়েসওভার তৈরি করার জন্য আগে একটি বাংলা ক্যাপশন লিখুন।');
  }
  if (!keyCheck.valid) {
    throw new Error(
      keyCheck.error || 'ভয়েসওভার তৈরি করতে আপনার Gemini API-কি সংযুক্ত করুন।'
    );
  }
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const ai = new GoogleGenAI({
    apiKey: keyCheck.trimmed,
    apiVersion: 'v1beta',
  });

  const candidateModels = Array.from(
    new Set([model.trim(), fallbackModel.trim()].filter(Boolean))
  );

  let lastError: unknown = null;
  let usedModel = candidateModels[0] || GEMINI_TTS_CONFIG.model;
  let rawAudioBase64: string | undefined;
  let rawMimeType: string | undefined;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const activeModel = candidateModels[i];
    usedModel = activeModel;

    try {
      const audioRes = await requestTtsAudioFromModel(
        ai,
        activeModel,
        cleanText,
        voiceName,
        deliveryInstruction,
        signal
      );
      rawAudioBase64 = audioRes.rawAudioBase64;
      rawMimeType = audioRes.rawMimeType;
      lastError = null;
      break;
    } catch (err) {
      if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        throw new DOMException('Aborted', 'AbortError');
      }

      lastError = err;
      const parsed = extractApiErrorDetails(err);
      const hasNextFallback = i < candidateModels.length - 1;
      if (!hasNextFallback || !isModelFallbackCandidate(parsed)) {
        break;
      }
    }
  }

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (lastError || !rawAudioBase64) {
    throw mapGeminiTtsError(
      lastError ?? new Error('মডেল থেকে কোনো অডিও ডেটা পাওয়া যায়নি।'),
      usedModel
    );
  }

  const bytes = base64ToUint8Array(rawAudioBase64);
  if (bytes.byteLength === 0) {
    throw new Error('প্রাপ্ত অডিও ডেটা খালি।');
  }

  const sampleRate = parseSampleRateFromMime(rawMimeType);
  const shouldWrapWav = isRawPcmMime(rawMimeType);
  const blob = shouldWrapWav
    ? wrapPcm16AsWav(bytes, sampleRate, 1, 16)
    : new Blob(
        [
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength
          ) as ArrayBuffer,
        ],
        { type: rawMimeType || 'audio/wav' }
      );

  const pcmDurationFallback = shouldWrapWav
    ? bytes.byteLength / (sampleRate * 2)
    : 0;
  const durationSeconds = await estimateBlobDuration(blob, pcmDurationFallback);

  return {
    blob,
    mimeType: blob.type || 'audio/wav',
    durationSeconds,
    model: usedModel,
    voiceName,
  };
}
