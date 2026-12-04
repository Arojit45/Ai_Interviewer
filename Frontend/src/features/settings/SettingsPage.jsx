import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Volume2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Select } from '../../components/ui/Input';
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
  const navigate = useNavigate();
  const { user, logout, settings, updateSettings } = useCandidate();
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

  const handleTestVoice = () => {
    speakText(
      'Hello. Welcome to your technical mock interview. Take your time and explain your reasoning clearly.',
      {
        rate: settings.speechRate,
        preferredVoiceUri: settings.preferredVoiceUri,
      }
    );
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
          View your authenticated account profile and configure browser voice preferences.
        </p>
      </header>

      {/* Account Information */}
      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
          <CardDescription>
            Your sessions, transcripts, and reports are isolated to this authenticated account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
            <div className="p-3.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
              <dt className="text-[12px] text-[var(--color-text-secondary)]">User Name</dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-0.5">
                {user?.username || '—'}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
              <dt className="text-[12px] text-[var(--color-text-secondary)]">Email</dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-0.5">
                {user?.email || '—'}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
              <dt className="text-[12px] text-[var(--color-text-secondary)]">Phone Number</dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-0.5">
                {user?.phoneNumber || '—'}
              </dd>
            </div>
          </dl>

          <Button
            variant="dangerOutline"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log Out
          </Button>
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
