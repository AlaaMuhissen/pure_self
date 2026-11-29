/**
 * TimeChart.tsx — admin/community/components/analytics
 *
 * One series over time, as a line or as columns. Plain SVG, no chart
 * library. Hover or arrow keys show the value for a day/month; the line shows
 * its latest value at the end. The numbers are also in the table view on the
 * analytics tab, so nothing depends on hovering.
 *
 * Time runs left to right even on the RTL page (numbers and dates read LTR).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import styles from './analytics.module.css';

export interface ChartPoint {
  key: string;
  label: string; // short axis label
  title: string; // full label for the tooltip
  value: number | null; // null = no data yet (future)
}

interface Props {
  kind: 'line' | 'column';
  points: ChartPoint[];
  format: (n: number) => string;
  ariaLabel: string;
  height?: number;
}

export const SERIES_COLOR = '#a0522d';
const GRID = 'rgba(138, 96, 73, 0.12)';
const AXIS_TEXT = '#85604c';
const SURFACE = '#ffffff';

const M = { top: 14, right: 44, bottom: 26, left: 44 };

/** 0 to a round maximum in 4 steps (1, 2, 2.5, 5 × 10^n). */
function niceTicks(max: number, integer: boolean): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw) ?? 10 * mag;
  // Counts never get fractional ticks (no "1.5 members")
  if (integer) step = Math.max(1, Math.ceil(step));
  const ticks: number[] = [];
  for (let t = 0; t <= max + step * 0.001; t += step) ticks.push(Number(t.toFixed(6)));
  if (ticks[ticks.length - 1] < max) ticks.push(Number((ticks[ticks.length - 1] + step).toFixed(6)));
  return ticks;
}

function compact(n: number): string {
  if (Math.abs(n) >= 10_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

const TimeChart: React.FC<Props> = ({ kind, points, format, ariaLabel, height = 200 }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => setWidth(Math.max(260, entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const plotW = width - M.left - M.right;
  const plotH = height - M.top - M.bottom;
  const max = Math.max(0, ...points.map(p => p.value ?? 0));
  const integer = points.every(p => p.value === null || Number.isInteger(p.value));
  const ticks = useMemo(() => niceTicks(max, integer), [max, integer]);
  const top = ticks[ticks.length - 1] || 1;
  const y = (v: number) => M.top + plotH - (v / top) * plotH;

  // Columns sit in bands; line points at the band centres so both kinds align
  const band = plotW / Math.max(n, 1);
  const cx = (i: number) => M.left + band * i + band / 2;
  const barW = Math.max(2, Math.min(24, band - 2));

  // Show at most one x label every ~56px
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 56))));

  const lastIdx = (() => {
    for (let i = n - 1; i >= 0; i--) if (points[i].value !== null) return i;
    return -1;
  })();

  const linePath = points
    .map((p, i) => (p.value === null ? null : `${cx(i).toFixed(1)},${y(p.value).toFixed(1)}`))
    .filter(Boolean)
    .map((xy, i) => `${i === 0 ? 'M' : 'L'}${xy}`)
    .join(' ');
  const areaPath =
    kind === 'line' && lastIdx >= 0
      ? `${linePath} L${cx(lastIdx).toFixed(1)},${y(0)} L${cx(0).toFixed(1)},${y(0)} Z`
      : '';

  const indexAt = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const i = Math.floor((clientX - rect.left - M.left) / band);
    return i >= 0 && i < n ? i : null;
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') setActive(a => Math.min(n - 1, (a ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setActive(a => Math.max(0, (a ?? n) - 1));
    else if (e.key === 'Escape') setActive(null);
    else return;
    e.preventDefault();
  };

  const tip = active !== null ? points[active] : null;
  const tipLeft = active !== null ? Math.min(Math.max(cx(active), 70), width - 70) : 0;

  return (
    <div ref={boxRef} className={styles.chartBox} dir="ltr">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        className={styles.chartSvg}
        onPointerMove={e => setActive(indexAt(e.clientX))}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        {/* Grid and y axis */}
        {ticks.map(t => (
          <g key={t}>
            <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
            <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS_TEXT} fontSize={11}>
              {compact(t)}
            </text>
          </g>
        ))}

        {/* X labels */}
        {points.map((p, i) =>
          i % every === 0 ? (
            <text key={p.key} x={cx(i)} y={height - 8} textAnchor="middle" fill={AXIS_TEXT} fontSize={11}>
              {p.label}
            </text>
          ) : null,
        )}

        {kind === 'column' &&
          points.map((p, i) => {
            if (p.value === null || p.value <= 0) return null;
            const x0 = cx(i) - barW / 2;
            const y0 = y(p.value);
            const h = y(0) - y0;
            const r = Math.min(4, barW / 2, h);
            // Rounded data end, square at the baseline
            const d = `M${x0},${y(0)} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + barW - r} Q${x0 + barW},${y0} ${x0 + barW},${y0 + r} V${y(0)} Z`;
            return <path key={p.key} d={d} fill={SERIES_COLOR} opacity={active === null || active === i ? 1 : 0.55} />;
          })}

        {kind === 'line' && lastIdx >= 0 && (
          <>
            <path d={areaPath} fill={SERIES_COLOR} opacity={0.1} />
            <path d={linePath} fill="none" stroke={SERIES_COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={cx(lastIdx)} cy={y(points[lastIdx].value ?? 0)} r={4} fill={SERIES_COLOR} stroke={SURFACE} strokeWidth={2} />
            <text x={cx(lastIdx) + 8} y={y(points[lastIdx].value ?? 0)} dy="0.32em" fill="#4a2c1a" fontSize={12} fontWeight={700}>
              {compact(points[lastIdx].value ?? 0)}
            </text>
          </>
        )}

        {/* Hover: crosshair for the line, highlighted column for bars */}
        {active !== null && (
          <>
            {kind === 'line' && (
              <line x1={cx(active)} x2={cx(active)} y1={M.top} y2={y(0)} stroke="rgba(74, 44, 26, 0.35)" strokeWidth={1} />
            )}
            {kind === 'line' && points[active].value !== null && (
              <circle cx={cx(active)} cy={y(points[active].value ?? 0)} r={4} fill={SERIES_COLOR} stroke={SURFACE} strokeWidth={2} />
            )}
          </>
        )}

        {/* Baseline */}
        <line x1={M.left} x2={width - M.right} y1={y(0)} y2={y(0)} stroke="rgba(138, 96, 73, 0.3)" strokeWidth={1} />
      </svg>

      {tip && (
        <div className={styles.tooltip} style={{ left: tipLeft }} role="status">
          <strong>{tip.value === null ? '—' : format(tip.value)}</strong>
          <span>{tip.title}</span>
        </div>
      )}
    </div>
  );
};

export default TimeChart;
