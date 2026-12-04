import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  Mic,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Dialog } from '../../components/ui/Dialog';
import { BrandLogo } from '../../components/common/BrandLogo';
import { AiCoachAvatar } from '../../components/common/AiCoachAvatar';
import { useCandidate } from '../../store/useCandidate';

const HOW_IT_WORKS = [
  {
    icon: Settings,
    title: '1. Configure Your Interview',
    description: 'Select role, topics, and difficulty',
  },
  {
    icon: Mic,
    title: '2. Speak & Answer',
    description: 'Use voice or type your response',
  },
  {
    icon: Brain,
    title: '3. Get Evaluated',
    description: 'Receive detailed AI feedback',
  },
  {
    icon: BarChart3,
    title: '4. View Report',
    description: 'Track your progress and improvement tips',
  },
];

const BENEFITS = [
  {
    icon: Volume2,
    title: 'Natural Voice Practice',
    description:
      'Questions are read aloud with browser Text-to-Speech while Speech-to-Text captures your spoken response cleanly.',
  },
  {
    icon: Layers,
    title: '9 Core Engineering Tracks',
    description:
      'Mix Java, Spring Boot, React, JavaScript, SQL, DSA, System Design, Behavioral, and HR questions in one session.',
  },
  {
    icon: ShieldCheck,
    title: '5-Axis Rubric Scoring',
    description:
      'Every answer is scored on Technical Accuracy (30%), Depth (20%), Relevance (20%), Clarity (15%), and Communication (15%).',
  },
];

const FAQS = [
  {
    q: 'Do I need a microphone to practice?',
    a: 'A microphone lets you practice full spoken interviews with Speech-to-Text, and you can always review, edit, or type answers manually if a microphone is unavailable.',
  },
  {
    q: 'How are my answers evaluated?',
    a: 'Your submitted transcript is evaluated automatically against question-specific criteria and a 5-part rubric covering accuracy, depth, relevance, clarity, and communication.',
  },
  {
    q: 'Can I revisit my previous interviews and reports?',
    a: 'Yes. Every session, transcript, and final performance report is persisted to your private account history so you can track progress over time.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useCandidate();
  const [demoOpen, setDemoOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen ambient-lavender-bg text-[var(--color-text-primary)] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[var(--color-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="AI Mock Interview Home">
            <BrandLogo />
          </Link>

          <nav aria-label="Landing sections" className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[var(--color-text-secondary)]">
            <a href="#features" className="hover:text-[var(--color-primary)] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--color-primary)] transition-colors">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-[var(--color-primary)] transition-colors">
              Benefits
            </a>
            <a href="#faq" className="hover:text-[var(--color-primary)] transition-colors">
              FAQ
            </a>
          </nav>

          <nav aria-label="Authentication actions" className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <span className="hidden lg:inline text-[13px] text-[var(--color-text-secondary)] mr-1">
                  Hi, <strong className="text-[var(--color-text-primary)]">{user?.username}</strong>
                </span>
                <Button variant="ghost" size="sm" pill onClick={logout}>
                  Log Out
                </Button>
                <Button size="sm" pill onClick={() => navigate('/dashboard')}>
                  Dashboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" pill onClick={() => navigate('/login')}>
                  Log In
                </Button>
                <Button size="sm" pill onClick={() => navigate('/signup')}>
                  Sign Up
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--color-primary-light)] border border-[#D7DCFA] text-[13px] font-semibold text-[var(--color-primary)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Your AI Interview Coach</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-[36px] sm:text-[48px] font-bold tracking-tight text-[var(--color-text-primary)] leading-[1.12]">
                  Ace Your Next Interview with{' '}
                  <span className="text-[var(--color-primary)]">AI</span>
                </h1>
                <p className="text-[20px] sm:text-[23px] font-semibold text-[var(--color-text-primary)]">
                  Practice. Improve.{' '}
                  <span className="text-[var(--color-primary)]">Succeed.</span>
                </p>
              </div>

              <p className="text-[15px] sm:text-[16px] text-[var(--color-text-secondary)] leading-relaxed max-w-xl">
                Experience a realistic AI-powered mock interview with a voice interviewer. Get
                structured rubric feedback, detailed evaluation breakdown, and personalized tips to
                boost your confidence.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Button
                  size="lg"
                  pill
                  onClick={() => navigate(isAuthenticated ? '/setup' : '/signup')}
                >
                  Start Free Interview
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  pill
                  onClick={() => setDemoOpen(true)}
                >
                  <Play className="h-4 w-4 text-[var(--color-primary)] fill-[var(--color-primary)]" aria-hidden="true" />
                  Watch Demo
                </Button>
              </div>

              {/* Trust / Capability Strip */}
              <div className="pt-4 grid grid-cols-3 gap-4 max-w-md">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="text-[14px] font-bold text-[var(--color-text-primary)] block leading-tight">
                      9 Tracks
                    </span>
                    <span className="text-[12px] text-[var(--color-text-secondary)]">Core Topics</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-[var(--color-warning-light)] text-[var(--color-warning)] flex items-center justify-center shrink-0">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="text-[14px] font-bold text-[var(--color-text-primary)] block leading-tight">
                      5-Axis
                    </span>
                    <span className="text-[12px] text-[var(--color-text-secondary)]">Rubric Score</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-[var(--color-success-light)] text-[var(--color-success)] flex items-center justify-center shrink-0">
                    <Zap className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="text-[14px] font-bold text-[var(--color-text-primary)] block leading-tight">
                      Instant
                    </span>
                    <span className="text-[12px] text-[var(--color-text-secondary)]">Feedback</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-6">
              <div className="relative">
                <div
                  className="hidden sm:block absolute -inset-3 rounded-3xl bg-gradient-to-br from-[#5B4FE9]/15 via-[#8B7FF8]/10 to-transparent blur-xl"
                  aria-hidden="true"
                />
                <div className="relative rounded-2xl bg-[var(--color-surface)] border border-[#DCE1F7] shadow-[0_20px_50px_-15px_rgba(79,70,229,0.18)] overflow-hidden lg:-rotate-1">
                  {/* Preview Top Bar */}
                  <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between gap-2 bg-[#FBFCFF]">
                    <BrandLogo showSubtitle={false} size="sm" />
                    <div className="hidden sm:flex items-center gap-2">
                      <span className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                        Question 1 / 10
                      </span>
                      <div className="w-16 h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                        <div className="h-full w-1/4 rounded-full bg-[var(--color-primary)]" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-text-secondary)] tabular-nums">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        00:12:34
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[var(--color-danger)] text-white text-[11px] font-semibold">
                        End
                      </span>
                    </div>
                  </div>

                  {/* Preview Body */}
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-gradient-to-b from-white to-[#F9FAFF]">
                    {/* AI Coach Side */}
                    <div className="sm:col-span-5 p-4 rounded-xl bg-[var(--color-surface-secondary)]/70 border border-[var(--color-border)] flex flex-col items-center text-center gap-3">
                      <AiCoachAvatar size="lg" isSpeaking />
                      <div className="flex items-center gap-1 h-5" aria-hidden="true">
                        {[10, 18, 12, 20, 14, 19, 11, 16, 9].map((h, i) => (
                          <span
                            key={i}
                            className="w-1 rounded-full bg-[var(--color-primary)]/75"
                            style={{ height: `${h}px` }}
                          />
                        ))}
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                          AI Interviewer
                        </p>
                        <p className="text-[12px] text-[var(--color-text-secondary)]">
                          is speaking...
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-7 w-7 rounded-full bg-white border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary)]">
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="h-7 w-7 rounded-full bg-white border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)]">
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>

                    {/* Question & Mic Side */}
                    <div className="sm:col-span-7 flex flex-col items-center text-center gap-4 p-3 rounded-xl bg-white border border-[var(--color-border)]">
                      <Badge tone="primary">Java · Medium</Badge>
                      <p className="text-[16px] sm:text-[17px] font-semibold text-[var(--color-text-primary)] leading-snug">
                        How does Spring Security process an incoming HTTP request?
                      </p>
                      <p className="text-[12px] text-[var(--color-text-secondary)]">
                        Take your time to think and respond...
                      </p>

                      {/* Concentric Mic Visual */}
                      <div className="relative py-2 flex flex-col items-center gap-2">
                        <div className="h-20 w-20 rounded-full bg-[#EFF1FE] flex items-center justify-center">
                          <div className="h-14 w-14 rounded-full bg-gradient-to-br from-[#5B4FE9] to-[#7465F5] text-white flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(91,79,233,0.5)]">
                            <Mic className="h-6 w-6" aria-hidden="true" />
                          </div>
                        </div>
                        <span className="text-[12px] font-semibold text-[var(--color-primary)]">
                          Tap to Speak
                        </span>
                      </div>

                      <div className="w-full flex justify-end">
                        <span className="px-3 py-1 rounded-full bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-[11px] font-medium text-[var(--color-text-secondary)]">
                          Skip Question »
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-9 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[0_8px_30px_-12px_rgba(91,79,233,0.12)] p-6 sm:p-8 relative">
              <div className="text-center mb-6">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[var(--color-primary-light)] text-[12px] font-semibold text-[var(--color-primary)] mb-2">
                  How It Works
                </span>
                <h2 className="text-[22px] sm:text-[26px] font-bold text-[var(--color-text-primary)]">
                  Your Complete AI Interview Experience
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                {HOW_IT_WORKS.map(({ icon: Icon, title, description }, index) => (
                  <div key={title} className="relative flex items-stretch">
                    <div className="flex-1 p-4 rounded-xl bg-[var(--color-surface-secondary)]/75 border border-[var(--color-border)] text-center flex flex-col items-center gap-2.5">
                      <div className="h-10 w-10 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {title}
                      </h3>
                      <p className="text-[12px] text-[var(--color-text-secondary)] leading-relaxed">
                        {description}
                      </p>
                    </div>
                    {index < HOW_IT_WORKS.length - 1 && (
                      <ArrowRight
                        className="hidden lg:block h-4 w-4 text-[var(--color-text-muted)] self-center -mr-3 ml-1 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Highlight Card matching bottom-right quote card */}
            <div className="lg:col-span-3 rounded-2xl bg-gradient-to-br from-[#F4F5FE] to-white border border-[var(--color-border)] shadow-[0_8px_30px_-12px_rgba(91,79,233,0.12)] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <span className="text-[28px] font-serif leading-none text-[var(--color-primary)] block">
                  “
                </span>
                <p className="text-[16px] font-semibold text-[var(--color-text-primary)] leading-snug">
                  Calm voice practice paired with structured AI scoring makes every prep session
                  focused and measurable.
                </p>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-[var(--color-border)]">
                <div className="h-10 w-10 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center font-bold text-[13px]">
                  AI
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                    Built for Candidates
                  </p>
                  <p className="text-[12px] text-[var(--color-text-secondary)]">
                    30–40 min comfortable sessions
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features & Benefits */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div id="benefits" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[0_4px_20px_-8px_rgba(91,79,233,0.08)] space-y-3"
              >
                <div className="h-10 w-10 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {title}
                </h2>
                <p className="text-[14px] text-[var(--color-text-secondary)] leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="text-center mb-6">
            <h2 className="text-[22px] font-bold text-[var(--color-text-primary)]">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-[15px] text-[var(--color-text-primary)] cursor-pointer hover:bg-[var(--color-surface-secondary)]/50 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[var(--color-text-secondary)] transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[14px] text-[var(--color-text-secondary)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Bottom Trust Footer */}
      <footer className="border-t border-[var(--color-border)] bg-white/80 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-[var(--color-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            Secure Candidate Accounts
          </span>
          <span>•</span>
          <span>AI-Powered Evaluation</span>
          <span>•</span>
          <span>Built for Your Success</span>
        </div>
      </footer>

      {/* Watch Demo Modal */}
      <Dialog
        open={demoOpen}
        title="How a Mock Interview Session Works"
        description="A quick walkthrough of the live interview room and AI evaluation pipeline."
        confirmLabel={isAuthenticated ? 'Start Interview Now' : 'Create Free Account'}
        cancelLabel="Close"
        onClose={() => setDemoOpen(false)}
        onConfirm={() => {
          setDemoOpen(false);
          navigate(isAuthenticated ? '/setup' : '/signup');
        }}
      >
        <ol className="space-y-2.5 text-[13px] text-[var(--color-text-secondary)] list-decimal pl-5">
          <li>Select your target role, topics, difficulty, and question count.</li>
          <li>The AI Interviewer reads each question aloud via browser Text-to-Speech.</li>
          <li>Record your spoken response with your microphone or edit/type the transcript.</li>
          <li>Submit your answer and receive a structured performance report with actionable feedback.</li>
        </ol>
      </Dialog>
    </div>
  );
}
