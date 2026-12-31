import { useCallback, useEffect, useRef, useState } from 'react';
import { GEMINI_TTS_CONFIG } from '../config/ttsConfig';
import {
  clearStoredGeminiApiKey,
  generateBanglaVoiceover,
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
} from '../utils/geminiTts';

export type VoiceoverStatus = 'idle' | 'generating' | 'ready' | 'error';

export interface VoiceoverController {
  apiKey: string;
  hasApiKey: boolean;
  apiModalOpen: boolean;
  openApiModal: (generateAfterSave?: boolean) => void;
  closeApiModal: () => void;
  saveApiKey: (nextKey: string, captionToGenerate?: string) => Promise<void>;
  removeApiKey: () => void;
  status: VoiceoverStatus;
  error: string | null;
  audioUrl: string | null;
  audioBlob: Blob | null;
  audioDuration: number;
  generatedForText: string;
  isStaleForCaption: (caption: string) => boolean;
  wasManuallyCleared: (caption: string) => boolean;
  generateVoiceover: (captionText: string) => Promise<Blob | null>;
  ensureVoiceoverForExport: (captionText: string) => Promise<Blob | null>;
  cancelGeneration: () => void;
  clearVoiceover: (captionText?: string) => void;
}

export function useBanglaVoiceover(): VoiceoverController {
  const [apiKey, setApiKey] = useState<string>(() => getStoredGeminiApiKey());
  const [apiModalOpen, setApiModalOpen] = useState<boolean>(false);
  const [pendingGenerateAfterSave, setPendingGenerateAfterSave] =
    useState<boolean>(false);

  const [status, setStatus] = useState<VoiceoverStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [generatedForText, setGeneratedForText] = useState<string>('');
  const [clearedForText, setClearedForText] = useState<string | null>(null);

  const apiKeyRef = useRef<string>(apiKey);
  const audioUrlRef = useRef<string | null>(null);
  const audioBlobRef = useRef<Blob | null>(null);
  const generatedForTextRef = useRef<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const inflightPromiseRef = useRef<{
    text: string;
    promise: Promise<Blob | null>;
  } | null>(null);

  useEffect(() => {
    apiKeyRef.current = apiKey;
  }, [apiKey]);

  useEffect(() => {
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

  useEffect(() => {
    audioBlobRef.current = audioBlob;
  }, [audioBlob]);

  useEffect(() => {
    generatedForTextRef.current = generatedForText;
  }, [generatedForText]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const revokeCurrentAudio = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    audioBlobRef.current = null;
    setAudioUrl(null);
    setAudioBlob(null);
    setAudioDuration(0);
    setGeneratedForText('');
  }, []);

  const openApiModal = useCallback((generateAfterSave: boolean = false) => {
    setPendingGenerateAfterSave(generateAfterSave);
    setApiModalOpen(true);
  }, []);

  const closeApiModal = useCallback(() => {
    setPendingGenerateAfterSave(false);
    setApiModalOpen(false);
  }, []);

  const runVoiceoverGeneration = useCallback(
    async (captionText: string, explicitKey?: string): Promise<Blob | null> => {
      const normalized = captionText.trim();
      const activeKey = (explicitKey ?? apiKeyRef.current).trim();

      if (!normalized) {
        setError('ভয়েসওভার তৈরি করতে আগে ক্যাপশন লিখুন।');
        setStatus('error');
        return null;
      }

      if (!activeKey) {
        openApiModal(true);
        return null;
      }

      if (
        inflightPromiseRef.current &&
        inflightPromiseRef.current.text === normalized
      ) {
        return inflightPromiseRef.current.promise;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setClearedForText(null);
      setError(null);
      setStatus('generating');

      const task = (async () => {
        try {
          const result = await generateBanglaVoiceover({
            text: normalized,
            apiKey: activeKey,
            voiceName: GEMINI_TTS_CONFIG.defaultVoice,
            deliveryInstruction: GEMINI_TTS_CONFIG.deliveryInstruction,
            model: GEMINI_TTS_CONFIG.model,
            fallbackModel: GEMINI_TTS_CONFIG.fallbackModel,
            signal: controller.signal,
          });

          if (controller.signal.aborted) {
            return null;
          }

          if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
          }

          const nextUrl = URL.createObjectURL(result.blob);
          audioUrlRef.current = nextUrl;
          audioBlobRef.current = result.blob;
          generatedForTextRef.current = normalized;

          setAudioUrl(nextUrl);
          setAudioBlob(result.blob);
          setAudioDuration(result.durationSeconds);
          setGeneratedForText(normalized);
          setError(null);
          setStatus('ready');
          return result.blob;
        } catch (err) {
          if (controller.signal.aborted) {
            setStatus(audioBlobRef.current ? 'ready' : 'idle');
            return null;
          }
          const message =
            err instanceof Error
              ? err.message
              : 'ভয়েসওভার তৈরি করা যায়নি। আবার চেষ্টা করুন।';
          setError(message);
          setStatus('error');
          throw new Error(message);
        } finally {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
          if (inflightPromiseRef.current?.text === normalized) {
            inflightPromiseRef.current = null;
          }
        }
      })();

      inflightPromiseRef.current = { text: normalized, promise: task };
      return task;
    },
    [apiKey, openApiModal]
  );

  const generateVoiceover = useCallback(
    async (captionText: string, explicitKey?: string): Promise<Blob | null> => {
      try {
        return await runVoiceoverGeneration(captionText, explicitKey);
      } catch {
        return null;
      }
    },
    [runVoiceoverGeneration]
  );

  const ensureVoiceoverForExport = useCallback(
    async (captionText: string): Promise<Blob | null> => {
      const normalized = captionText.trim();
      if (!normalized) return null;

      if (
        inflightPromiseRef.current &&
        inflightPromiseRef.current.text === normalized
      ) {
        return inflightPromiseRef.current.promise;
      }

      if (audioBlobRef.current && generatedForTextRef.current === normalized) {
        return audioBlobRef.current;
      }

      if (!apiKeyRef.current.trim()) {
        return null;
      }

      if (clearedForText === normalized) {
        return null;
      }

      return runVoiceoverGeneration(normalized, apiKeyRef.current);
    },
    [clearedForText, runVoiceoverGeneration]
  );

  const saveApiKey = useCallback(
    async (nextKey: string, captionToGenerate?: string) => {
      const saved = setStoredGeminiApiKey(nextKey);
      apiKeyRef.current = saved;
      setApiKey(saved);
      setError(null);
      setApiModalOpen(false);
      const shouldGenerate = pendingGenerateAfterSave;
      setPendingGenerateAfterSave(false);

      if (saved && shouldGenerate && captionToGenerate?.trim()) {
        await generateVoiceover(captionToGenerate, saved);
      }
    },
    [generateVoiceover, pendingGenerateAfterSave]
  );

  const removeApiKey = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    clearStoredGeminiApiKey();
    apiKeyRef.current = '';
    setApiKey('');
    setPendingGenerateAfterSave(false);
    setError(null);
    setStatus(audioBlobRef.current ? 'ready' : 'idle');
  }, []);

  const cancelGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inflightPromiseRef.current = null;
    setStatus(audioBlobRef.current ? 'ready' : 'idle');
  }, []);

  const clearVoiceover = useCallback(
    (captionText?: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      inflightPromiseRef.current = null;
      revokeCurrentAudio();
      setError(null);
      setStatus('idle');
      if (captionText?.trim()) {
        setClearedForText(captionText.trim());
      }
    },
    [revokeCurrentAudio]
  );

  const isStaleForCaption = useCallback(
    (caption: string) => {
      const normalized = caption.trim();
      return Boolean(
        audioBlob && generatedForText && normalized && generatedForText !== normalized
      );
    },
    [audioBlob, generatedForText]
  );

  const wasManuallyCleared = useCallback(
    (caption: string) => Boolean(clearedForText && clearedForText === caption.trim()),
    [clearedForText]
  );

  return {
    apiKey,
    hasApiKey: Boolean(apiKey.trim()),
    apiModalOpen,
    openApiModal,
    closeApiModal,
    saveApiKey,
    removeApiKey,
    status,
    error,
    audioUrl,
    audioBlob,
    audioDuration,
    generatedForText,
    isStaleForCaption,
    wasManuallyCleared,
    generateVoiceover,
    ensureVoiceoverForExport,
    cancelGeneration,
    clearVoiceover,
  };
}
