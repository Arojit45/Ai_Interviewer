import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, Phone, Settings, ShieldCheck, User, Volume2 } from 'lucide-react';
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
    <div className="space-y-6 max-w-4xl">
      <header className="flex items-start gap-3.5">
        <div className="mt-0.5 h-11 w-11 rounded-2xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0 border border-[var(--color-primary)]/15">
          <Settings className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
            Settings
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
            View your authenticated account profile and configure browser voice preferences.
          </p>
        </div>
      </header>

      {/* Account Information */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Your sessions, transcripts, and reports are isolated to this authenticated account.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
            <div className="p-4 rounded-xl bg-[var(--color-surface-secondary)]/60 border border-[var(--color-border)]/80">
              <dt className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                <User className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                User Name
              </dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-1 truncate">
                {user?.username || '—'}
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-[var(--color-surface-secondary)]/60 border border-[var(--color-border)]/80">
              <dt className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                <Mail className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                Email
              </dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-1 truncate">
                {user?.email || '—'}
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-[var(--color-surface-secondary)]/60 border border-[var(--color-border)]/80">
              <dt className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-text-secondary)]">
                <Phone className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                Phone Number
              </dt>
              <dd className="font-semibold text-[var(--color-text-primary)] mt-1 truncate">
                {user?.phoneNumber || '—'}
              </dd>
            </div>
          </dl>

          <Button
            variant="dangerOutline"
            className="rounded-full"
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
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Voice & Speech Preferences</CardTitle>
              <CardDescription>
                Customize Text-to-Speech question playback and inspect browser microphone support.
              </CardDescription>
            </div>
          </div>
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

          <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[var(--color-surface-secondary)]/45 border border-[var(--color-border)] cursor-pointer hover:border-[var(--color-border-strong)] transition-colors">
            <div>
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)] block">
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
              className="h-4 w-4 accent-[var(--color-primary)] cursor-pointer"
            />
          </label>

          <div className="p-4 rounded-xl bg-[var(--color-surface-secondary)]/45 border border-[var(--color-border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="speech-rate" className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                Speaking Speed
              </label>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--color-primary-light)] text-[13px] font-bold text-[var(--color-primary)]">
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
              className="w-full accent-[var(--color-primary)] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-medium text-[var(--color-text-muted)]">
              <span>0.75x Slower</span>
              <span>1.00x Natural</span>
              <span>1.25x Faster</span>
            </div>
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

          <Button
            variant="secondary"
            className="rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] border-[var(--color-primary)]/15 hover:bg-[#E2E5FE]"
            onClick={handleTestVoice}
            disabled={!ttsSupported}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Test Voice Playback
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
