import { useEffect, useState } from 'react';
import { CheckCircle2, Volume2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { useCandidate } from '../../store/useCandidate';
import {
  getAvailableVoices,
  isTtsSupported,
  speakText,
  stopSpeech,
} from '../../services/speech/ttsService';
import { isSttSupported } from '../../services/speech/sttService';

export default function SettingsPage() {
  const { candidateId, updateCandidateId, settings, updateSettings } = useCandidate();
  const [profileInput, setProfileInput] = useState(candidateId);
  const [profileError, setProfileError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');
  const [voices, setVoices] = useState(() => getAvailableVoices());

  const ttsSupported = isTtsSupported();
  const sttSupported = isSttSupported();

  useEffect(() => {
    if (!ttsSupported) return undefined;
    const sync = () => setVoices(getAvailableVoices());
    sync();
    window.speechSynthesis.addEventListener?.('voiceschanged', sync);
    return () => {
      stopSpeech();
      window.speechSynthesis.removeEventListener?.('voiceschanged', sync);
    };
  }, [ttsSupported]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const trimmed = profileInput.trim();
    if (!/^[a-zA-Z0-9._:@-]{1,100}$/.test(trimmed)) {
      setProfileError('Use 1–100 characters (letters, numbers, ., _, :, @, -).');
      return;
    }
    setProfileError('');
    updateCandidateId(trimmed);
    setSavedBanner('Candidate profile updated. Session history refreshed.');
  };

  const handleTestVoice = () => {
    speakText('Hello. Welcome to your technical mock interview. Take your time and explain your reasoning clearly.', {
      rate: settings.speechRate,
      preferredVoiceUri: settings.preferredVoiceUri,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
          Manage your candidate identity header and browser voice preferences.
        </p>
      </header>

      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 p-3.5 rounded-lg bg-[var(--color-success-light)] border border-[var(--color-success)]/20 text-[14px] text-[var(--color-success)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Candidate Identity */}
      <Card>
        <CardHeader>
          <CardTitle>Candidate Profile</CardTitle>
          <CardDescription>
            Sent via the X-Candidate-Id header to isolate your sessions on the backend.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              id="candidate-id-input"
              label="Candidate Identifier"
              value={profileInput}
              onChange={(e) => setProfileInput(e.target.value)}
              error={profileError}
              hint="Switching identifiers changes which candidate sessions are visible."
            />
            <Button type="submit">Save Profile</Button>
          </form>
        </CardContent>
      </Card>

      {/* Voice Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Voice & Speech Preferences</CardTitle>
          <CardDescription>
            Customize Text-to-Speech question playback and inspect browser microphone support.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge tone={ttsSupported ? 'success' : 'warning'}>
              Text-to-Speech: {ttsSupported ? 'Supported' : 'Unavailable'}
            </Badge>
            <Badge tone={sttSupported ? 'success' : 'warning'}>
              Speech-to-Text: {sttSupported ? 'Supported' : 'Manual Fallback Mode'}
            </Badge>
          </div>

          <label className="flex items-center justify-between gap-4 p-3.5 rounded-lg border border-[var(--color-border)] cursor-pointer">
            <div>
              <span className="text-[14px] font-medium text-[var(--color-text-primary)] block">
                Auto-read questions aloud
              </span>
              <span className="text-[12px] text-[var(--color-text-secondary)]">
                Automatically play question audio when advancing to the next question.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoReadQuestions}
              onChange={(e) => updateSettings({ autoReadQuestions: e.target.checked })}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="speech-rate" className="text-[14px] font-medium text-[var(--color-text-primary)]">
                Speaking Speed
              </label>
              <span className="text-[13px] font-semibold text-[var(--color-primary)]">
                {Number(settings.speechRate).toFixed(2)}x
              </span>
            </div>
            <input
              id="speech-rate"
              type="range"
              min="0.75"
              max="1.25"
              step="0.05"
              value={settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}
              className="w-full accent-[var(--color-primary)]"
            />
          </div>

          {voices.length > 0 && (
            <Select
              id="voice-select"
              label="Preferred Voice"
              value={settings.preferredVoiceUri}
              onChange={(e) => updateSettings({ preferredVoiceUri: e.target.value })}
            >
              <option value="">Automatic (Default English Voice)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </Select>
          )}

          <Button variant="secondary" onClick={handleTestVoice} disabled={!ttsSupported}>
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Test Voice Playback
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
