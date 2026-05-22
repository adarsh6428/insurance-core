/**
 * Session Events - Cross-component event communication for auth state
 *
 * Industry standard pattern: Event-driven architecture for session management
 * Allows API interceptor to broadcast session expiry without tight coupling to UI
 */

type SessionEventType = 'session:expired' | 'session:invalid' | 'session:refreshed';

interface SessionEventDetail {
  reason: 'token_expired' | 'refresh_failed' | 'unauthorized' | 'missing_context';
  message?: string;
}

type SessionEventCallback = (detail: SessionEventDetail) => void;

class SessionEventEmitter {
  private listeners: Map<SessionEventType, Set<SessionEventCallback>> = new Map();

  /**
   * Subscribe to a session event
   * @returns Unsubscribe function
   */
  on(event: SessionEventType, callback: SessionEventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  /**
   * Emit a session event to all subscribers
   */
  emit(event: SessionEventType, detail: SessionEventDetail): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(detail);
      } catch (error) {
        console.error(`Error in session event callback for ${event}:`, error);
      }
    });
  }

  /**
   * Remove all listeners (useful for testing)
   */
  clear(): void {
    this.listeners.clear();
  }
}

// Singleton instance
export const sessionEvents = new SessionEventEmitter();

// Convenience methods
export const emitSessionExpired = (reason: SessionEventDetail['reason'], message?: string) => {
  sessionEvents.emit('session:expired', { reason, message });
};

export const emitSessionInvalid = (reason: SessionEventDetail['reason'], message?: string) => {
  sessionEvents.emit('session:invalid', { reason, message });
};

export const onSessionExpired = (callback: SessionEventCallback) => {
  return sessionEvents.on('session:expired', callback);
};

export const onSessionInvalid = (callback: SessionEventCallback) => {
  return sessionEvents.on('session:invalid', callback);
};
