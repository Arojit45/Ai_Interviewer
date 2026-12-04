import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

class MockSpeechSynthesisUtterance {
  constructor(text) {
    this.text = text;
    this.rate = 1;
    this.pitch = 1;
    this.lang = 'en-US';
    this.voice = null;
    this.onstart = null;
    this.onend = null;
    this.onerror = null;
  }
}

if (typeof window !== 'undefined') {
  window.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  window.speechSynthesis = {
    speak: vi.fn((utterance) => {
      utterance.onstart?.();
    }),
    cancel: vi.fn(),
    getVoices: vi.fn(() => [{ name: 'Mock English Voice', lang: 'en-US', voiceURI: 'mock-en', localService: true }]),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete window.SpeechRecognition;
  delete window.webkitSpeechRecognition;
  vi.clearAllMocks();
});
