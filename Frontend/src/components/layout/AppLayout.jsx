import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Settings,
  Trophy,
  X,
} from 'lucide-react';
import { cn } from '../../utils/formatters';
import { useCandidate } from '../../store/useCandidate';
import { getActiveSessionId } from '../../store/sessionRecovery';
import { BrandLogo } from '../common/BrandLogo';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/setup', label: 'Start Interview', icon: PlayCircle },
  { to: '/history', label: 'Interview History', icon: History },
  { to: '/performance', label: 'Performance', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function getInitials(username, email) {
  const source = (username || email || 'C').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useCandidate();
  const navigate = useNavigate();
  const activeSessionId = getActiveSessionId();
  const initials = getInitials(user?.username, user?.email);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Main navigation" className="space-y-1.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-150',
              isActive
                ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-[inset_0_0_0_1px_rgba(91,79,233,0.12)]'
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
    <div className="min-h-screen ambient-lavender-bg text-[var(--color-text-primary)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--color-surface)]/95 backdrop-blur-xs border-r border-[var(--color-border)]">
        <div className="px-5 h-16 flex items-center border-b border-[var(--color-border)]/70">
          <BrandLogo />
        </div>

        <div className="flex-1 px-3 py-5 overflow-y-auto flex flex-col justify-between gap-4">
          <div>{renderNavLinks()}</div>

          <div className="space-y-3">
            {activeSessionId && (
              <div className="p-3.5 rounded-xl bg-[var(--color-primary-light)] border border-[var(--color-primary)]/20">
                <p className="text-[12px] font-semibold text-[var(--color-primary)]">
                  Active session in progress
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

            {/* Sidebar quick-launch promo card */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7868F6] via-[#5B4FE9] to-[#4A3ED6] p-4 text-white shadow-[0_10px_24px_-10px_rgba(91,79,233,0.55)]">
              <div
                className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/15 blur-md"
                aria-hidden="true"
              />
              <div className="mx-auto mb-2.5 h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center">
                <Trophy className="h-4 w-4 text-amber-200" aria-hidden="true" />
              </div>
              <p className="text-center text-[13px] font-semibold leading-snug">
                Sharpen Your Skills
              </p>
              <p className="text-center text-[12px] text-white/85 mt-0.5">
                Get Interview Ready!
              </p>
              <button
                type="button"
                onClick={() => navigate('/setup')}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-[var(--color-primary)] hover:bg-[#F5F7FF] transition-colors cursor-pointer shadow-xs"
              >
                Start New Interview
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--color-border)]/80 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-[var(--color-primary-light)] border border-[var(--color-primary)]/20 flex items-center justify-center text-[12px] font-bold text-[var(--color-primary)] shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[var(--color-text-primary)] truncate">
                {user?.username || 'Candidate'}
              </p>
              <p className="text-[12px] text-[var(--color-text-secondary)] truncate">
                {user?.email || 'Authenticated'}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[var(--color-surface)]/95 backdrop-blur-xs border-b border-[var(--color-border)] px-4 flex items-center justify-between">
        <BrandLogo showSubtitle={false} size="sm" />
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
        <div
          className="lg:hidden fixed inset-0 top-14 z-20 bg-[#172033]/30"
          onClick={() => setMobileMenuOpen(false)}
        >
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
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log Out
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
