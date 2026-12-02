import {
  BridgeError,
  buildDefaultRoomDoc,
  dispatchRoomActionBridge,
  reconcileDepartureBridge,
  type RoomBridgeInput,
} from './engine-dispatcher';

declare global {
  var YukMainBridge: {
    dispatchRoomActionJson: (rawJson: string) => string;
    reconcileDepartureJson: (rawJson: string) => string;
    buildDefaultRoomJson: (rawJson: string) => string;
  };
}

function formatBridgeError(err: unknown): string {
  if (err instanceof BridgeError) {
    return JSON.stringify({
      ok: false,
      status: err.status,
      error: err.message,
    });
  }
  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Terjadi kesalahan pada mesin permainan lokal.';
  return JSON.stringify({
    ok: false,
    status: 400,
    error: message,
  });
}

globalThis.YukMainBridge = {
  dispatchRoomActionJson(rawJson: string): string {
    try {
      const input = JSON.parse(rawJson) as RoomBridgeInput;
      const out = dispatchRoomActionBridge(input);
      return JSON.stringify(out);
    } catch (err) {
      return formatBridgeError(err);
    }
  },

  reconcileDepartureJson(rawJson: string): string {
    try {
      const input = JSON.parse(rawJson) as Omit<RoomBridgeInput, 'action' | 'payload'>;
      const out = reconcileDepartureBridge(input);
      return JSON.stringify(out);
    } catch (err) {
      return formatBridgeError(err);
    }
  },

  buildDefaultRoomJson(rawJson: string): string {
    try {
      const parsed = JSON.parse(rawJson) as {
        roomId: string;
        code: string;
        gameType: string;
        hostUid: string;
        nowMs: number;
      };
      const room = buildDefaultRoomDoc(parsed);
      return JSON.stringify({ ok: true, room });
    } catch (err) {
      return formatBridgeError(err);
    }
  },
};
