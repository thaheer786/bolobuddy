import { useCallback, useEffect, useRef, useState } from 'react';

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useSpeechRecognition() {
  const RecognitionClass = getSpeechRecognitionConstructor();
  const isSupported = Boolean(RecognitionClass);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorCode, setErrorCode] = useState(null);

  const recognitionRef = useRef(null);
  const callbacksRef = useRef({ onFinal: null, onError: null });
  const finalBufferRef = useRef('');
  const interimBufferRef = useRef('');
  const errorEmittedRef = useRef(false);
  const abortedRef = useRef(false);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if recognition already stopped
      }
    }
  }, []);

  const abortListening = useCallback(() => {
    abortedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore if recognition already aborted
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(
    ({ lang = 'en-IN', onFinal, onError } = {}) => {
      if (!RecognitionClass) {
        setErrorCode('unsupported');
        onError?.('unsupported');
        return false;
      }

      if (recognitionRef.current) {
        abortedRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }

      callbacksRef.current = { onFinal, onError };
      finalBufferRef.current = '';
      interimBufferRef.current = '';
      errorEmittedRef.current = false;
      abortedRef.current = false;

      setErrorCode(null);
      setInterimTranscript('');
      setFinalTranscript('');

      const recognition = new RecognitionClass();
      recognition.lang = lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalText += `${piece} `;
          } else {
            interim += piece;
          }
        }

        if (finalText.trim()) {
          finalBufferRef.current = `${finalBufferRef.current} ${finalText}`.trim();
          setFinalTranscript(finalBufferRef.current);
        }
        interimBufferRef.current = interim.trim();
        setInterimTranscript(interimBufferRef.current);
      };

      recognition.onerror = (event) => {
        const code = event?.error || 'unknown';
        if (code === 'aborted' || abortedRef.current) {
          setIsListening(false);
          return;
        }
        errorEmittedRef.current = true;
        setErrorCode(code);
        setIsListening(false);
        callbacksRef.current.onError?.(code);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;

        if (abortedRef.current) {
          return;
        }

        const text = (finalBufferRef.current || interimBufferRef.current).trim();
        if (text) {
          setFinalTranscript(text);
          callbacksRef.current.onFinal?.(text);
        } else if (!errorEmittedRef.current) {
          errorEmittedRef.current = true;
          setErrorCode('no-speech');
          callbacksRef.current.onError?.('no-speech');
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        return true;
      } catch {
        setIsListening(false);
        errorEmittedRef.current = true;
        setErrorCode('audio-capture');
        onError?.('audio-capture');
        return false;
      }
    },
    [RecognitionClass]
  );

  useEffect(() => {
    return () => {
      abortedRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore on unmount
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    errorCode,
    clearError: () => setErrorCode(null),
    startListening,
    stopListening,
    abortListening,
  };
}
