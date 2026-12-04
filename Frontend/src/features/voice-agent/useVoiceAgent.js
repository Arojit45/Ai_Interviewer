import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { VOICE_STATES } from '../../constants/interview';
import {
  getAvailableVoices,
  isTtsSupported,
  speakText,
  stopSpeech,
} from '../../services/speech/ttsService';
import {
  isSttSupported,
  startRecognition,
  stopActiveRecognition,
} from '../../services/speech/sttService';
import { initialVoiceMachineState, voiceStateReducer } from './voiceStateMachine';

export function useVoiceAgent({
  transcript,
  onAppendTranscript,
  autoRead = true,
  speechRate = 1.0,
  preferredVoiceUri = '',
}) {
  const [machine, dispatch] = useReducer(voiceStateReducer, initialVoiceMachineState);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voices, setVoices] = useState(() => getAvailableVoices());
  const [listeningSeconds, setListeningSeconds] = useState(0);

  const ttsSupported = isTtsSupported();
  const sttSupported = isSttSupported();

  const stopTtsRef = useRef(null);
  const stopSttRef = useRef(null);
  const transcriptRef = useRef(transcript);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (!ttsSupported) return undefined;
    const syncVoices = () => setVoices(getAvailableVoices());
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [ttsSupported]);

  useEffect(() => {
    if (machine.status !== VOICE_STATES.LISTENING) {
      return undefined;
    }
    const interval = window.setInterval(() => {
      setListeningSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [machine.status]);

  const stopAllAudio = useCallback(() => {
    if (stopTtsRef.current) {
      stopTtsRef.current();
      stopTtsRef.current = null;
    } else {
      stopSpeech();
    }
    if (stopSttRef.current) {
      stopSttRef.current();
      stopSttRef.current = null;
    } else {
      stopActiveRecognition();
    }
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  const speakQuestion = useCallback(
    (questionText) => {
      if (!questionText) return;
      // Stop STT before starting TTS
      if (stopSttRef.current) {
        stopSttRef.current();
        stopSttRef.current = null;
      } else {
        stopActiveRecognition();
      }
      setInterimTranscript('');

      if (!ttsSupported) {
        dispatch({
          type: 'ERROR',
          message: 'Text-to-Speech is unavailable in this browser. You can read the question directly.',
        });
        return;
      }

      dispatch({ type: 'START_SPEAKING' });
      stopTtsRef.current = speakText(questionText, {
        rate: speechRate,
        preferredVoiceUri,
        onEnd: () => {
          stopTtsRef.current = null;
          dispatch({
            type: 'FINISH_SPEAKING',
            hasTranscript: Boolean((transcriptRef.current || '').trim()),
          });
        },
        onError: (message) => {
          stopTtsRef.current = null;
          dispatch({ type: 'ERROR', message });
        },
      });
    },
    [ttsSupported, speechRate, preferredVoiceUri]
  );

  const stopSpeaking = useCallback(() => {
    if (stopTtsRef.current) {
      stopTtsRef.current();
      stopTtsRef.current = null;
    } else {
      stopSpeech();
    }
    dispatch({
      type: 'FINISH_SPEAKING',
      hasTranscript: Boolean((transcriptRef.current || '').trim()),
    });
  }, []);

  const startListening = useCallback(() => {
    if (machine.status === VOICE_STATES.PROCESSING || machine.status === VOICE_STATES.LISTENING) {
      return;
    }

    // Stop TTS before starting STT
    if (stopTtsRef.current) {
      stopTtsRef.current();
      stopTtsRef.current = null;
    } else {
      stopSpeech();
    }

    if (!sttSupported) {
      dispatch({
        type: 'ERROR',
        message: 'Speech recognition is not supported in this browser. Type your answer manually below.',
      });
      return;
    }

    setInterimTranscript('');
    dispatch({ type: 'START_LISTENING' });

    stopSttRef.current = startRecognition({
      onInterim: (interim) => {
        setInterimTranscript(interim);
      },
      onFinalChunk: (chunk) => {
        setInterimTranscript('');
        onAppendTranscript?.(chunk);
      },
      onError: (err) => {
        stopSttRef.current = null;
        setInterimTranscript('');
        dispatch({
          type: 'ERROR',
          message: err.message,
          permissionDenied: err.permissionDenied,
        });
      },
      onEnd: ({ intentionallyStopped }) => {
        stopSttRef.current = null;
        setInterimTranscript('');
        if (!intentionallyStopped) {
          dispatch({
            type: 'STOP_LISTENING',
            hasTranscript: Boolean((transcriptRef.current || '').trim()),
          });
        }
      },
    });
  }, [machine.status, sttSupported, onAppendTranscript]);

  const stopListening = useCallback(() => {
    if (stopSttRef.current) {
      stopSttRef.current();
      stopSttRef.current = null;
    } else {
      stopActiveRecognition();
    }
    setInterimTranscript('');
    dispatch({
      type: 'STOP_LISTENING',
      hasTranscript: Boolean((transcriptRef.current || '').trim()),
    });
  }, []);

  const markManualEdit = useCallback((value) => {
    dispatch({
      type: 'ENTER_REVIEWING',
      hasTranscript: Boolean((value || '').trim()),
    });
  }, []);

  const beginProcessing = useCallback(() => {
    dispatch({ type: 'BEGIN_PROCESSING' });
  }, []);

  const resetForQuestion = useCallback(
    (questionText, { hasExistingDraft = false } = {}) => {
      stopAllAudio();
      setListeningSeconds(0);
      dispatch({ type: 'RESET' });
      if (hasExistingDraft) {
        dispatch({ type: 'ENTER_REVIEWING', hasTranscript: true });
      } else if (autoRead && ttsSupported && questionText) {
        speakQuestion(questionText);
      }
    },
    [stopAllAudio, autoRead, ttsSupported, speakQuestion]
  );

  const markCompleted = useCallback(() => {
    stopAllAudio();
    dispatch({ type: 'COMPLETE_INTERVIEW' });
  }, [stopAllAudio]);

  const clearError = useCallback(() => {
    dispatch({
      type: 'CLEAR_ERROR',
      hasTranscript: Boolean((transcriptRef.current || '').trim()),
    });
  }, []);

  return {
    voiceState: machine.status,
    voiceError: machine.error,
    permissionDenied: machine.permissionDenied,
    ttsSupported,
    sttSupported,
    voices,
    interimTranscript,
    listeningSeconds,
    setListeningSeconds,
    speakQuestion,
    stopSpeaking,
    startListening,
    stopListening,
    stopAllAudio,
    markManualEdit,
    beginProcessing,
    resetForQuestion,
    markCompleted,
    clearError,
  };
}
