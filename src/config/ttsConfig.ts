export interface GeminiTtsConfig {
  model: string;
  fallbackModel: string;
  defaultVoice: string;
  defaultSampleRate: number;
  minApiKeyLength: number;
  apiKeyStorageKey: string;
  googleAiStudioUrl: string;
  deliveryInstruction: string;
}

const envModel =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_GEMINI_TTS_MODEL === 'string'
    ? import.meta.env.VITE_GEMINI_TTS_MODEL.trim()
    : '';

const envFallbackModel =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_GEMINI_TTS_FALLBACK_MODEL === 'string'
    ? import.meta.env.VITE_GEMINI_TTS_FALLBACK_MODEL.trim()
    : '';

export const BANGLA_DELIVERY_INSTRUCTION =
  'Read ONLY the following Bengali text aloud in clear, natural, standard Bengali (প্রমিত বাংলা) pronunciation. Maintain a calm, deep, warm, and dignified tone with balanced pacing and gentle pauses at punctuation marks. Do not speak any instructions, labels, or extra words.';

export const GEMINI_TTS_CONFIG: GeminiTtsConfig = {
  model: envModel || 'gemini-3.8-flash-tts',
  fallbackModel: envFallbackModel || 'gemini-3.8-flash-lite-tts',
  defaultVoice: 'Charon',
  defaultSampleRate: 24000,
  minApiKeyLength: 10,
  apiKeyStorageKey: 'ilhamify_gemini_api_key_v1',
  googleAiStudioUrl: 'https://aistudio.google.com/apikey',
  deliveryInstruction: BANGLA_DELIVERY_INSTRUCTION,
};

export function buildBanglaTtsPrompt(
  captionText: string,
  deliveryInstruction: string = GEMINI_TTS_CONFIG.deliveryInstruction
): string {
  const cleanCaption = captionText.trim();
  const cleanInstruction = deliveryInstruction.trim();
  if (!cleanInstruction) return cleanCaption;
  return `${cleanInstruction}\n\n${cleanCaption}`;
}
