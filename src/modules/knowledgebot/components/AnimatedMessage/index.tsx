/**
 * AnimatedMessage - ChatGPT-like streaming text reveal
 *
 * All logic lives in useTypingAnimation. This component just renders.
 * See useTypingAnimation.ts for architecture details.
 */
import React from 'react';
import { clsx } from 'clsx';
import { useTypingAnimation } from '../../hooks/useTypingAnimation';

interface AnimatedMessageProps {
  content: string;
  isStreaming?: boolean;
  animate?: boolean;
  className?: string;
  onAnimationComplete?: () => void;
}

export const AnimatedMessage: React.FC<AnimatedMessageProps> = ({
  content,
  isStreaming = false,
  animate = true,
  className,
  onAnimationComplete,
}) => {
  const { displayedText, isAnimating } = useTypingAnimation({
    content,
    isStreaming,
    animate,
    onComplete: onAnimationComplete,
  });

  const showCursor = isStreaming || isAnimating;

  return (
    <span className={clsx('whitespace-pre-wrap break-words', className)}>
      {displayedText}
      {showCursor && (
        <span
          className="inline-block w-0.5 h-4 ml-0.5 bg-current animate-blink align-middle"
          aria-hidden="true"
        />
      )}
    </span>
  );
};

export default AnimatedMessage;
