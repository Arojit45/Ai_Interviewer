import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    const [p0, p1] = points;
    const cx = (p0.x + p1.x) / 2;
    return `M ${p0.x} ${p0.y} C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const controlX = (curr.x + next.x) / 2;
    d += ` C ${controlX} ${curr.y}, ${controlX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

export function PerformanceOverviewCard({ sessions, reportsBySessionId }) {
  const [range, setRange] = useState('all');

  const evaluatedPoints = useMemo(() => {
    const completedAsc = [...sessions]
      .filter((s) => reportsBySessionId[s.id])
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const limit = range === '5' ? 5 : range === '10' ? 10 : completedAsc.length;
    const sliced = completedAsc.slice(-limit);
    return sliced.map((session, idx) => ({
      id: session.id,
      label: `Session ${completedAsc.length - sliced.length + idx + 1}`,
      role: session.targetRole,
      score: reportsBySessionId[session.id].overallScore,
    }));
  }, [sessions, reportsBySessionId, range]);

  const [hoveredIdx, setHoveredIdx] = useState(null);
  const activeIdx =
    hoveredIdx !== null && hoveredIdx < evaluatedPoints.length
      ? hoveredIdx
      : evaluatedPoints.length - 1;

  const width = 420;
  const height = 195;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = useMemo(() => {
    if (evaluatedPoints.length === 0) return [];
    const count = evaluatedPoints.length;
    return evaluatedPoints.map((pt, idx) => {
      const x =
        count === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (count - 1)) * plotW;
      const y = padTop + ((100 - Math.max(0, Math.min(100, pt.score))) / 100) * plotH;
      return { ...pt, x, y };
    });
  }, [evaluatedPoints, plotW, plotH]);

  const linePath = useMemo(() => {
    if (coords.length === 1) {
      const p = coords[0];
      const baselineY = padTop + plotH;
      const leftX = padLeft;
      const rightX = padLeft + plotW;
      return `M ${leftX} ${Math.min(baselineY, p.y + 28)} C ${leftX + plotW * 0.25} ${Math.max(padTop, p.y - 12)}, ${p.x - 24} ${p.y}, ${p.x} ${p.y} C ${p.x + 28} ${p.y}, ${rightX - 30} ${Math.max(padTop, p.y - 18)}, ${rightX} ${Math.max(padTop, p.y - 14)}`;
    }
    return buildSmoothPath(coords);
  }, [coords, plotW, plotH]);

  const areaPath = useMemo(() => {
    if (!linePath || coords.length === 0) return '';
    const bottomY = padTop + plotH;
    if (coords.length === 1) {
      return `${linePath} L ${padLeft + plotW} ${bottomY} L ${padLeft} ${bottomY} Z`;
    }
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;
  }, [linePath, coords, plotW, plotH]);

  const activePoint = activeIdx >= 0 ? coords[activeIdx] : null;
  const yTicks = [0, 25, 50, 75, 100];

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle className="text-[17px]">Performance Overview</CardTitle>
        </div>

        <label className="sr-only" htmlFor="overview-range-select">
          Session chart range
        </label>
        <select
          id="overview-range-select"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="h-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-[12px] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] cursor-pointer"
        >
          <option value="all">
            {evaluatedPoints.length <= 1 ? 'Last 1 Session' : `All (${evaluatedPoints.length})`}
          </option>
          <option value="5">Last 5</option>
          <option value="10">Last 10</option>
        </select>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-center pt-1">
        {coords.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[var(--color-surface-secondary)]/60">
            <p className="text-[13px] font-medium text-[var(--color-text-secondary)]">
              No evaluated sessions yet
            </p>
            <p className="text-[12px] text-[var(--color-text-muted)] mt-1">
              Your score trend across interviews will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Interview score progression chart"
            >
              <defs>
                <linearGradient id="perfAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B4FE9" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#5B4FE9" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Y-axis gridlines */}
              {yTicks.map((tick) => {
                const y = padTop + ((100 - tick) / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#E9ECF6"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#8A94A6"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area and spline */}
              <path d={areaPath} fill="url(#perfAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="#5B4FE9"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Data points */}
              {coords.map((pt, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  >
                    {isActive && (
                      <circle cx={pt.x} cy={pt.y} r="10" fill="#5B4FE9" opacity="0.18" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5 : 4}
                      fill={isActive ? '#5B4FE9' : '#FFFFFF'}
                      stroke="#5B4FE9"
                      strokeWidth="2.2"
                    />
                    <text
                      x={pt.x}
                      y={height - 6}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#5A647B"
                      fontWeight={isActive ? '600' : '500'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}

              {/* Active score callout pill */}
              {activePoint && (
                <g transform={`translate(${activePoint.x}, ${Math.max(16, activePoint.y - 26)})`}>
                  <rect
                    x="-32"
                    y="-12"
                    width="64"
                    height="24"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#E4E7F5"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#131B2E"
                  >
                    {`${activePoint.score}/100`}
                  </text>
                </g>
              )}
            </svg>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
