import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe
} from 'firebase/firestore';
import type {
  ChatMessage,
  ChatThread,
  FriendshipRecord,
  PublicChatProfile,
  PublicUser
} from '../../shared/types.ts';
import {
  db,
  handleFirestoreError,
  OperationType,
  sha256Hex
} from './firebase.ts';

function generateMessageId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `msg_${Date.now()}_${hex}`;
}

function timestampToMs(val: unknown): number {
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function wrapSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError: (err: Error) => void
): void {
  try {
    handleFirestoreError(error, operationType, path);
  } catch (wrapped) {
    onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
  }
}

export async function deriveFriendCode(uid: string): Promise<string> {
  const hash = await sha256Hex(uid);
  return `ICT-${hash.slice(0, 6).toUpperCase()}`;
}

export function getPairId(
  uidA: string,
  uidB: string
): { pairId: string; participantIds: [string, string] } {
  if (uidA === uidB) {
    throw new Error('You cannot add yourself as a friend.');
  }
  const participantIds: [string, string] =
    uidA < uidB ? [uidA, uidB] : [uidB, uidA];
  return {
    pairId: `${participantIds[0]}_${participantIds[1]}`,
    participantIds
  };
}

export async function syncPublicProfileForUser(
  user: PublicUser
): Promise<PublicChatProfile> {
  const friendCode = await deriveFriendCode(user.id);
  const name = user.name.trim().slice(0, 100) || 'Student';
  const className = user.className.trim().slice(0, 64) || 'Unassigned';
  const path = `publicProfiles/${user.id}`;
  const ref = doc(db, 'publicProfiles', user.id);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data();
      if (
        existing.name === name &&
        existing.className === className &&
        existing.role === user.role &&
        existing.friendCode === friendCode &&
        existing.isDiscoverable === true
      ) {
        return {
          uid: user.id,
          name,
          role: user.role,
          className,
          friendCode,
          isDiscoverable: true,
          updatedAtMs: timestampToMs(existing.updatedAt)
        };
      }
      await updateDoc(ref, {
        name,
        className,
        friendCode,
        isDiscoverable: true,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        uid: user.id,
        name,
        role: user.role,
        className,
        friendCode,
        isDiscoverable: true,
        updatedAt: serverTimestamp()
      });
    }
    return {
      uid: user.id,
      name,
      role: user.role,
      className,
      friendCode,
      isDiscoverable: true,
      updatedAtMs: Date.now()
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const chatApi = {
  syncMyProfile: syncPublicProfileForUser,

  subscribeDirectory(
    onData: (profiles: PublicChatProfile[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe {
    const path = 'publicProfiles';
    const qRef = query(
      collection(db, 'publicProfiles'),
      where('isDiscoverable', '==', true)
    );
    return onSnapshot(
      qRef,
      (snap) => {
        const list: PublicChatProfile[] = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              uid: String(data.uid || d.id),
              name: String(data.name || 'Student'),
              role: (data.role === 'teacher' ? 'teacher' : 'student') as
                | 'student'
                | 'teacher',
              className: String(data.className || 'Unassigned'),
              friendCode: String(data.friendCode || ''),
              isDiscoverable: Boolean(data.isDiscoverable),
              updatedAtMs: timestampToMs(data.updatedAt)
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name));
        onData(list);
      },
      (error) => {
        wrapSnapshotError(error, OperationType.LIST, path, onError);
      }
    );
  },

  subscribeFriendships(
    uid: string,
    onData: (friendships: FriendshipRecord[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe {
    const path = 'friendships';
    const qRef = query(
      collection(db, 'friendships'),
      where('participantIds', 'array-contains', uid)
    );
    return onSnapshot(
      qRef,
      (snap) => {
        const list: FriendshipRecord[] = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            const rawParticipants = Array.isArray(data.participantIds)
              ? data.participantIds.map(String)
              : ['', ''];
            const participantIds: [string, string] = [
              rawParticipants[0] || '',
              rawParticipants[1] || ''
            ];
            return {
              id: String(data.id || d.id),
              participantIds,
              requesterId: String(data.requesterId || ''),
              recipientId: String(data.recipientId || ''),
              requesterName: String(data.requesterName || 'Student'),
              requesterClass: String(data.requesterClass || ''),
              recipientName: String(data.recipientName || 'Student'),
              recipientClass: String(data.recipientClass || ''),
              status: (data.status === 'accepted' ? 'accepted' : 'pending') as
                | 'pending'
                | 'accepted',
              createdAtMs: timestampToMs(data.createdAt),
              updatedAtMs: timestampToMs(data.updatedAt)
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        onData(list);
      },
      (error) => {
        wrapSnapshotError(error, OperationType.LIST, path, onError);
      }
    );
  },

  subscribeUserChats(
    uid: string,
    onData: (chats: ChatThread[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe {
    const path = 'chats';
    const qRef = query(
      collection(db, 'chats'),
      where('participantIds', 'array-contains', uid)
    );
    return onSnapshot(
      qRef,
      (snap) => {
        const list: ChatThread[] = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            const rawParticipants = Array.isArray(data.participantIds)
              ? data.participantIds.map(String)
              : ['', ''];
            const participantIds: [string, string] = [
              rawParticipants[0] || '',
              rawParticipants[1] || ''
            ];
            return {
              id: String(data.id || d.id),
              participantIds,
              lastMessageText: String(data.lastMessageText || ''),
              lastMessageSenderId: String(data.lastMessageSenderId || ''),
              lastMessageAtMs: timestampToMs(data.lastMessageAt),
              updatedAtMs: timestampToMs(data.updatedAt)
            };
          })
          .sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
        onData(list);
      },
      (error) => {
        wrapSnapshotError(error, OperationType.LIST, path, onError);
      }
    );
  },

  subscribeChatMessages(
    chatId: string,
    uid: string,
    onData: (messages: ChatMessage[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe {
    const path = `chats/${chatId}/messages`;
    const qRef = query(
      collection(db, 'chats', chatId, 'messages'),
      where('participantIds', 'array-contains', uid)
    );
    return onSnapshot(
      qRef,
      (snap) => {
        const list: ChatMessage[] = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            const rawParticipants = Array.isArray(data.participantIds)
              ? data.participantIds.map(String)
              : ['', ''];
            const participantIds: [string, string] = [
              rawParticipants[0] || '',
              rawParticipants[1] || ''
            ];
            return {
              id: String(data.id || d.id),
              chatId: String(data.chatId || chatId),
              participantIds,
              senderId: String(data.senderId || ''),
              senderName: String(data.senderName || 'Student'),
              text: String(data.text || ''),
              createdAtMs: timestampToMs(data.createdAt)
            };
          })
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
        onData(list);
      },
      (error) => {
        wrapSnapshotError(error, OperationType.LIST, path, onError);
      }
    );
  },

  async sendFriendRequest(
    currentUser: PublicUser,
    target: PublicChatProfile
  ): Promise<{ friendshipId: string; autoAccepted: boolean }> {
    const { pairId, participantIds } = getPairId(currentUser.id, target.uid);
    await syncPublicProfileForUser(currentUser);

    const path = `friendships/${pairId}`;
    const ref = doc(db, 'friendships', pairId);

    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (existingData.status === 'accepted') {
          throw new Error(`You and ${target.name} are already friends.`);
        }
        if (existingData.recipientId === currentUser.id) {
          await updateDoc(ref, {
            status: 'accepted',
            updatedAt: serverTimestamp()
          });
          return { friendshipId: pairId, autoAccepted: true };
        }
        throw new Error(`Friend request already sent to ${target.name}.`);
      }

      await setDoc(ref, {
        id: pairId,
        participantIds,
        requesterId: currentUser.id,
        recipientId: target.uid,
        requesterName: currentUser.name.trim().slice(0, 100),
        requesterClass: currentUser.className.trim().slice(0, 64) || 'Unassigned',
        recipientName: target.name.trim().slice(0, 100),
        recipientClass: target.className.trim().slice(0, 64) || 'Unassigned',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      return { friendshipId: pairId, autoAccepted: false };
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('already friends') ||
          error.message.includes('Friend request already sent'))
      ) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async acceptFriendRequest(friendshipId: string): Promise<void> {
    const path = `friendships/${friendshipId}`;
    try {
      await updateDoc(doc(db, 'friendships', friendshipId), {
        status: 'accepted',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async removeOrDeclineFriendship(friendshipId: string): Promise<void> {
    const path = `friendships/${friendshipId}`;
    try {
      await deleteDoc(doc(db, 'friendships', friendshipId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async sendChatMessage(
    chatId: string,
    participantIds: [string, string],
    sender: PublicUser,
    rawText: string
  ): Promise<void> {
    const text = rawText.trim().slice(0, 1000);
    if (!text) {
      throw new Error('Please enter a message before sending.');
    }

    const messageId = generateMessageId();
    const path = `chats/${chatId}/messages/${messageId}`;
    const chatRef = doc(db, 'chats', chatId);
    const msgRef = doc(db, 'chats', chatId, 'messages', messageId);

    try {
      const batch = writeBatch(db);
      batch.set(chatRef, {
        id: chatId,
        participantIds,
        lastMessageText: text,
        lastMessageSenderId: sender.id,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(msgRef, {
        id: messageId,
        chatId,
        participantIds,
        senderId: sender.id,
        senderName: sender.name.trim().slice(0, 100) || 'Student',
        text,
        createdAt: serverTimestamp()
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};
