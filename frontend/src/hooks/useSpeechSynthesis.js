import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechSynthesis() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [unavailableVoiceLang, setUnavailableVoiceLang] = useState(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (!isSupported) return undefined;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [isSupported]);

  const cancelSpeech = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const pickVoice = useCallback(
    (lang) => {
      if (!voices.length) return { voice: null, exactOrShortMatch: false };
      const normalized = lang.toLowerCase();
      const short = normalized.split('-')[0];

      const exact = voices.find((v) => v.lang.toLowerCase() === normalized);
      if (exact) return { voice: exact, exactOrShortMatch: true };

      const shortMatch = voices.find((v) => v.lang.toLowerCase().startsWith(short));
      if (shortMatch) return { voice: shortMatch, exactOrShortMatch: true };

      const fallbackIn = voices.find((v) => v.lang.toLowerCase().includes('in')) || null;
      return { voice: fallbackIn, exactOrShortMatch: false };
    },
    [voices]
  );

  const hasVoiceForLanguage = useCallback(
    (lang) => {
      if (!voices.length) return true; // Voices may still be loading asynchronously
      return pickVoice(lang).exactOrShortMatch;
    },
    [voices, pickVoice]
  );

  const speak = useCallback(
    (text, lang = 'en-IN', rate = 0.98) => {
      if (!isSupported || !text) {
        return Promise.resolve({ spoken: false, missingVoice: !isSupported });
      }

      cancelSpeech();

      return new Promise((resolve) => {
        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rate;
        utterance.pitch = 1;

        const { voice, exactOrShortMatch } = pickVoice(lang);
        if (voice) {
          utterance.voice = voice;
        }
        const missingLangVoice = voices.length > 0 && !exactOrShortMatch;
        setUnavailableVoiceLang(missingLangVoice ? lang : null);

        let settled = false;
        const finish = (spoken = true) => {
          if (settled) return;
          settled = true;
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
          }
          setIsSpeaking(false);
          resolve({ spoken, missingVoice: missingLangVoice });
        };

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => finish(true);
        utterance.onerror = () => finish(false);

        timeoutRef.current = setTimeout(() => finish(true), 10000);

        setIsSpeaking(true);
        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          finish(false);
        }
      });
    },
    [isSupported, cancelSpeech, pickVoice, voices.length]
  );

  useEffect(() => cancelSpeech, [cancelSpeech]);

  return {
    isSupported,
    isSpeaking,
    unavailableVoiceLang,
    hasVoiceForLanguage,
    speak,
    cancelSpeech,
  };
}
