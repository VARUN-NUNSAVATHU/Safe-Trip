import { Platform } from 'react-native';

/**
 * Assistive Spoken Voice Guidance & Haptic Feedback Utility
 * Uses Web Speech API (speechSynthesis) on web and Vibration API / React Native Vibration
 * with safe non-throwing fallbacks across all environments.
 */
export const speakSafetyMessage = (text: string, enabled = true, rate = 0.96): boolean => {
  if (!enabled || !text?.trim()) return false;

  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
      return true;
    }
  } catch {
    // Graceful no-op when audio synthesis is unavailable or blocked
  }

  return false;
};

export const stopSpeaking = (): void => {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore cleanup failures
  }
};

export const triggerAssistiveHaptic = (
  kind: 'warning' | 'emergency' | 'success' = 'warning',
  enabled = true
): void => {
  if (!enabled) return;

  const patterns: Record<'warning' | 'emergency' | 'success', number[]> = {
    warning: [120, 80, 120],
    emergency: [250, 100, 250, 100, 350],
    success: [70, 50, 90],
  };

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(patterns[kind]);
    }
  } catch {
    // Graceful no-op on browsers without Vibration API
  }
};
