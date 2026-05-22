import { useState, useCallback, useEffect } from 'react';

interface UseChatMessageActionsProps {
  content: string;
}

interface UseChatMessageActionsReturn {
  copied: boolean;
  isSpeaking: boolean;
  handleCopy: () => void;
  handleListen: () => void;
  canSpeak: boolean;
}

export const useChatMessageActions = ({ content }: UseChatMessageActionsProps): UseChatMessageActionsReturn => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  }, [content]);

  const handleListen = useCallback(() => {
    if (!canSpeak) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [content, isSpeaking, canSpeak]);

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      if (isSpeaking && canSpeak) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking, canSpeak]);

  return { copied, isSpeaking, handleCopy, handleListen, canSpeak };
};
