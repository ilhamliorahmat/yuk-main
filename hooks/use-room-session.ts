'use client';

import { useEffect, useState } from 'react';
import type {
  ChatMessage,
  PlayerSecretDoc,
  PresenceEntry,
  RoomDoc,
  RoomPlayerDoc,
} from '@/lib/games/types';
import {
  ApiRequestError,
  apiFetch,
  buildPhpApiUrl,
  buildRoomWebSocketUrl,
  subscribeRoomMutation,
} from '@/lib/platform/api-client';

interface OnlineRoomSnapshotPayload {
  unchanged?: boolean;
  version?: number;
  wsSupported?: boolean;
  room?: RoomDoc;
  players?: RoomPlayerDoc[];
  mySecretsBySeat?: Record<string, PlayerSecretDoc | null>;
  revealedSecrets?: Record<string, PlayerSecretDoc>;
  messages?: ChatMessage[];
  presence?: Record<string, PresenceEntry>;
}

interface OnlineSessionState {
  key: string;
  loaded: boolean;
  missing: boolean;
  room: RoomDoc | null;
  players: RoomPlayerDoc[];
  mySecretsBySeat: Record<string, PlayerSecretDoc | null>;
  revealedSecrets: Record<string, PlayerSecretDoc>;
  messages: ChatMessage[];
  presence: Record<string, PresenceEntry>;
}

const EMPTY_ONLINE_STATE: OnlineSessionState = {
  key: '',
  loaded: false,
  missing: false,
  room: null,
  players: [],
  mySecretsBySeat: {},
  revealedSecrets: {},
  messages: [],
  presence: {},
};

const HEARTBEAT_INTERVAL_MS = 7000;

export function useRoomSession(params: {
  roomId: string | null;
  uid: string | null;
  displayName: string | null;
  activeSeatUid?: string | null;
  isStageDisplay?: boolean;
}) {
  const { roomId, uid, activeSeatUid, isStageDisplay = false } = params;
  const effectiveSecretUid = activeSeatUid || uid;
  const sessionKey = roomId && uid ? `${roomId}:${uid}:${isStageDisplay ? '1' : '0'}` : '';

  const [onlineState, setOnlineState] = useState<OnlineSessionState>(EMPTY_ONLINE_STATE);

  // Subscribe to adaptive HTTP polling + optional WebSocket push (on Yuk Main Host Android)
  useEffect(() => {
    if (!roomId || !uid) return;

    const currentKey = `${roomId}:${uid}:${isStageDisplay ? '1' : '0'}`;
    let closed = false;
    let pollTimer: number | null = null;
    let wsReconnectTimer: number | null = null;
    let ws: WebSocket | null = null;
    let wsEnabled = false;
    let wsBackoffAttempt = 0;
    let inFlight = false;
    let pendingSyncMode: 'none' | 'incremental' | 'full' = 'none';
    let latestVersion = 0;
    let lastPresenceSignature = '';
    let lastHeartbeatAtMs = 0;
    let currentStatus: string = 'lobby';
    let consecutiveErrors = 0;

    const nextPollDelayMs = (): number => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return 8000;
      }
      if (consecutiveErrors > 0) {
        return Math.min(8000, 1500 * Math.pow(1.6, consecutiveErrors));
      }
      return currentStatus === 'lobby' || currentStatus === 'round_end' ? 2200 : 1400;
    };

    const scheduleNext = () => {
      if (closed) return;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      pollTimer = window.setTimeout(() => {
        void pollOnce(false);
      }, nextPollDelayMs());
    };

    const ensureWebSocketConnected = () => {
      if (closed || !wsEnabled || ws || typeof WebSocket === 'undefined') return;
      const wsUrl = buildRoomWebSocketUrl(roomId);
      if (!wsUrl) return;

      try {
        const socket = new WebSocket(wsUrl);
        ws = socket;

        socket.onopen = () => {
          wsBackoffAttempt = 0;
        };

        socket.onmessage = (event) => {
          if (closed) return;
          try {
            const msg = JSON.parse(String(event.data ?? '{}')) as {
              type?: string;
              version?: number;
            };
            if (msg.type === 'version') {
              if (typeof msg.version !== 'number' || msg.version > latestVersion) {
                if (pollTimer !== null) window.clearTimeout(pollTimer);
                void pollOnce(false, true);
              }
            }
          } catch {
            // Ignore malformed push frames
          }
        };

        socket.onclose = () => {
          if (ws === socket) {
            ws = null;
          }
          if (closed || !wsEnabled) return;
          const delay = Math.min(10000, 1000 * Math.pow(1.6, wsBackoffAttempt));
          wsBackoffAttempt = Math.min(6, wsBackoffAttempt + 1);
          if (wsReconnectTimer !== null) window.clearTimeout(wsReconnectTimer);
          wsReconnectTimer = window.setTimeout(() => {
            ensureWebSocketConnected();
          }, delay);
        };

        socket.onerror = () => {
          try {
            socket.close();
          } catch {
            // Ignore close failure
          }
        };
      } catch {
        ws = null;
      }
    };

    const pollOnce = async (forceFullSnapshot: boolean, immediate = forceFullSnapshot) => {
      if (closed) return;
      if (inFlight) {
        if (forceFullSnapshot) {
          pendingSyncMode = 'full';
        } else if (immediate && pendingSyncMode === 'none') {
          pendingSyncMode = 'incremental';
        }
        return;
      }

      inFlight = true;
      const now = Date.now();
      const sendHeartbeat = forceFullSnapshot || now - lastHeartbeatAtMs >= HEARTBEAT_INTERVAL_MS;
      if (sendHeartbeat) {
        lastHeartbeatAtMs = now;
      }

      try {
        const snap = await apiFetch<OnlineRoomSnapshotPayload>(
          buildPhpApiUrl('rooms/snapshot', {
            roomId,
            stage: isStageDisplay ? 1 : 0,
            heartbeat: sendHeartbeat ? 1 : 0,
            sinceVersion: forceFullSnapshot ? 0 : latestVersion,
          }),
          { timeoutMs: 5000 },
        );
        if (closed) return;
        consecutiveErrors = 0;

        if (snap.wsSupported === true) {
          wsEnabled = true;
          ensureWebSocketConnected();
        }

        // Ignore stale out-of-order snapshots from slower overlapping requests
        if (typeof snap.version === 'number' && snap.version > 0 && snap.version < latestVersion) {
          return;
        }

        if (typeof snap.version === 'number' && snap.version > latestVersion) {
          latestVersion = snap.version;
        }

        if (snap.unchanged) {
          if (snap.presence) {
            const nextPresence = snap.presence;
            const nextPresenceSig = JSON.stringify(nextPresence);
            if (nextPresenceSig !== lastPresenceSignature) {
              lastPresenceSignature = nextPresenceSig;
              setOnlineState((prev) =>
                prev.key === currentKey ? { ...prev, presence: nextPresence } : prev,
              );
            }
          }
        } else if (snap.room) {
          currentStatus = snap.room.status;
          const nextPresence = snap.presence ?? {};
          lastPresenceSignature = JSON.stringify(nextPresence);
          setOnlineState({
            key: currentKey,
            loaded: true,
            missing: false,
            room: snap.room,
            players: snap.players ?? [],
            mySecretsBySeat: snap.mySecretsBySeat ?? {},
            revealedSecrets: snap.revealedSecrets ?? {},
            messages: snap.messages ?? [],
            presence: nextPresence,
          });
        }
      } catch (err) {
        if (closed) return;
        if (
          err instanceof ApiRequestError &&
          (err.status === 404 || err.status === 403 || err.status === 401)
        ) {
          setOnlineState({
            ...EMPTY_ONLINE_STATE,
            key: currentKey,
            loaded: true,
            missing: true,
          });
          return;
        }
        consecutiveErrors = Math.min(5, consecutiveErrors + 1);
      } finally {
        inFlight = false;
        if (!closed) {
          if (pendingSyncMode !== 'none') {
            const mode = pendingSyncMode;
            pendingSyncMode = 'none';
            void pollOnce(mode === 'full', true);
          } else {
            scheduleNext();
          }
        }
      }
    };

    const unsubMutation = subscribeRoomMutation(roomId, () => {
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      void pollOnce(latestVersion === 0, true);
    });

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        if (pollTimer !== null) window.clearTimeout(pollTimer);
        void pollOnce(latestVersion === 0, true);
      }
    };

    const handleOnline = () => {
      if (wsEnabled && !ws) {
        ensureWebSocketConnected();
      }
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      void pollOnce(latestVersion === 0, true);
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
    }

    void pollOnce(true);

    return () => {
      closed = true;
      unsubMutation();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
      }
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      if (wsReconnectTimer !== null) window.clearTimeout(wsReconnectTimer);
      if (ws) {
        try {
          ws.close();
        } catch {
          // Ignore close error
        }
        ws = null;
      }
    };
  }, [roomId, uid, isStageDisplay]);

  const activeOnline = onlineState.key === sessionKey ? onlineState : EMPTY_ONLINE_STATE;

  const room = activeOnline.room;
  const roomMissing = activeOnline.missing;
  const loadingRoom = Boolean(sessionKey) && !activeOnline.loaded;
  const players = activeOnline.players;

  const mySecret =
    !isStageDisplay && effectiveSecretUid && room?.status !== 'lobby'
      ? (activeOnline.mySecretsBySeat[effectiveSecretUid] ?? null)
      : null;

  const revealedSecrets = room?.status === 'round_end' ? activeOnline.revealedSecrets : {};
  const messages = activeOnline.messages;
  const presence = activeOnline.presence;

  return {
    room,
    players,
    mySecret,
    revealedSecrets,
    messages,
    presence,
    loadingRoom,
    roomMissing,
  };
}
