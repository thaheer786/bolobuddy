import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  PenLine,
  Send,
  Square,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { LANGUAGES } from '../i18n/translations.js';
import {
  INTENTS,
  buildQueryAnswer,
  extractAmount,
  normalizeSpeechText,
  parseConfirmationSpeech,
  parseTransactionSpeech,
} from '../utils/transactionParser.js';
import {
  generateTransactionId,
  validateTransaction,
} from '../utils/transactionEngine.js';
import { formatINR } from '../utils/formatters.js';

export const CONVERSATION_STATES = Object.freeze({
  IDLE: 'IDLE',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  PREVIEW: 'PREVIEW',
  AWAITING_CONFIRMATION: 'AWAITING_CONFIRMATION',
  SAVING: 'SAVING',
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
});

const TYPE_BADGE_STYLES = {
  SALE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXPENSE: 'bg-rose-50 text-rose-700 border-rose-200',
  CREDIT: 'bg-amber-50 text-amber-800 border-amber-200',
  PAYMENT: 'bg-teal-50 text-teal-800 border-teal-200',
};

export function VoiceAssistantScreen({
  language,
  onLanguageChange,
  copy,
  voicePreferences,
  speechRecognition,
  speechSynthesis,
  transactions = [],
  todaySummary = { sales: 0, expenses: 0, profit: 0, count: 0 },
  weeklySummary = { sales: 0, expenses: 0, profit: 0, count: 0 },
  monthlySummary = { sales: 0, expenses: 0, profit: 0, count: 0 },
  overallSummary = { totalCredit: 0, pendingCredit: 0, creditCustomers: [] },
  onSaveTransaction,
  onOpenManualModal,
}) {
  const [conversationState, setConversationState] = useState(
    CONVERSATION_STATES.IDLE
  );
  const [listeningPurpose, setListeningPurpose] = useState('command');
  const [pendingTx, setPendingTx] = useState(null);
  const [pendingFollowUp, setPendingFollowUp] = useState(null);
  const [recognizedText, setRecognizedText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: copy.voiceScreen.welcomeAssistant,
    },
  ]);

  const pendingTxRef = useRef(null);
  const pendingFollowUpRef = useRef(null);
  const isSavingRef = useRef(false);
  const conversationStateRef = useRef(CONVERSATION_STATES.IDLE);

  useEffect(() => {
    pendingTxRef.current = pendingTx;
  }, [pendingTx]);

  useEffect(() => {
    pendingFollowUpRef.current = pendingFollowUp;
  }, [pendingFollowUp]);

  useEffect(() => {
    conversationStateRef.current = conversationState;
  }, [conversationState]);

  const { abortListening } = speechRecognition;
  const { cancelSpeech } = speechSynthesis;

  useEffect(() => {
    if (conversationStateRef.current === CONVERSATION_STATES.LISTENING) {
      abortListening?.();
      setConversationState(CONVERSATION_STATES.IDLE);
    }
    cancelSpeech?.();
  }, [language, abortListening, cancelSpeech]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ id: 'welcome', sender: 'assistant', text: copy.voiceScreen.welcomeAssistant }]
        : prev
    );
  }, [copy.voiceScreen.welcomeAssistant]);

  const appendMessage = useCallback((sender, text) => {
    setMessages((prev) => [
      ...prev.slice(-11),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender, text },
    ]);
  }, []);

  const speakResponse = useCallback(
    async (text) => {
      if (!voicePreferences.speakConfirmation || !text) {
        return { spoken: false };
      }
      return speechSynthesis.speak(text, language, voicePreferences.speechRate);
    },
    [
      voicePreferences.speakConfirmation,
      voicePreferences.speechRate,
      speechSynthesis,
      language,
    ]
  );

  const confirmAndSave = useCallback(
    async (txToSave) => {
      if (!txToSave || isSavingRef.current) return;
      if (conversationStateRef.current === CONVERSATION_STATES.SAVING) return;

      const payload = {
        type: txToSave.type,
        amount: txToSave.amount,
        customerName: txToSave.customerName,
        description: txToSave.description || txToSave.notes,
        notes: txToSave.notes || txToSave.description,
        language,
        source: txToSave.source || 'voice',
        clientRequestId: txToSave.clientRequestId || generateTransactionId(),
      };

      const validation = validateTransaction(payload, transactions);
      if (!validation.valid) {
        speechRecognition.abortListening();
        speechSynthesis.cancelSpeech();
        setErrorMessage(validation.message);
        setConversationState(CONVERSATION_STATES.ERROR);
        conversationStateRef.current = CONVERSATION_STATES.ERROR;
        appendMessage('assistant', validation.message);
        await speakResponse(validation.message);
        return;
      }

      isSavingRef.current = true;
      setConversationState(CONVERSATION_STATES.SAVING);
      conversationStateRef.current = CONVERSATION_STATES.SAVING;

      try {
        speechRecognition.abortListening();
        speechSynthesis.cancelSpeech();

        await onSaveTransaction(payload);

        setPendingTx(null);
        pendingTxRef.current = null;
        setPendingFollowUp(null);
        pendingFollowUpRef.current = null;
        setErrorMessage('');
        setSuccessMessage(copy.savedSpeech);
        setConversationState(CONVERSATION_STATES.SUCCESS);
        conversationStateRef.current = CONVERSATION_STATES.SUCCESS;
        appendMessage('assistant', copy.savedSpeech);
        await speakResponse(copy.savedSpeech);
      } catch (err) {
        setErrorMessage(err.message || copy.errors.saveFailed);
        setConversationState(CONVERSATION_STATES.ERROR);
        conversationStateRef.current = CONVERSATION_STATES.ERROR;
      } finally {
        isSavingRef.current = false;
      }
    },
    [
      transactions,
      speechRecognition,
      speechSynthesis,
      onSaveTransaction,
      language,
      appendMessage,
      copy.savedSpeech,
      copy.errors.saveFailed,
      speakResponse,
    ]
  );

  const cancelPending = useCallback(
    async (announce = true) => {
      speechRecognition.abortListening();
      speechSynthesis.cancelSpeech();
      setPendingTx(null);
      pendingTxRef.current = null;
      setPendingFollowUp(null);
      pendingFollowUpRef.current = null;
      setErrorMessage('');
      setSuccessMessage('');
      setConversationState(CONVERSATION_STATES.IDLE);
      conversationStateRef.current = CONVERSATION_STATES.IDLE;

      if (announce) {
        appendMessage('assistant', copy.cancelledSpeech);
        await speakResponse(copy.cancelledSpeech);
      }
    },
    [
      speechRecognition,
      speechSynthesis,
      appendMessage,
      copy.cancelledSpeech,
      speakResponse,
    ]
  );

  const listenForConfirmation = useCallback(() => {
    if (
      !pendingTxRef.current ||
      !speechRecognition.isSupported ||
      !voicePreferences.autoListenConfirm ||
      isSavingRef.current
    ) {
      setConversationState(CONVERSATION_STATES.AWAITING_CONFIRMATION);
      return;
    }

    setListeningPurpose('confirmation');
    setConversationState(CONVERSATION_STATES.LISTENING);

    speechRecognition.startListening({
      lang: language,
      onFinal: async (replyText) => {
        if (!pendingTxRef.current || isSavingRef.current) return;
        setRecognizedText(replyText);
        appendMessage('user', replyText);
        setConversationState(CONVERSATION_STATES.PROCESSING);

        const { intent } = parseConfirmationSpeech(replyText);
        if (intent === 'CONFIRM') {
          await confirmAndSave(pendingTxRef.current);
        } else if (intent === 'CANCEL') {
          await cancelPending(true);
        } else {
          setConversationState(CONVERSATION_STATES.AWAITING_CONFIRMATION);
          appendMessage('assistant', copy.retryConfirmSpeech);
          setErrorMessage(copy.retryConfirmSpeech);
          await speakResponse(copy.retryConfirmSpeech);
        }
      },
      onError: (code) => {
        if (!pendingTxRef.current) return;
        setConversationState(CONVERSATION_STATES.AWAITING_CONFIRMATION);
        if (code && code !== 'no-speech' && code !== 'aborted') {
          setErrorMessage(copy.errors[code] || copy.errors.UNCLEAR_SPEECH);
        }
      },
    });
  }, [
    speechRecognition,
    voicePreferences.autoListenConfirm,
    language,
    appendMessage,
    confirmAndSave,
    cancelPending,
    copy.retryConfirmSpeech,
    copy.errors,
    speakResponse,
  ]);

  const presentConfirmationCard = useCallback(
    async (candidate, source) => {
      const prepared = {
        ...candidate,
        description: candidate.description || candidate.notes,
        clientRequestId: candidate.clientRequestId || generateTransactionId(),
      };

      const preCheck = validateTransaction(prepared, transactions);
      if (!preCheck.valid) {
        setConversationState(CONVERSATION_STATES.ERROR);
        setErrorMessage(preCheck.message);
        appendMessage('assistant', preCheck.message);
        await speakResponse(preCheck.message);
        return;
      }

      setPendingTx(prepared);
      pendingTxRef.current = prepared;
      setPendingFollowUp(null);
      pendingFollowUpRef.current = null;

      // Transition explicitly through PREVIEW before AWAITING_CONFIRMATION
      setConversationState(CONVERSATION_STATES.PREVIEW);
      conversationStateRef.current = CONVERSATION_STATES.PREVIEW;

      const spokenPrompt = copy.confirmPromptSpeech({
        typeLabel: copy.typeLabels[prepared.type],
        amount: prepared.amount,
        customerName: prepared.customerName,
      });

      appendMessage('assistant', spokenPrompt);
      setConversationState(CONVERSATION_STATES.AWAITING_CONFIRMATION);
      conversationStateRef.current = CONVERSATION_STATES.AWAITING_CONFIRMATION;
      await speakResponse(spokenPrompt);

      if (
        pendingTxRef.current &&
        !isSavingRef.current &&
        source === 'voice' &&
        voicePreferences.autoListenConfirm
      ) {
        listenForConfirmation();
      }
    },
    [
      transactions,
      copy,
      appendMessage,
      speakResponse,
      voicePreferences.autoListenConfirm,
      listenForConfirmation,
    ]
  );

  const handleParsedInput = useCallback(
    async (rawText, source = 'voice') => {
      const cleaned = normalizeSpeechText(rawText);
      if (!cleaned) return;

      setRecognizedText(cleaned);
      setErrorMessage('');
      setSuccessMessage('');
      appendMessage('user', cleaned);
      setConversationState(CONVERSATION_STATES.PROCESSING);

      // 1. Check if we are answering a follow-up question (missing customer or missing amount)
      if (pendingFollowUpRef.current) {
        const quickCheck = parseTransactionSpeech(cleaned, language);
        if (quickCheck.intent === INTENTS.CANCEL) {
          await cancelPending(true);
          return;
        }

        const followUp = pendingFollowUpRef.current;
        if (followUp.field === 'customerName') {
          const customerCandidate = cleaned
            .replace(/^(to|for|customer|name is|it is|from)\s+/i, '')
            .replace(/[.,!?]/g, '')
            .trim();
          if (customerCandidate.length >= 2 && !/^\d+$/.test(customerCandidate)) {
            const completed = {
              ...followUp.draft,
              customerName:
                customerCandidate.charAt(0).toUpperCase() +
                customerCandidate.slice(1),
            };
            await presentConfirmationCard(completed, source);
            return;
          }
        } else if (followUp.field === 'amount') {
          const amt = extractAmount(cleaned);
          if (amt && amt > 0) {
            const completed = {
              ...followUp.draft,
              amount: Math.round(amt * 100) / 100,
              notes: `${followUp.draft.notes} (₹${amt})`,
            };
            await presentConfirmationCard(completed, source);
            return;
          }
        }
      }

      // 2. Normal full intent parsing
      const parsed = parseTransactionSpeech(cleaned, language);

      if (parsed.intent === INTENTS.CANCEL) {
        await cancelPending(true);
        return;
      }

      if (parsed.intent === INTENTS.QUERY) {
        const answer = buildQueryAnswer({
          queryType: parsed.queryType,
          language,
          todaySummary,
          weeklySummary,
          monthlySummary,
          overallSummary,
          formatCurrency: formatINR,
        });
        setConversationState(CONVERSATION_STATES.SUCCESS);
        setSuccessMessage(answer);
        appendMessage('assistant', answer);
        await speakResponse(answer);
        return;
      }

      if (!parsed.isValid) {
        // Ask targeted follow-up questions instead of guessing missing amounts or customer names
        if (parsed.reason === 'MISSING_CUSTOMER' && parsed.amount) {
          const draft = {
            type: parsed.type || 'CREDIT',
            amount: parsed.amount,
            customerName: '',
            description: parsed.description || parsed.notes,
            notes: parsed.notes,
            source,
          };
          const followUpObj = { field: 'customerName', draft };
          setPendingFollowUp(followUpObj);
          pendingFollowUpRef.current = followUpObj;

          const question = copy.voiceScreen.followUpCustomer(parsed.amount);
          setConversationState(CONVERSATION_STATES.ERROR);
          setErrorMessage(copy.errors.MISSING_CUSTOMER);
          appendMessage('assistant', question);
          await speakResponse(question);
          return;
        }

        if (parsed.reason === 'MISSING_AMOUNT' && parsed.type) {
          const draft = {
            type: parsed.type,
            amount: null,
            customerName: parsed.customerName || '',
            notes: parsed.notes,
            source,
          };
          const followUpObj = { field: 'amount', draft };
          setPendingFollowUp(followUpObj);
          pendingFollowUpRef.current = followUpObj;

          const question = copy.voiceScreen.followUpAmount(
            copy.typeLabels[parsed.type]
          );
          setConversationState(CONVERSATION_STATES.ERROR);
          setErrorMessage(copy.errors.MISSING_AMOUNT);
          appendMessage('assistant', question);
          await speakResponse(question);
          return;
        }

        const errText = copy.errors[parsed.reason] || copy.errors.UNCLEAR_SPEECH;
        setConversationState(CONVERSATION_STATES.ERROR);
        setErrorMessage(errText);
        appendMessage('assistant', errText);
        await speakResponse(errText);
        return;
      }

      // 3. Valid transaction parsed -> Always ask confirmation before saving
      await presentConfirmationCard(
        {
          type: parsed.type,
          amount: parsed.amount,
          customerName: parsed.customerName,
          description: parsed.description,
          notes: parsed.notes,
          source,
        },
        source
      );
    },
    [
      language,
      todaySummary,
      weeklySummary,
      monthlySummary,
      overallSummary,
      copy,
      appendMessage,
      speakResponse,
      cancelPending,
      presentConfirmationCard,
    ]
  );

  const handleMicClick = () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (conversationState === CONVERSATION_STATES.LISTENING) {
      speechRecognition.stopListening();
      return;
    }

    if (speechSynthesis.isSpeaking) {
      speechSynthesis.cancelSpeech();
      if (pendingTx) {
        setConversationState(CONVERSATION_STATES.AWAITING_CONFIRMATION);
      } else {
        setConversationState(CONVERSATION_STATES.IDLE);
      }
      return;
    }

    if (!speechRecognition.isSupported) {
      setConversationState(CONVERSATION_STATES.ERROR);
      setErrorMessage(copy.errors.unsupported);
      return;
    }

    // If user starts a fresh command while confirmation wasn't pending, clear old preview
    if (!pendingFollowUpRef.current) {
      setPendingTx(null);
      pendingTxRef.current = null;
    }

    setListeningPurpose(
      pendingFollowUpRef.current ? 'followup' : 'command'
    );
    setRecognizedText('');
    setConversationState(CONVERSATION_STATES.LISTENING);

    speechRecognition.startListening({
      lang: language,
      onFinal: (transcript) => {
        handleParsedInput(transcript, 'voice');
      },
      onError: (code) => {
        setConversationState(CONVERSATION_STATES.ERROR);
        const msg = copy.errors[code] || copy.errors.UNCLEAR_SPEECH;
        setErrorMessage(msg);
      },
    });
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const phrase = textInput.trim();
    setTextInput('');
    handleParsedInput(phrase, 'manual');
  };

  const isListeningNow = conversationState === CONVERSATION_STATES.LISTENING;
  const liveSpeechText = speechRecognition.interimTranscript || recognizedText;

  const stateLabel = (() => {
    if (isListeningNow && listeningPurpose === 'confirmation') {
      return copy.voiceScreen.listeningConfirm;
    }
    if (isListeningNow) return copy.voiceScreen.listening;
    if (conversationState === CONVERSATION_STATES.PROCESSING) {
      return copy.voiceScreen.processing;
    }
    if (speechSynthesis.isSpeaking) return copy.voiceScreen.speaking;
    if (conversationState === CONVERSATION_STATES.AWAITING_CONFIRMATION) {
      return copy.voiceScreen.awaitingConfirm;
    }
    if (conversationState === CONVERSATION_STATES.SAVING) {
      return copy.voiceScreen.savingState;
    }
    if (conversationState === CONVERSATION_STATES.SUCCESS) {
      return copy.voiceScreen.successState;
    }
    if (conversationState === CONVERSATION_STATES.ERROR) {
      return copy.voiceScreen.errorState;
    }
    return copy.voiceScreen.tapToSpeak;
  })();

  return (
    <div className="space-y-5">
      {/* Header + Language Selector */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {copy.voiceScreen.title}
          </h2>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {copy.voiceScreen.subtitle}
          </p>
        </div>

        <div
          className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-2xs"
          role="group"
          aria-label="Voice language selector"
        >
          {LANGUAGES.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Center Mic Stage */}
        <section className="flex flex-col items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xs lg:col-span-5">
          <div className="flex w-full items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isListeningNow
                  ? 'bg-rose-50 text-rose-700'
                  : conversationState === CONVERSATION_STATES.PROCESSING ||
                      conversationState === CONVERSATION_STATES.SAVING
                    ? 'bg-amber-50 text-amber-800'
                    : conversationState === CONVERSATION_STATES.SUCCESS
                      ? 'bg-emerald-50 text-emerald-700'
                      : conversationState === CONVERSATION_STATES.ERROR
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-slate-100 text-slate-600'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isListeningNow
                    ? 'animate-ping bg-rose-500'
                    : conversationState === CONVERSATION_STATES.PROCESSING ||
                        conversationState === CONVERSATION_STATES.SAVING
                      ? 'bg-amber-500'
                      : conversationState === CONVERSATION_STATES.SUCCESS
                        ? 'bg-emerald-600'
                        : conversationState === CONVERSATION_STATES.ERROR
                          ? 'bg-rose-600'
                          : 'bg-slate-400'
                }`}
              />
              {stateLabel}
            </span>

            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-slate-500">
              {conversationState}
            </span>
          </div>

          {/* Large Circular Microphone Button */}
          <div className="relative my-8 flex items-center justify-center">
            {isListeningNow && (
              <>
                <span className="animate-pulse-ring absolute h-36 w-36 rounded-full bg-emerald-400/30" />
                <span
                  className="animate-pulse-ring absolute h-32 w-32 rounded-full bg-emerald-500/25"
                  style={{ animationDelay: '0.5s' }}
                />
              </>
            )}
            {speechSynthesis.isSpeaking && (
              <span className="animate-pulse-ring absolute h-36 w-36 rounded-full bg-teal-400/30" />
            )}

            <button
              type="button"
              onClick={handleMicClick}
              disabled={conversationState === CONVERSATION_STATES.SAVING}
              aria-label={stateLabel}
              className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-full shadow-xl transition active:scale-95 disabled:opacity-60 sm:h-32 sm:w-32 ${
                isListeningNow
                  ? 'bg-rose-600 text-white shadow-rose-200 hover:bg-rose-700'
                  : speechSynthesis.isSpeaking
                    ? 'bg-teal-700 text-white shadow-teal-200'
                    : 'bg-emerald-700 text-white shadow-emerald-200 hover:bg-emerald-800'
              }`}
            >
              {conversationState === CONVERSATION_STATES.PROCESSING ||
              conversationState === CONVERSATION_STATES.SAVING ? (
                <Loader2 className="h-12 w-12 animate-spin" />
              ) : speechSynthesis.isSpeaking ? (
                <Volume2 className="h-12 w-12 animate-pulse" />
              ) : (
                <Mic className="h-12 w-12" />
              )}
            </button>
          </div>

          {/* Animated Voice Bars & Stop Speaking / Stop Listening Controls */}
          <div className="mb-3 flex h-8 items-center justify-center gap-1.5">
            {isListeningNow || speechSynthesis.isSpeaking ? (
              [0, 0.14, 0.28, 0.1, 0.24, 0.18].map((delay, idx) => (
                <span
                  key={idx}
                  className={`animate-voice-bar w-1.5 rounded-full ${
                    isListeningNow ? 'bg-emerald-600' : 'bg-teal-600'
                  }`}
                  style={{ animationDelay: `${delay}s` }}
                />
              ))
            ) : (
              <p className="text-xs font-medium text-slate-400">
                {copy.dashboardScreen.talkHint}
              </p>
            )}
          </div>

          <div className="mb-2 flex flex-wrap items-center justify-center gap-3">
            {isListeningNow && (
              <button
                type="button"
                onClick={() => speechRecognition.stopListening()}
                className="text-xs font-bold text-rose-600 underline-offset-2 hover:underline"
              >
                {copy.voiceScreen.stopListening}
              </button>
            )}

            {speechSynthesis.isSpeaking && (
              <button
                type="button"
                onClick={() => speechSynthesis.cancelSpeech()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>{copy.voiceScreen.stopSpeaking}</span>
              </button>
            )}
          </div>

          {/* Recognized Speech Box */}
          {liveSpeechText && (
            <div className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-left">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {copy.voiceScreen.recognizedLabel}
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                “{liveSpeechText}”
              </p>
            </div>
          )}

          {/* Browser Unsupported or Missing Voice Notices */}
          {!speechRecognition.isSupported && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
              <MicOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{copy.errors.unsupported}</span>
            </div>
          )}

          {speechSynthesis.unavailableVoiceLang === language && (
            <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 text-left text-[11px] text-slate-600">
              {copy.voiceScreen.voiceMissingNotice}
            </div>
          )}
        </section>

        {/* Right Column: Conversation + Transaction Preview + Fallback */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          {/* Conversation Interface */}
          <div className="flex flex-col rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {copy.voiceScreen.conversationTitle}
              </h3>
              <button
                type="button"
                onClick={() => onOpenManualModal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <PenLine className="h-3.5 w-3.5 text-emerald-700" />
                <span>{copy.voiceScreen.manualFallback}</span>
              </button>
            </div>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${
                      isUser ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isUser
                          ? 'bg-slate-900 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isUser ? (
                        <User className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                    </div>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                        isUser
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <span
                        className={`mb-0.5 block text-[10px] font-bold uppercase tracking-wider ${
                          isUser ? 'text-emerald-100' : 'text-slate-400'
                        }`}
                      >
                        {isUser
                          ? copy.voiceScreen.youLabel
                          : copy.voiceScreen.assistantLabel}
                      </span>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Success Banner */}
            {successMessage && !pendingTx && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenManualModal(
                      pendingFollowUp?.draft || { notes: recognizedText }
                    )
                  }
                  className="shrink-0 rounded-xl bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                >
                  {copy.voiceScreen.manualFallback}
                </button>
              </div>
            )}
          </div>

          {/* Transaction Preview Card (Never saves without explicit confirmation) */}
          {pendingTx && (
            <div className="rounded-3xl border-2 border-emerald-600/30 bg-white p-5 shadow-md">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {copy.voiceScreen.previewTitle}
                </h3>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    TYPE_BADGE_STYLES[pendingTx.type] || ''
                  }`}
                >
                  {copy.typeLabels[pendingTx.type]}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#F8FAF9] p-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {copy.fields.amount}
                  </span>
                  <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
                    {formatINR(pendingTx.amount)}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {copy.fields.customer}
                  </span>
                  <p className="mt-0.5 truncate text-base font-semibold text-slate-800">
                    {pendingTx.customerName || '—'}
                  </p>
                </div>
                {pendingTx.notes && (
                  <div className="col-span-2 border-t border-slate-200/70 pt-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {copy.fields.notes}
                    </span>
                    <p className="mt-0.5 text-xs text-slate-700">{pendingTx.notes}</p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={conversationState === CONVERSATION_STATES.SAVING}
                  onClick={() => confirmAndSave(pendingTx)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
                >
                  {conversationState === CONVERSATION_STATES.SAVING ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>{copy.voiceScreen.confirmButton}</span>
                </button>

                {speechRecognition.isSupported && (
                  <button
                    type="button"
                    onClick={listenForConfirmation}
                    disabled={
                      isListeningNow ||
                      conversationState === CONVERSATION_STATES.SAVING
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <Mic className="h-4 w-4" />
                    <span>{copy.voiceScreen.replyVoiceButton}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={conversationState === CONVERSATION_STATES.SAVING}
                  onClick={() => {
                    const snapshot = pendingTx;
                    speechRecognition.abortListening();
                    speechSynthesis.cancelSpeech();
                    setPendingTx(null);
                    pendingTxRef.current = null;
                    setConversationState(CONVERSATION_STATES.IDLE);
                    onOpenManualModal(snapshot);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{copy.voiceScreen.editButton}</span>
                </button>

                <button
                  type="button"
                  disabled={conversationState === CONVERSATION_STATES.SAVING}
                  onClick={() => cancelPending(true)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{copy.voiceScreen.cancelButton}</span>
                </button>
              </div>
            </div>
          )}

          {/* Manual Text Fallback */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <label
              htmlFor="voice-text-fallback"
              className="block text-xs font-bold text-slate-600"
            >
              {copy.voiceScreen.textTestLabel}
            </label>
            <form onSubmit={handleTextSubmit} className="mt-2 flex gap-2">
              <input
                id="voice-text-fallback"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={copy.voiceScreen.textTestPlaceholder}
                className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{copy.voiceScreen.textTestSubmit}</span>
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {copy.samples.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => handleParsedInput(phrase, 'manual')}
                  className="rounded-full border border-slate-200 bg-[#F8FAF9] px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  “{phrase}”
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
