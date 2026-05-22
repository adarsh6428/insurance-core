import { useState, useEffect, useCallback, useRef } from 'react';
import type { ChatMessage } from '../../types';
import type { ChatSession, UseChatOptions, UseChatSessionsReturn } from './types';
import { WELCOME_MESSAGE } from './constants';
import { ChatStorageService } from './chatStorageService';

export function useChatSessions(options?: UseChatOptions): UseChatSessionsReturn {
  const scopeKey = options?.scopeKey;
  const aggregateScopes = options?.aggregateScopes ?? false;
  const ownScope = scopeKey || 'chat';

  // State
  const [sessionId, setSessionId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  // Refs for values needed in callbacks (avoids stale closures)
  const sessionIdRef = useRef<string>('');
  const messagesRef = useRef<ChatMessage[]>([]);
  const sessionsRef = useRef<ChatSession[]>([]);
  const activeScopeRef = useRef<string>(ownScope);

  // Keep refs in sync with state
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { sessionsRef.current = sessions; }, [sessions]);

  // Register scope on mount so Chat Assistant can discover it
  useEffect(() => {
    if (scopeKey) ChatStorageService.registerScope(scopeKey);
  }, [scopeKey]);

  // ─── Session loading helpers ──────────────────────────────────────────

  /** Persist updated session list to the correct scope */
  const persistSessionUpdate = useCallback((updatedSessions: ChatSession[]) => {
    if (aggregateScopes) {
      const byScope = new Map<string, ChatSession[]>();
      for (const s of updatedSessions) {
        const scope = s.scope || 'chat';
        if (!byScope.has(scope)) byScope.set(scope, []);
        byScope.get(scope)!.push(s);
      }
      for (const [scope, scopeSessions] of byScope) {
        ChatStorageService.saveSessionsToScope(scopeSessions, scope);
      }
    } else {
      ChatStorageService.saveSessionsToScope(updatedSessions, ownScope);
    }
    setSessions(updatedSessions);
  }, [aggregateScopes, ownScope]);

  // ─── Initialize ───────────────────────────────────────────────────────

  useEffect(() => {
    let allSessions = aggregateScopes
      ? ChatStorageService.loadAllScopedSessions()
      : ChatStorageService.loadSessionsFromScope(ownScope);

    // Scoped hooks (widget, unit): consolidate to single session, clean extras
    if (!aggregateScopes && allSessions.length > 1) {
      const [latest, ...extras] = allSessions;
      for (const extra of extras) {
        ChatStorageService.removeMessages(extra.id, ownScope);
      }
      ChatStorageService.saveSessionsToScope([latest], ownScope);
      allSessions = [latest];
    }

    setSessions(allSessions);
    sessionsRef.current = allSessions;

    if (allSessions.length > 0) {
      const latest = allSessions[0];
      const scope = latest.scope || ownScope;
      activeScopeRef.current = scope;
      setSessionId(latest.id);
      sessionIdRef.current = latest.id;
      setMessages(ChatStorageService.loadMessages(latest.id, scope));
    } else {
      activeScopeRef.current = ownScope;
      const newId = ChatStorageService.generateSessionId();
      const newSession: ChatSession = {
        id: newId,
        title: 'New Chat',
        createdAt: new Date().toISOString(),
        lastMessageAt: new Date().toISOString(),
        messageCount: 0,
        scope: ownScope,
      };
      setSessions([newSession]);
      sessionsRef.current = [newSession];
      ChatStorageService.saveSessionsToScope([newSession], ownScope);
      setSessionId(newId);
      sessionIdRef.current = newId;
      setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, aggregateScopes]);

  // Persist messages when they change — save to the active session's scope
  useEffect(() => {
    if (sessionId && messages.length > 0) {
      ChatStorageService.saveMessages(sessionId, messages, activeScopeRef.current);
    }
  }, [messages, sessionId]);

  // ─── Session management (no suggestions clearing — that's the composer's job) ─

  const createNewSession = useCallback(() => {
    activeScopeRef.current = ownScope;

    const newId = ChatStorageService.generateSessionId();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      createdAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      messageCount: 0,
      scope: ownScope,
    };

    if (aggregateScopes) {
      const ownSessions = ChatStorageService.loadSessionsFromScope(ownScope);
      ChatStorageService.saveSessionsToScope([newSession, ...ownSessions], ownScope);
      const allSessions = ChatStorageService.loadAllScopedSessions();
      setSessions(allSessions);
      sessionsRef.current = allSessions;
    } else {
      // Scoped: replace old sessions — widget/unit maintains single active session
      for (const old of sessionsRef.current) {
        ChatStorageService.removeMessages(old.id, ownScope);
      }
      ChatStorageService.saveSessionsToScope([newSession], ownScope);
      setSessions([newSession]);
      sessionsRef.current = [newSession];
    }

    setSessionId(newId);
    sessionIdRef.current = newId;
    setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);

    // Notify other useChat instances (e.g., chat assistant sees widget clear)
    ChatStorageService.dispatchChange(ownScope);
  }, [ownScope, aggregateScopes]);

  const switchSession = useCallback((targetSessionId: string) => {
    const target = sessionsRef.current.find(s => s.id === targetSessionId);
    const scope = target?.scope || ownScope;
    activeScopeRef.current = scope;

    setSessionId(targetSessionId);
    sessionIdRef.current = targetSessionId;
    setMessages(ChatStorageService.loadMessages(targetSessionId, scope));
  }, [ownScope]);

  const deleteSession = useCallback((targetSessionId: string) => {
    const target = sessionsRef.current.find(s => s.id === targetSessionId);
    const scope = target?.scope || ownScope;

    ChatStorageService.removeMessages(targetSessionId, scope);

    const scopeSessions = ChatStorageService.loadSessionsFromScope(scope);
    const updatedScopeSessions = scopeSessions.filter(s => s.id !== targetSessionId);
    ChatStorageService.saveSessionsToScope(updatedScopeSessions, scope);

    const allSessions = aggregateScopes
      ? ChatStorageService.loadAllScopedSessions()
      : updatedScopeSessions;
    setSessions(allSessions);
    sessionsRef.current = allSessions;

    if (targetSessionId === sessionIdRef.current) {
      if (allSessions.length > 0) {
        // Inline switch logic to avoid circular dependency with wrapper
        const nextTarget = allSessions[0];
        const nextScope = nextTarget.scope || ownScope;
        activeScopeRef.current = nextScope;
        setSessionId(nextTarget.id);
        sessionIdRef.current = nextTarget.id;
        setMessages(ChatStorageService.loadMessages(nextTarget.id, nextScope));
      } else {
        // Inline create logic
        activeScopeRef.current = ownScope;
        const newId = ChatStorageService.generateSessionId();
        const newSession: ChatSession = {
          id: newId,
          title: 'New Chat',
          createdAt: new Date().toISOString(),
          lastMessageAt: new Date().toISOString(),
          messageCount: 0,
          scope: ownScope,
        };
        ChatStorageService.saveSessionsToScope([newSession], ownScope);
        setSessions([newSession]);
        sessionsRef.current = [newSession];
        setSessionId(newId);
        sessionIdRef.current = newId;
        setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
      }
    }

    // Notify other useChat instances (e.g., widget reacts to chat assistant deleting its session)
    ChatStorageService.dispatchChange(scope);
  }, [ownScope, aggregateScopes]);

  const deleteAllSessions = useCallback(() => {
    const changedScopes = new Set<string>();

    if (aggregateScopes) {
      // Clear sessions from all registered scopes + 'chat'
      const allScopes = ['chat', ...ChatStorageService.getRegisteredScopes()];
      for (const scope of allScopes) {
        const scopeSessions = ChatStorageService.loadSessionsFromScope(scope);
        for (const s of scopeSessions) {
          ChatStorageService.removeMessages(s.id, scope);
        }
        ChatStorageService.saveSessionsToScope([], scope);
        changedScopes.add(scope);
      }
    } else {
      for (const s of sessionsRef.current) {
        ChatStorageService.removeMessages(s.id, ownScope);
      }
      ChatStorageService.saveSessionsToScope([], ownScope);
      changedScopes.add(ownScope);
    }

    // Create a fresh session
    activeScopeRef.current = ownScope;
    const newId = ChatStorageService.generateSessionId();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      createdAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      messageCount: 0,
      scope: ownScope,
    };
    ChatStorageService.saveSessionsToScope([newSession], ownScope);
    setSessions([newSession]);
    sessionsRef.current = [newSession];
    setSessionId(newId);
    sessionIdRef.current = newId;
    setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);

    for (const scope of changedScopes) {
      ChatStorageService.dispatchChange(scope);
    }
  }, [ownScope, aggregateScopes]);

  const deleteMultipleSessions = useCallback((sessionIds: string[]) => {
    if (sessionIds.length === 0) return;

    const idsToDelete = new Set(sessionIds);
    const changedScopes = new Set<string>();

    // Remove messages and update session lists per scope
    for (const targetId of idsToDelete) {
      const target = sessionsRef.current.find(s => s.id === targetId);
      const scope = target?.scope || ownScope;
      ChatStorageService.removeMessages(targetId, scope);
      changedScopes.add(scope);
    }

    // Update persisted session lists for each affected scope
    for (const scope of changedScopes) {
      const scopeSessions = ChatStorageService.loadSessionsFromScope(scope);
      const remaining = scopeSessions.filter(s => !idsToDelete.has(s.id));
      ChatStorageService.saveSessionsToScope(remaining, scope);
    }

    // Reload full session list
    const allSessions = aggregateScopes
      ? ChatStorageService.loadAllScopedSessions()
      : ChatStorageService.loadSessionsFromScope(ownScope);
    setSessions(allSessions);
    sessionsRef.current = allSessions;

    // If active session was deleted, switch to first remaining or create new
    if (idsToDelete.has(sessionIdRef.current)) {
      if (allSessions.length > 0) {
        const next = allSessions[0];
        const nextScope = next.scope || ownScope;
        activeScopeRef.current = nextScope;
        setSessionId(next.id);
        sessionIdRef.current = next.id;
        setMessages(ChatStorageService.loadMessages(next.id, nextScope));
      } else {
        activeScopeRef.current = ownScope;
        const newId = ChatStorageService.generateSessionId();
        const newSession: ChatSession = {
          id: newId,
          title: 'New Chat',
          createdAt: new Date().toISOString(),
          lastMessageAt: new Date().toISOString(),
          messageCount: 0,
          scope: ownScope,
        };
        ChatStorageService.saveSessionsToScope([newSession], ownScope);
        setSessions([newSession]);
        sessionsRef.current = [newSession];
        setSessionId(newId);
        sessionIdRef.current = newId;
        setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
      }
    }

    for (const scope of changedScopes) {
      ChatStorageService.dispatchChange(scope);
    }
  }, [ownScope, aggregateScopes]);

  // ─── Cross-component sync ────────────────────────────────────────────
  // When another useChat instance (widget ↔ chat assistant) modifies sessions,
  // re-read from storage so both stay in sync.

  useEffect(() => {
    const handleSessionChange = (e: Event) => {
      const { scope } = (e as CustomEvent).detail;
      // Only react to changes relevant to our scope
      if (!aggregateScopes && scope !== ownScope) return;

      const freshSessions = aggregateScopes
        ? ChatStorageService.loadAllScopedSessions()
        : ChatStorageService.loadSessionsFromScope(ownScope);

      // Avoid unnecessary re-renders if nothing changed
      const currentIds = sessionsRef.current.map(s => s.id).join(',');
      const freshIds = freshSessions.map(s => s.id).join(',');
      if (currentIds === freshIds) return;

      setSessions(freshSessions);
      sessionsRef.current = freshSessions;

      // If our active session was deleted externally, switch to latest or create new
      if (!freshSessions.find(s => s.id === sessionIdRef.current)) {
        if (freshSessions.length > 0) {
          const next = freshSessions[0];
          const nextScope = next.scope || ownScope;
          activeScopeRef.current = nextScope;
          setSessionId(next.id);
          sessionIdRef.current = next.id;
          setMessages(ChatStorageService.loadMessages(next.id, nextScope));
        } else {
          activeScopeRef.current = ownScope;
          const newId = ChatStorageService.generateSessionId();
          const fresh: ChatSession = {
            id: newId,
            title: 'New Chat',
            createdAt: new Date().toISOString(),
            lastMessageAt: new Date().toISOString(),
            messageCount: 0,
            scope: ownScope,
          };
          ChatStorageService.saveSessionsToScope([fresh], ownScope);
          setSessions([fresh]);
          sessionsRef.current = [fresh];
          setSessionId(newId);
          sessionIdRef.current = newId;
          setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
        }
      }
    };

    window.addEventListener('knowledgebot-sessions-changed', handleSessionChange);
    return () => window.removeEventListener('knowledgebot-sessions-changed', handleSessionChange);
  }, [aggregateScopes, ownScope]);

  return {
    sessionId,
    sessions,
    messages,
    setMessages,
    setSessionId,
    sessionIdRef,
    messagesRef,
    sessionsRef,
    activeScopeRef,
    createNewSession,
    switchSession,
    deleteSession,
    deleteAllSessions,
    deleteMultipleSessions,
    persistSessionUpdate,
  };
}
