import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AnimatePresence } from 'framer-motion';
import { useDoubleTap } from './hooks';
import BottomSheet from './BottomSheet';

const TapBox: React.FC<{ onDouble: () => void }> = ({ onDouble }) => {
  const tap = useDoubleTap(onDouble);
  return (
    <div data-testid="box" {...tap}>
      text <a href="#x">link</a>
    </div>
  );
};

describe('useDoubleTap', () => {
  it('fires on two quick taps in the same place', () => {
    const fn = vi.fn();
    render(<TapBox onDouble={fn} />);
    const box = screen.getByTestId('box');
    fireEvent.pointerUp(box, { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(box, { clientX: 14, clientY: 12 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not fire for taps far apart', () => {
    const fn = vi.fn();
    render(<TapBox onDouble={fn} />);
    const box = screen.getByTestId('box');
    fireEvent.pointerUp(box, { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(box, { clientX: 200, clientY: 10 });
    expect(fn).not.toHaveBeenCalled();
  });

  it('leaves links alone', () => {
    const fn = vi.fn();
    render(<TapBox onDouble={fn} />);
    const link = screen.getByRole('link');
    fireEvent.pointerUp(link, { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(link, { clientX: 10, clientY: 10 });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('BottomSheet', () => {
  it('is a labelled dialog that closes with Escape and the close button, and locks page scroll', () => {
    const onClose = vi.fn();
    const { unmount } = render(
      <AnimatePresence>
        <BottomSheet label="التعليقات" onClose={onClose}>
          <p>محتوى</p>
        </BottomSheet>
      </AnimatePresence>,
    );
    expect(screen.getByRole('dialog', { name: 'التعليقات' })).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});
