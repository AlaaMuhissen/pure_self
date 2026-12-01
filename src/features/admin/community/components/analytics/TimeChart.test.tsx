import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import TimeChart, { type ChartPoint } from './TimeChart';
import { niceTicks } from './ticks';

describe('niceTicks', () => {
  it('starts at zero and ends at or above the maximum', () => {
    for (const max of [3, 7, 42, 99, 1234, 0.6]) {
      const t = niceTicks(max, false);
      expect(t[0]).toBe(0);
      expect(t[t.length - 1]).toBeGreaterThanOrEqual(max);
    }
  });

  it('uses round steps', () => {
    expect(niceTicks(100, false)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(40, false)).toEqual([0, 10, 20, 30, 40]);
  });

  it('never gives fractional ticks for counts', () => {
    const t = niceTicks(3, true);
    expect(t.every(Number.isInteger)).toBe(true);
    expect(t).toEqual([0, 1, 2, 3]);
  });

  it('handles an empty series', () => {
    expect(niceTicks(0, true)).toEqual([0, 1]);
  });
});

const points: ChartPoint[] = [
  { key: 'a', label: '1/11', title: '1 نوفمبر', value: 2 },
  { key: 'b', label: '2/11', title: '2 نوفمبر', value: 5 },
  { key: 'c', label: '3/11', title: '3 نوفمبر', value: null },
];

describe('TimeChart', () => {
  it('is labelled for screen readers and focusable', () => {
    render(<TimeChart kind="line" points={points} format={v => `${v} عضوات`} ariaLabel="المشتركات" />);
    const chart = screen.getByRole('img', { name: 'المشتركات' });
    expect(chart).toHaveAttribute('tabindex', '0');
  });

  it('shows each value with the arrow keys', () => {
    render(<TimeChart kind="column" points={points} format={v => `${v} عضوات`} ariaLabel="المشتركات" />);
    const chart = screen.getByRole('img', { name: 'المشتركات' });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('2 عضوات');
    expect(screen.getByRole('status')).toHaveTextContent('1 نوفمبر');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('5 عضوات');
    // A bucket with no data yet shows a dash, not zero
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('—');
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('labels the latest value at the end of a line', () => {
    const { container } = render(<TimeChart kind="line" points={points} format={String} ariaLabel="x" />);
    const texts = Array.from(container.querySelectorAll('text')).map(t => t.textContent);
    expect(texts).toContain('5');
  });
});
