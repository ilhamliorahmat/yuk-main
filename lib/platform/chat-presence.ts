'use client';

import { apiFetch, buildPhpApiUrl, notifyRoomMutated } from './api-client';

export async function sendRoomChatMessage(params: {
  roomId: string;
  senderUid: string;
  senderName: string;
  text: string;
  type?: 'chat' | 'system';
}): Promise<void> {
  const trimmedText = params.text.trim().slice(0, 500);
  if (!trimmedText) return;

  // System messages in Online Mode are generated authoritatively on the server
  if (params.type === 'system') return;

  await apiFetch(buildPhpApiUrl('rooms/chat'), {
    method: 'POST',
    body: JSON.stringify({ roomId: params.roomId, text: trimmedText }),
  });
  notifyRoomMutated(params.roomId);
}
