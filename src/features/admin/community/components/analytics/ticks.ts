/**
 * ticks.ts — admin/community/components/analytics
 *
 * Y-axis ticks for TimeChart. Kept out of the component file so it can be
 * tested on its own.
 */

/** 0 to a round maximum in 4 steps (1, 2, 2.5, 5 × 10^n). */
export function niceTicks(max: number, integer: boolean): number[] {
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
