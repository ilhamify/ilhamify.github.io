import { GoogleGenAI } from '@google/genai';
import { buildBanglaTtsPrompt, GEMINI_TTS_CONFIG } from '../config/ttsConfig';

export interface GenerateBanglaVoiceoverOptions {
  text: string;
  apiKey: string;
  voiceName?: string;
  deliveryInstruction?: string;
  model?: string;
  signal?: AbortSignal;
}

export interface GeneratedVoiceoverResult {
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
  model: string;
  voiceName: string;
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
 * Gemini 2.5 TTS থেকে পাওয়া 16-bit LE Mono PCM ডেটাকে স্ট্যান্ডার্ড 44-বাইট RIFF/WAVE ফাইলে রূপান্তর করে,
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
  view.setUint32(16, 16, true); // PCM সাব-চাঙ্ক সাইজ
  view.setUint16(20, 1, true); // PCM ফরম্যাট = 1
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

function mapGeminiTtsError(error: unknown): Error {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new Error('ভয়েসওভার তৈরি বাতিল করা হয়েছে।');
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const lower = msg.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('unauthenticated')
  ) {
    return new Error(
      'API-কি সঠিক নয় অথবা অনুমোদিত নয়। সঠিক Gemini API-কি দিয়ে আবার সংযুক্ত করুন।'
    );
  }

  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return new Error(
      'API ব্যবহারের সীমা সাময়িকভাবে পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
    );
  }

  if (
    lower.includes('404') ||
    lower.includes('not found') ||
    lower.includes('not supported')
  ) {
    return new Error(
      'নির্বাচিত TTS মডেলটি এই API-কিতে পাওয়া যায়নি। মডেল বা API-কি যাচাই করুন।'
    );
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('offline')
  ) {
    return new Error(
      'ইন্টারনেট সংযোগে সমস্যা হয়েছে। সংযোগ যাচাই করে আবার চেষ্টা করুন।'
    );
  }

  return new Error(
    'বাংলা ভয়েসওভার তৈরি করা যায়নি। API-কি ও ক্যাপশন যাচাই করে আবার চেষ্টা করুন।'
  );
}

export async function generateBanglaVoiceover({
  text,
  apiKey,
  voiceName = GEMINI_TTS_CONFIG.defaultVoice,
  deliveryInstruction = GEMINI_TTS_CONFIG.deliveryInstruction,
  model = GEMINI_TTS_CONFIG.model,
  signal,
}: GenerateBanglaVoiceoverOptions): Promise<GeneratedVoiceoverResult> {
  const cleanText = text.trim();
  const cleanKey = apiKey.trim();

  if (!cleanText) {
    throw new Error('ভয়েসওভার তৈরি করার জন্য আগে একটি বাংলা ক্যাপশন লিখুন।');
  }
  if (!cleanKey) {
    throw new Error('ভয়েসওভার তৈরি করতে আপনার Gemini API-কি সংযুক্ত করুন।');
  }
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const ai = new GoogleGenAI({
    apiKey: cleanKey,
    apiVersion: 'v1beta',
  });

  try {
    let rawAudioBase64: string | undefined;
    let rawMimeType: string | undefined;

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

      rawAudioBase64 = interaction.output_audio?.data;
      rawMimeType = interaction.output_audio?.mime_type || 'audio/wav';
    } else {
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
          rawAudioBase64 = part.inlineData.data;
          rawMimeType = part.inlineData.mimeType || 'audio/L16;rate=24000';
          break;
        }
      }
    }

    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    if (!rawAudioBase64) {
      throw new Error('মডেল থেকে কোনো অডিও ডেটা পাওয়া যায়নি।');
    }

    const bytes = base64ToUint8Array(rawAudioBase64);
    if (bytes.byteLength === 0) {
      throw new Error('প্রাপ্ত অডিও ডেটা খালি।');
    }

    const sampleRate = parseSampleRateFromMime(rawMimeType);
    const shouldWrapWav = isRawPcmMime(rawMimeType);
    const blob = shouldWrapWav
      ? wrapPcm16AsWav(bytes, sampleRate, 1, 16)
      : new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
          type: rawMimeType || 'audio/wav',
        });

    const pcmDurationFallback = shouldWrapWav
      ? bytes.byteLength / (sampleRate * 2)
      : 0;
    const durationSeconds = await estimateBlobDuration(blob, pcmDurationFallback);

    return {
      blob,
      mimeType: blob.type || 'audio/wav',
      durationSeconds,
      model,
      voiceName,
    };
  } catch (err) {
    throw mapGeminiTtsError(err);
  }
}
