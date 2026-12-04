import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  History,
  LayoutDashboard,
  Menu,
  Mic,
  PlayCircle,
  Settings,
  User,
  X,
} from 'lucide-react';
import { cn } from '../../utils/formatters';
import { useCandidate } from '../../store/useCandidate';
import { getActiveSessionId } from '../../store/sessionRecovery';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/setup', label: 'Start Interview', icon: PlayCircle },
  { to: '/history', label: 'Interview History', icon: History },
  { to: '/performance', label: 'Performance', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { candidateId } = useCandidate();
  const navigate = useNavigate();
  const activeSessionId = getActiveSessionId();

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Main navigation" className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[14px] font-medium transition-colors duration-150',
              isActive
                ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--color-surface)] border-r border-[var(--color-border)]">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-[var(--color-border)]">
          <div className="h-8 w-8 rounded-lg bg-[var(--color-primary)] text-white flex items-center justify-center shrink-0">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <span className="text-[15px] font-semibold tracking-tight text-[var(--color-text-primary)] block leading-none">
              PrepVoice
            </span>
            <span className="text-[11px] text-[var(--color-text-secondary)]">
              AI Interview Studio
            </span>
          </div>
        </div>

        <div className="flex-1 px-3 py-5 overflow-y-auto">{renderNavLinks()}</div>

        {activeSessionId && (
          <div className="mx-3 mb-3 p-3 rounded-lg bg-[var(--color-primary-light)] border border-[var(--color-primary)]/20">
            <p className="text-[12px] font-medium text-[var(--color-primary)]">
              Active session found
            </p>
            <Button
              size="sm"
              className="mt-2 w-full"
              onClick={() => navigate(`/interview/${activeSessionId}`)}
            >
              Resume Interview
            </Button>
          </div>
        )}

        <div className="p-4 border-t border-[var(--color-border)] flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-[var(--color-surface-secondary)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] shrink-0">
            <User className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-[var(--color-text-primary)] truncate">
              {candidateId}
            </p>
            <p className="text-[12px] text-[var(--color-text-secondary)]">Candidate Profile</p>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[var(--color-primary)] text-white flex items-center justify-center">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">PrepVoice</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          className="p-2 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-20 bg-[#172033]/30" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="bg-[var(--color-surface)] border-b border-[var(--color-border)] p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavLinks(() => setMobileMenuOpen(false))}
            {activeSessionId && (
              <Button
                className="w-full"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(`/interview/${activeSessionId}`);
                }}
              >
                Resume Active Interview
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
