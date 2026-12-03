import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaceholderTimer } from './usePlaceholderTimer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const run = (onComplete: () => void, lineCount = 4) =>
  renderHook(() => usePlaceholderTimer({ durationSec: 8, lineCount, onComplete }), { wrapper: StrictMode });

describe('usePlaceholderTimer', () => {
  it('completes once after durationSec, even under StrictMode', () => {
    const onComplete = vi.fn();
    run(onComplete);
    act(() => void vi.advanceTimersByTime(7_900));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(30_000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reveals lines evenly across the duration', () => {
    const { result } = run(vi.fn());
    expect(result.current.revealed).toBe(1);
    act(() => void vi.advanceTimersByTime(2_000));
    expect(result.current.revealed).toBe(2);
    act(() => void vi.advanceTimersByTime(4_000));
    expect(result.current.revealed).toBe(4);
  });

  it('stops while paused', () => {
    const onComplete = vi.fn();
    const { result } = run(onComplete);
    act(() => result.current.togglePause());
    act(() => void vi.advanceTimersByTime(60_000));
    expect(onComplete).not.toHaveBeenCalled();
    act(() => result.current.togglePause());
    act(() => void vi.advanceTimersByTime(8_000));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('first next() reveals every line, the second completes', () => {
    const onComplete = vi.fn();
    const { result } = run(onComplete);
    act(() => result.current.next());
    expect(result.current.revealed).toBe(4);
    expect(onComplete).not.toHaveBeenCalled();
    act(() => result.current.next());
    act(() => result.current.next());
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('clears its interval on unmount', () => {
    const onComplete = vi.fn();
    const { unmount } = run(onComplete);
    unmount();
    act(() => void vi.advanceTimersByTime(60_000));
    expect(onComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('completes immediately on next() when there are no lines', () => {
    const onComplete = vi.fn();
    const { result } = run(onComplete, 0);
    act(() => result.current.next());
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
