/**
 * useTypingAnimation - Streaming text reveal with adaptive speed
 *
 * Takes content + isStreaming directly (no callback API = no effect ordering bugs).
 *
 * How it works:
 * - isLiveRef captures isStreaming from first render (component body, not effect)
 *   → true  = streaming message → animate via rAF
 *   → false = historical message → display instantly, zero animation
 * - contentRef stays in sync every render so rAF tick always reads latest content
 * - Adaptive speed: large buffer → reveal faster (prevents buildup),
 *   small buffer → reveal slower (smooth typing feel)
 * - When streaming ends, tick drains remaining buffer then finalizes
 */
import { useState, useRef, useCallback, useEffect } from 'react';

/** Minimum chars to reveal per frame at 60fps */
const MIN_CHARS_PER_FRAME = 2;
/** Target frames to drain the buffer — 30 frames ≈ 500ms at 60fps */
const DRAIN_FRAMES = 30;

interface UseTypingAnimationOptions {
  content: string;
  isStreaming: boolean;
  animate: boolean;
  onComplete?: () => void;
}

interface UseTypingAnimationReturn {
  displayedText: string;
  isAnimating: boolean;
}

export function useTypingAnimation({
  content,
  isStreaming,
  animate,
  onComplete,
}: UseTypingAnimationOptions): UseTypingAnimationReturn {
  const [displayedText, setDisplayedText] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  // ─── Refs (synchronous, no batching issues) ──────────────────────────
  const contentRef = useRef(content);
  const revealedRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  const streamEndedRef = useRef(false);

  // Was isStreaming true on FIRST render? Determines live vs historical.
  // useRef() initializes once in component body — no effects, no ordering bugs.
  const isLiveRef = useRef(isStreaming);

  // Keep refs in sync every render (synchronous, before effects)
  contentRef.current = content;
  onCompleteRef.current = onComplete;

  // ─── rAF tick ────────────────────────────────────────────────────────
  const tick = useCallback(() => {
    const target = contentRef.current.length;
    const current = revealedRef.current;

    if (current >= target) {
      rafRef.current = null;
      if (streamEndedRef.current) {
        setIsAnimating(false);
        onCompleteRef.current?.();
      }
      // Otherwise: pause, wait for more tokens (streaming still active)
      return;
    }

    // Adaptive speed: drain large buffers faster to prevent buildup
    const remaining = target - current;
    const step = Math.max(MIN_CHARS_PER_FRAME, Math.ceil(remaining / DRAIN_FRAMES));
    const next = Math.min(current + step, target);
    revealedRef.current = next;
    setDisplayedText(contentRef.current.slice(0, next));

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // ─── Cleanup rAF on unmount ──────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // ─── Mount: historical messages → display instantly ──────────────────
  useEffect(() => {
    if (!isLiveRef.current && contentRef.current) {
      revealedRef.current = contentRef.current.length;
      setDisplayedText(contentRef.current);
    }
    // Intentionally empty deps — mount-only, reads from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Content changes → start/continue reveal animation ──────────────
  useEffect(() => {
    // Historical or no animation → show instantly
    if (!isLiveRef.current || !animate) {
      revealedRef.current = content.length;
      setDisplayedText(content);
      return;
    }

    // New content arrived and rAF not running → start animation
    if (content.length > revealedRef.current && rafRef.current === null) {
      setIsAnimating(true);
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [content, animate, tick]);

  // ─── Streaming ended → let tick drain, then finalize ─────────────────
  useEffect(() => {
    if (!isStreaming && isLiveRef.current) {
      streamEndedRef.current = true;
      // If tick already caught up, finalize now
      if (revealedRef.current >= contentRef.current.length && rafRef.current === null) {
        setIsAnimating(false);
        onCompleteRef.current?.();
      }
      // Otherwise tick will finalize when it catches up
    }
  }, [isStreaming]);

  return { displayedText, isAnimating };
}

export default useTypingAnimation;
