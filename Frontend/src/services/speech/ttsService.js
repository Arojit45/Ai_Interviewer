export function isTtsSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getAvailableVoices() {
  if (!isTtsSupported()) return [];
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.filter((v) => v && v.name);
  } catch {
    return [];
  }
}

export function selectPreferredVoice(voices, preferredVoiceUri) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  if (preferredVoiceUri) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceUri);
    if (exact) return exact;
  }
  const englishLocal = voices.find(
    (v) => v.lang && v.lang.toLowerCase().startsWith('en') && v.localService
  );
  if (englishLocal) return englishLocal;
  const anyEnglish = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
  return anyEnglish || voices[0];
}

export function stopSpeech() {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser synthesis cancel errors
  }
}

export function speakText(text, { rate = 1.0, preferredVoiceUri = '', onStart, onEnd, onError } = {}) {
  if (!isTtsSupported()) {
    onError?.('Text-to-Speech is not supported in this browser.');
    return () => {};
  }

  const trimmed = (text || '').trim();
  if (!trimmed) {
    onEnd?.();
    return () => {};
  }

  let cancelledByCaller = false;
  stopSpeech();

  const utterance = new window.SpeechSynthesisUtterance(trimmed);
  utterance.rate = Math.max(0.7, Math.min(1.4, Number(rate) || 1.0));
  utterance.pitch = 1.0;

  const voices = getAvailableVoices();
  const chosenVoice = selectPreferredVoice(voices, preferredVoiceUri);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice.lang;
  } else {
    utterance.lang = 'en-US';
  }

  utterance.onstart = () => {
    if (!cancelledByCaller) {
      onStart?.();
    }
  };

  utterance.onend = () => {
    if (!cancelledByCaller) {
      onEnd?.();
    }
  };

  utterance.onerror = (event) => {
    if (cancelledByCaller) return;
    const code = event?.error || '';
    if (code === 'interrupted' || code === 'canceled') {
      onEnd?.();
      return;
    }
    onError?.('Unable to play question audio in this browser.');
  };

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    onError?.('Speech synthesis failed to start.');
  }

  return () => {
    cancelledByCaller = true;
    utterance.onstart = null;
    utterance.onend = null;
    utterance.onerror = null;
    stopSpeech();
  };
}
