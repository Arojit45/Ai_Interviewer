let activeRecognition = null;

export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSttSupported() {
  return Boolean(getSpeechRecognitionConstructor());
}

function mapSpeechError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        permissionDenied: true,
        recoverable: true,
        message: 'Microphone permission was denied. Allow microphone access in your browser or type your answer manually below.',
      };
    case 'audio-capture':
      return {
        permissionDenied: false,
        recoverable: true,
        message: 'No working microphone was found. Check your audio input device or type your answer manually.',
      };
    case 'network':
      return {
        permissionDenied: false,
        recoverable: true,
        message: 'Speech recognition encountered a network interruption. Your captured transcript is preserved.',
      };
    case 'no-speech':
      return {
        permissionDenied: false,
        recoverable: true,
        isNoSpeech: true,
        message: 'No speech detected. Speak closer to the microphone or type your answer manually.',
      };
    default:
      return {
        permissionDenied: false,
        recoverable: true,
        message: 'Voice transcription stopped unexpectedly. Your transcript is preserved and you can edit or retry.',
      };
  }
}

export function stopActiveRecognition() {
  if (!activeRecognition) return;
  const instance = activeRecognition;
  activeRecognition = null;
  try {
    instance.onstart = null;
    instance.onresult = null;
    instance.onerror = null;
    instance.onend = null;
    instance.stop();
  } catch {
    try {
      instance.abort();
    } catch {
      // Ignore abort errors
    }
  }
}

export function startRecognition({
  lang = 'en-US',
  onStart,
  onInterim,
  onFinalChunk,
  onError,
  onEnd,
} = {}) {
  const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
  if (!SpeechRecognitionCtor) {
    onError?.({
      permissionDenied: false,
      recoverable: false,
      message: 'Speech recognition is not supported in this browser. Please type your answer manually.',
    });
    return () => {};
  }

  // Prevent duplicate recognition instances
  stopActiveRecognition();

  const recognition = new SpeechRecognitionCtor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.lang = lang;

  let intentionallyStopped = false;
  let processedResultCount = 0;

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    let interim = '';
    const finalChunks = [];

    for (let i = event.resultIndex || 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcriptPiece = result?.[0]?.transcript || '';
      if (result.isFinal) {
        if (i >= processedResultCount && transcriptPiece.trim()) {
          finalChunks.push(transcriptPiece.trim());
          processedResultCount = i + 1;
        }
      } else {
        interim += transcriptPiece;
      }
    }

    onInterim?.(interim.trim());
    if (finalChunks.length > 0) {
      onFinalChunk?.(finalChunks.join(' '));
    }
  };

  recognition.onerror = (event) => {
    if (intentionallyStopped || event?.error === 'aborted') {
      return;
    }
    const mapped = mapSpeechError(event?.error);
    onError?.(mapped);
  };

  recognition.onend = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    onEnd?.({ intentionallyStopped });
  };

  activeRecognition = recognition;
  try {
    recognition.start();
  } catch {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    onError?.({
      permissionDenied: false,
      recoverable: true,
      message: 'Could not start microphone transcription. You can retry or type your answer manually.',
    });
  }

  return () => {
    intentionallyStopped = true;
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    try {
      recognition.stop();
    } catch {
      try {
        recognition.abort();
      } catch {
        // Ignore cleanup errors
      }
    }
  };
}
