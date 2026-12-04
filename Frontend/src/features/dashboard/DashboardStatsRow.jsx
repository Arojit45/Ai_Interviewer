import { Clock, Play, Star, Trophy } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';

function MiniWave({ stroke, gradientId, stopColor, pathD, areaD }) {
  return (
    <svg
      viewBox="0 0 120 34"
      className="pointer-events-none absolute right-2 bottom-0 h-11 w-28 opacity-85"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stopColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stopColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path d={pathD} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function DashboardStatsRow({
  completedCount,
  averageScore,
  totalSessions,
  bestScore,
  scoreDelta,
}) {
  const stats = [
    {
      label: 'Interviews Completed',
      value: String(completedCount),
      meta: totalSessions > 0 ? `${completedCount} of ${totalSessions} finished` : null,
      metaTone: 'text-[var(--color-success)]',
      icon: Play,
      iconBg: 'bg-[#EEF0FF] text-[var(--color-primary)]',
      wave: {
        id: 'wave-completed',
        stroke: '#8B82F6',
        stop: '#8B82F6',
        pathD: 'M0,28 C25,27 38,20 58,23 C78,26 95,12 120,14',
        areaD: 'M0,28 C25,27 38,20 58,23 C78,26 95,12 120,14 L120,34 L0,34 Z',
      },
    },
    {
      label: 'Average Score',
      value: averageScore !== null ? `${averageScore} / 100` : '—',
      meta:
        scoreDelta !== null
          ? `${scoreDelta >= 0 ? '↑ +' : '↓ '}${scoreDelta} pts latest`
          : averageScore !== null
            ? 'Mean score'
            : 'Pending eval',
      metaTone:
        scoreDelta !== null && scoreDelta < 0
          ? 'text-[var(--color-warning)]'
          : 'text-[var(--color-success)]',
      icon: Star,
      iconBg: 'bg-[#FFF5DC] text-[#D97706]',
      wave: {
        id: 'wave-average',
        stroke: '#5CC9A7',
        stop: '#5CC9A7',
        pathD: 'M0,27 C24,25 42,19 64,22 C86,25 98,14 120,13',
        areaD: 'M0,27 C24,25 42,19 64,22 C86,25 98,14 120,13 L120,34 L0,34 Z',
      },
    },
    {
      label: 'Total Sessions',
      value: String(totalSessions),
      meta: totalSessions === 1 ? '1 session logged' : `${totalSessions} sessions logged`,
      metaTone: 'text-[var(--color-text-secondary)]',
      icon: Clock,
      iconBg: 'bg-[#E6F4FF] text-[#2563EB]',
      wave: {
        id: 'wave-sessions',
        stroke: '#69B4F7',
        stop: '#69B4F7',
        pathD: 'M0,29 C28,28 45,18 66,22 C88,26 102,13 120,16',
        areaD: 'M0,29 C28,28 45,18 66,22 C88,26 102,13 120,16 L120,34 L0,34 Z',
      },
    },
    {
      label: 'Best Score',
      value: bestScore !== null ? `${bestScore} / 100` : '—',
      meta: bestScore !== null ? 'Personal best' : 'Awaiting report',
      metaTone: 'text-[var(--color-success)]',
      icon: Trophy,
      iconBg: 'bg-[#FFF5DC] text-[#D97706]',
      wave: {
        id: 'wave-best',
        stroke: '#F2AE63',
        stop: '#F2AE63',
        pathD: 'M0,28 C25,26 42,22 64,21 C86,20 100,11 120,12',
        areaD: 'M0,28 C25,26 42,22 64,21 C86,20 100,11 120,12 L120,34 L0,34 Z',
      },
    },
  ];

  return (
    <section aria-label="Interview statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="relative overflow-hidden">
            <CardContent className="pt-5 pb-5 flex items-center gap-4">
              <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${stat.iconBg}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 relative z-10">
                <p className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                  {stat.label}
                </p>
                <div className="flex items-baseline gap-2 flex-wrap mt-0.5">
                  <p className="text-[22px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
                    {stat.value}
                  </p>
                  {stat.meta && (
                    <span className={`text-[11px] font-semibold ${stat.metaTone}`}>
                      {stat.meta}
                    </span>
                  )}
                </div>
              </div>
              <MiniWave
                gradientId={stat.wave.id}
                stroke={stat.wave.stroke}
                stopColor={stat.wave.stop}
                pathD={stat.wave.pathD}
                areaD={stat.wave.areaD}
              />
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
