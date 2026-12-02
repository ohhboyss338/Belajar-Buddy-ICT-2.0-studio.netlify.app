import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  Search,
  Send,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import type {
  ChatMessage,
  ChatThread,
  FriendshipRecord,
  PublicChatProfile,
  PublicUser
} from '../../shared/types.ts';
import { chatApi, deriveFriendCode } from '../lib/chatApi.ts';
import { mapFirebaseAuthError } from '../lib/firebase.ts';

interface FriendsChatViewProps {
  currentUser: PublicUser;
}

type LeftTab = 'friends' | 'requests' | 'discover';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ICT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatMessageTime(ms: number): string {
  const date = new Date(ms);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function FriendsChatView({ currentUser }: FriendsChatViewProps) {
  const [myFriendCode, setMyFriendCode] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [directory, setDirectory] = useState<PublicChatProfile[]>([]);
  const [friendships, setFriendships] = useState<FriendshipRecord[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [leftTab, setLeftTab] = useState<LeftTab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [friendFilter, setFriendFilter] = useState('');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [lastSeenAtMap, setLastSeenAtMap] = useState<Record<string, number>>({});

  const [composerText, setComposerText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [busyFriendshipKey, setBusyFriendshipKey] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatPanelRef = useRef<HTMLElement | null>(null);

  function selectFriendForChat(chatId: string) {
    setSelectedChatId(chatId);
    setConfirmRemoveId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        chatPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  // Sync own public profile and subscribe to real-time directory, friendships, and chat threads
  useEffect(() => {
    let active = true;

    void deriveFriendCode(currentUser.id).then((code) => {
      if (active) setMyFriendCode(code);
    });

    void chatApi.syncMyProfile(currentUser).catch((err) => {
      if (active) {
        setErrorMsg(
          mapFirebaseAuthError(err, 'Could not sync your classmate profile.')
        );
      }
    });

    const unsubDirectory = chatApi.subscribeDirectory(
      (profiles) => setDirectory(profiles),
      (err) =>
        setErrorMsg(
          mapFirebaseAuthError(err, 'Could not load classmate directory.')
        )
    );

    const unsubFriendships = chatApi.subscribeFriendships(
      currentUser.id,
      (items) => setFriendships(items),
      (err) =>
        setErrorMsg(
          mapFirebaseAuthError(err, 'Could not load friends list.')
        )
    );

    const unsubChats = chatApi.subscribeUserChats(
      currentUser.id,
      (threads) => setChats(threads),
      (err) =>
        setErrorMsg(
          mapFirebaseAuthError(err, 'Could not load conversations.')
        )
    );

    return () => {
      active = false;
      unsubDirectory();
      unsubFriendships();
      unsubChats();
    };
  }, [currentUser]);

  const profileByUid = useMemo(() => {
    const map = new Map<string, PublicChatProfile>();
    for (const p of directory) {
      map.set(p.uid, p);
    }
    return map;
  }, [directory]);

  const chatById = useMemo(() => {
    const map = new Map<string, ChatThread>();
    for (const c of chats) {
      map.set(c.id, c);
    }
    return map;
  }, [chats]);

  const friendshipByOtherUid = useMemo(() => {
    const map = new Map<string, FriendshipRecord>();
    for (const f of friendships) {
      const otherId =
        f.requesterId === currentUser.id ? f.recipientId : f.requesterId;
      map.set(otherId, f);
    }
    return map;
  }, [friendships, currentUser.id]);

  const incomingRequests = useMemo(() => {
    return friendships.filter(
      (f) => f.status === 'pending' && f.recipientId === currentUser.id
    );
  }, [friendships, currentUser.id]);

  const outgoingRequests = useMemo(() => {
    return friendships.filter(
      (f) => f.status === 'pending' && f.requesterId === currentUser.id
    );
  }, [friendships, currentUser.id]);

  const acceptedFriends = useMemo(() => {
    const items = friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const otherUid =
          f.requesterId === currentUser.id ? f.recipientId : f.requesterId;
        const liveProfile = profileByUid.get(otherUid);
        const fallbackName =
          f.requesterId === currentUser.id ? f.recipientName : f.requesterName;
        const fallbackClass =
          f.requesterId === currentUser.id ? f.requesterClass : f.requesterClass;
        const chat = chatById.get(f.id);

        return {
          friendship: f,
          otherUid,
          name: liveProfile?.name || fallbackName,
          className: liveProfile?.className || fallbackClass,
          role: liveProfile?.role || ('student' as const),
          friendCode: liveProfile?.friendCode || '',
          chat
        };
      });

    items.sort((a, b) => {
      const aTime = a.chat?.lastMessageAtMs || 0;
      const bTime = b.chat?.lastMessageAtMs || 0;
      if (aTime !== bTime) return bTime - aTime;
      return a.name.localeCompare(b.name);
    });

    return items;
  }, [friendships, currentUser.id, profileByUid, chatById]);

  const filteredAcceptedFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    if (!q) return acceptedFriends;
    return acceptedFriends.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q) ||
        item.friendCode.toLowerCase().includes(q)
    );
  }, [acceptedFriends, friendFilter]);

  const activeFriend = useMemo(() => {
    if (!selectedChatId) return null;
    return (
      acceptedFriends.find((item) => item.friendship.id === selectedChatId) ||
      null
    );
  }, [acceptedFriends, selectedChatId]);

  // Clear selection if friendship was removed
  useEffect(() => {
    if (selectedChatId && !activeFriend) {
      setSelectedChatId(null);
      setMessages([]);
      setConfirmRemoveId(null);
    }
  }, [selectedChatId, activeFriend]);

  // Subscribe to real-time messages for the active accepted friendship chat
  useEffect(() => {
    if (!activeFriend) {
      setMessages([]);
      return;
    }

    const chatId = activeFriend.friendship.id;
    setLastSeenAtMap((prev) => ({
      ...prev,
      [chatId]: Date.now()
    }));

    const unsubMessages = chatApi.subscribeChatMessages(
      chatId,
      currentUser.id,
      (list) => {
        setMessages(list);
        setLastSeenAtMap((prev) => ({
          ...prev,
          [chatId]: Date.now()
        }));
      },
      (err) => {
        setErrorMsg(
          mapFirebaseAuthError(err, 'Could not load real-time chat messages.')
        );
      }
    );

    return () => {
      unsubMessages();
    };
  }, [activeFriend?.friendship.id, currentUser.id]);

  // Smooth scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeFriend?.friendship.id]);

  const discoverablePeers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory.filter((p) => {
      if (p.uid === currentUser.id) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        p.friendCode.toLowerCase().includes(q)
      );
    });
  }, [directory, currentUser.id, searchQuery]);

  async function handleCopyCode() {
    if (!myFriendCode) return;
    try {
      await navigator.clipboard.writeText(myFriendCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setNoticeMsg(`Your Friend Code is ${myFriendCode}`);
    }
  }

  async function handleSendRequest(target: PublicChatProfile) {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusyFriendshipKey(target.uid);
    try {
      const res = await chatApi.sendFriendRequest(currentUser, target);
      if (res.autoAccepted) {
        setNoticeMsg(`You and ${target.name} are now friends!`);
        selectFriendForChat(res.friendshipId);
        setLeftTab('friends');
      } else {
        setNoticeMsg(`Friend request sent to ${target.name}.`);
      }
    } catch (err) {
      setErrorMsg(
        mapFirebaseAuthError(err, 'Unable to send friend request.')
      );
    } finally {
      setBusyFriendshipKey(null);
    }
  }

  async function handleAcceptRequest(f: FriendshipRecord) {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusyFriendshipKey(f.id);
    try {
      await chatApi.acceptFriendRequest(f.id);
      const senderProfile = profileByUid.get(f.requesterId);
      setNoticeMsg(
        `Accepted friend request from ${senderProfile?.name || f.requesterName}.`
      );
      selectFriendForChat(f.id);
      setLeftTab('friends');
    } catch (err) {
      setErrorMsg(
        mapFirebaseAuthError(err, 'Unable to accept friend request.')
      );
    } finally {
      setBusyFriendshipKey(null);
    }
  }

  async function handleRemoveOrDecline(friendshipId: string, label: string) {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusyFriendshipKey(friendshipId);
    try {
      await chatApi.removeOrDeclineFriendship(friendshipId);
      setConfirmRemoveId(null);
      if (selectedChatId === friendshipId) {
        setSelectedChatId(null);
      }
      setNoticeMsg(label);
    } catch (err) {
      setErrorMsg(
        mapFirebaseAuthError(err, 'Unable to update friendship.')
      );
    } finally {
      setBusyFriendshipKey(null);
    }
  }

  async function handleSendMessage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeFriend || sendingMessage) return;

    const trimmed = composerText.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setSendingMessage(true);
    try {
      await chatApi.sendChatMessage(
        activeFriend.friendship.id,
        activeFriend.friendship.participantIds,
        currentUser,
        trimmed
      );
      setComposerText('');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, 'Could not send message.'));
    } finally {
      setSendingMessage(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98BEB6]">
            <span className="font-semibold text-[#5EEAD4]">
              Real-Time Study Chat
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {acceptedFriends.length}{' '}
              {acceptedFriends.length === 1 ? 'Friend' : 'Friends'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {incomingRequests.length} Incoming{' '}
              {incomingRequests.length === 1 ? 'Request' : 'Requests'}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#E9F5F2] [text-wrap:balance]">
            Friends & Real-Time Classroom Chat
          </h1>
          <p className="text-sm text-[#98BEB6]">
            Add classmates by name, class, or Friend Code and chat live while revising ICT 0417.
          </p>
        </div>

        {/* My Friend Code Box */}
        <div className="bg-[#091E1C] border border-[#255A54] rounded-xl px-4 py-3 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-[#98BEB6]">
              Your Friend Code
            </div>
            <div className="font-mono text-lg font-bold tracking-wider text-[#5EEAD4]">
              {myFriendCode || 'Loading...'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            disabled={!myFriendCode}
            className="px-3 py-2 rounded-lg bg-[#133C38] hover:bg-[#194E49] border border-[#255A54] text-xs font-semibold text-[#E9F5F2] flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5EEAD4]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#5EEAD4]" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Feedback Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#2D101B] border border-[#881337] text-[#FECDD3] text-sm flex items-start justify-between gap-3"
        >
          <span className="break-words">{errorMsg}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setErrorMsg(null)}
            className="text-[#FDA4AF] hover:text-[#FFF1F2] shrink-0 cursor-pointer mt-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {noticeMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#0D3833] border border-[#1F6B62] text-[#99F6E4] text-sm flex items-center justify-between gap-3">
          <span>{noticeMsg}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNoticeMsg(null)}
            className="text-[#5EEAD4] hover:text-[#E9F5F2] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Two-Column Social & Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Friends, Requests, and Add Friends */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-[#0E2927] border border-[#1E4D48] rounded-2xl flex flex-col overflow-hidden min-h-[540px]">
          {/* Tabs */}
          <div className="p-2 border-b border-[#1E4D48] bg-[#0B2220] grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setLeftTab('friends')}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'friends'
                  ? 'bg-[#14B8A6] text-[#051B19]'
                  : 'text-[#98BEB6] hover:bg-[#133633] hover:text-[#E9F5F2]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Friends ({acceptedFriends.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('requests')}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'requests'
                  ? 'bg-[#14B8A6] text-[#051B19]'
                  : 'text-[#98BEB6] hover:bg-[#133633] hover:text-[#E9F5F2]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                Requests
                {incomingRequests.length > 0
                  ? ` (${incomingRequests.length})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('discover')}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'discover'
                  ? 'bg-[#14B8A6] text-[#051B19]'
                  : 'text-[#98BEB6] hover:bg-[#133633] hover:text-[#E9F5F2]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Friends</span>
            </button>
          </div>

          {/* Tab 1: Accepted Friends & Active Chats */}
          {leftTab === 'friends' && (
            <div className="flex-1 flex flex-col">
              <div className="p-3 border-b border-[#1E4D48]">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#6FA096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={friendFilter}
                    onChange={(e) => setFriendFilter(e.target.value)}
                    placeholder="Filter your friends..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#255A54] bg-[#091E1C] text-xs text-[#E9F5F2] placeholder:text-[#6FA096] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#183E3A]">
                {filteredAcceptedFriends.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#133C38] border border-[#1E4D48] text-[#5EEAD4] flex items-center justify-center mx-auto">
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-[#E9F5F2]">
                        {acceptedFriends.length === 0
                          ? 'No friends added yet'
                          : 'No matching friends'}
                      </div>
                      <p className="text-xs text-[#98BEB6]">
                        {acceptedFriends.length === 0
                          ? 'Search classmates in Add Friends or share your Friend Code to start chatting.'
                          : 'Try a different name or class filter.'}
                      </p>
                    </div>
                    {acceptedFriends.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setLeftTab('discover')}
                        className="px-3.5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Find Classmates</span>
                      </button>
                    )}
                  </div>
                ) : (
                  filteredAcceptedFriends.map((item) => {
                    const isSelected = selectedChatId === item.friendship.id;
                    const chat = item.chat;
                    const lastSeen = lastSeenAtMap[item.friendship.id] || 0;
                    const hasUnread =
                      Boolean(chat) &&
                      chat!.lastMessageSenderId !== currentUser.id &&
                      chat!.lastMessageAtMs > lastSeen &&
                      !isSelected;

                    return (
                      <button
                        key={item.friendship.id}
                        type="button"
                        onClick={() => selectFriendForChat(item.friendship.id)}
                        className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#133C38]'
                            : 'hover:bg-[#10302D]'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#091E1C] border border-[#255A54] text-[#5EEAD4] font-display font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(item.name)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#E9F5F2] truncate">
                              {item.name}
                            </span>
                            {chat ? (
                              <span className="text-[11px] font-mono text-[#6FA096] shrink-0">
                                {formatMessageTime(chat.lastMessageAtMs)}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#98BEB6] truncate">
                              {chat
                                ? `${
                                    chat.lastMessageSenderId === currentUser.id
                                      ? 'You: '
                                      : ''
                                  }${chat.lastMessageText}`
                                : `${
                                    item.role === 'teacher'
                                      ? 'Teacher'
                                      : `Class ${item.className}`
                                  } · Tap to chat`}
                            </p>
                            {hasUnread && (
                              <span className="px-1.5 py-0.5 rounded bg-[#14B8A6] text-[#051B19] text-[10px] font-bold shrink-0">
                                New
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Friend Requests (Incoming & Sent) */}
          {leftTab === 'requests' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#98BEB6]">
                  Incoming Requests ({incomingRequests.length})
                </h2>
                {incomingRequests.length === 0 ? (
                  <div className="p-4 rounded-xl border border-[#1E4D48] bg-[#091E1C] text-xs text-[#98BEB6]">
                    No incoming friend requests right now.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {incomingRequests.map((req) => {
                      const senderProfile = profileByUid.get(req.requesterId);
                      const displayName =
                        senderProfile?.name || req.requesterName;
                      const displayClass =
                        senderProfile?.className || req.requesterClass;
                      const isTeacher = senderProfile?.role === 'teacher';
                      const busy = busyFriendshipKey === req.id;

                      return (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-xl border border-[#255A54] bg-[#091E1C] space-y-3"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#133C38] text-[#5EEAD4] font-display font-bold text-xs flex items-center justify-center shrink-0">
                              {getInitials(displayName)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#E9F5F2] truncate">
                                {displayName}
                              </div>
                              <div className="text-xs text-[#98BEB6]">
                                {isTeacher
                                  ? 'Teacher'
                                  : `Class ${displayClass}`}
                                {senderProfile?.friendCode
                                  ? ` · ${senderProfile.friendCode}`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAcceptRequest(req)}
                              className="flex-1 px-3 py-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleRemoveOrDecline(
                                  req.id,
                                  `Declined request from ${displayName}.`
                                )
                              }
                              className="flex-1 px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#0E2927] hover:bg-[#153D39] text-[#E9F5F2] text-xs font-medium cursor-pointer disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#98BEB6]">
                  Sent Requests ({outgoingRequests.length})
                </h2>
                {outgoingRequests.length === 0 ? (
                  <div className="p-4 rounded-xl border border-[#1E4D48] bg-[#091E1C] text-xs text-[#98BEB6]">
                    You have no pending outgoing requests.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {outgoingRequests.map((req) => {
                      const targetProfile = profileByUid.get(req.recipientId);
                      const displayName =
                        targetProfile?.name || req.recipientName;
                      const displayClass =
                        targetProfile?.className || req.recipientClass;
                      const busy = busyFriendshipKey === req.id;

                      return (
                        <div
                          key={req.id}
                          className="p-3 rounded-xl border border-[#1E4D48] bg-[#091E1C] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#E9F5F2] truncate">
                              {displayName}
                            </div>
                            <div className="text-xs text-[#98BEB6]">
                              {targetProfile?.role === 'teacher'
                                ? 'Teacher'
                                : `Class ${displayClass}`}{' '}
                              · Waiting for acceptance
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleRemoveOrDecline(
                                req.id,
                                `Cancelled request to ${displayName}.`
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#255A54] bg-[#0E2927] hover:bg-[#153D39] text-xs text-[#E9F5F2] shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Discover Classmates & Add Friends */}
          {leftTab === 'discover' && (
            <div className="flex-1 flex flex-col">
              <div className="p-3 border-b border-[#1E4D48] space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#6FA096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, class (e.g. 10A), or ICT-code..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#255A54] bg-[#091E1C] text-xs text-[#E9F5F2] placeholder:text-[#6FA096] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                </div>
                <p className="text-[11px] text-[#98BEB6]">
                  Showing {discoverablePeers.length} classmate
                  {discoverablePeers.length === 1 ? '' : 's'} &amp; teachers
                </p>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#183E3A]">
                {discoverablePeers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#98BEB6]">
                    No classmates matched your search. Check the name or Friend Code and try again.
                  </div>
                ) : (
                  discoverablePeers.map((peer) => {
                    const relation = friendshipByOtherUid.get(peer.uid);
                    const busy =
                      busyFriendshipKey === peer.uid ||
                      (relation && busyFriendshipKey === relation.id);

                    return (
                      <div
                        key={peer.uid}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#091E1C] border border-[#255A54] text-[#5EEAD4] font-display font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(peer.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#E9F5F2] truncate">
                              {peer.name}
                            </div>
                            <div className="text-xs text-[#98BEB6] truncate">
                              {peer.role === 'teacher'
                                ? 'Teacher'
                                : `Class ${peer.className}`}{' '}
                              ·{' '}
                              <span className="font-mono text-[#5EEAD4]">
                                {peer.friendCode}
                              </span>
                            </div>
                          </div>
                        </div>

                        {!relation ? (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void handleSendRequest(peer)}
                            className="px-3 py-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Add Friend</span>
                          </button>
                        ) : relation.status === 'accepted' ? (
                          <button
                            type="button"
                            onClick={() => {
                              selectFriendForChat(relation.id);
                              setLeftTab('friends');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#133C38] hover:bg-[#194E49] border border-[#255A54] text-[#5EEAD4] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                        ) : relation.recipientId === currentUser.id ? (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void handleAcceptRequest(relation)}
                            className="px-3 py-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            Accept
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() =>
                              void handleRemoveOrDecline(
                                relation.id,
                                `Cancelled request to ${peer.name}.`
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#153D39] text-xs text-[#98BEB6] shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            Pending
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Right Column: Live Chat Window */}
        <section
          ref={chatPanelRef}
          className="lg:col-span-7 xl:col-span-8 bg-[#0E2927] border border-[#1E4D48] rounded-2xl flex flex-col overflow-hidden min-h-[540px] scroll-mt-24"
        >
          {!activeFriend ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#133C38] border border-[#1E4D48] text-[#5EEAD4] flex items-center justify-center">
                <MessageSquare className="w-7 h-7" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#E9F5F2]">
                  {acceptedFriends.length === 0
                    ? 'Start Building Your Study Circle'
                    : 'Select a Friend to Chat'}
                </h2>
                <p className="text-sm text-[#98BEB6]">
                  {acceptedFriends.length === 0
                    ? 'Open the Add Friends tab to send friend requests to classmates in your class or share your Friend Code.'
                    : 'Choose any accepted friend on the left to exchange live revision tips, discuss ICT topics, and stay connected.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {acceptedFriends.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedChatId(acceptedFriends[0].friendship.id)
                    }
                    className="px-4 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Chat with {acceptedFriends[0].name}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLeftTab('discover')}
                    className="px-4 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add Friends</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              <div className="px-5 py-4 border-b border-[#1E4D48] bg-[#0B2220] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#133C38] border border-[#255A54] text-[#5EEAD4] font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {getInitials(activeFriend.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold text-[#E9F5F2] truncate">
                      {activeFriend.name}
                    </div>
                    <div className="text-xs text-[#98BEB6] flex items-center gap-2">
                      <span>
                        {activeFriend.role === 'teacher'
                          ? 'Teacher'
                          : `Class ${activeFriend.className}`}
                      </span>
                      {activeFriend.friendCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#5EEAD4]">
                            {activeFriend.friendCode}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  {confirmRemoveId === activeFriend.friendship.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#FECDD3]">
                        Remove friend?
                      </span>
                      <button
                        type="button"
                        disabled={
                          busyFriendshipKey === activeFriend.friendship.id
                        }
                        onClick={() =>
                          void handleRemoveOrDecline(
                            activeFriend.friendship.id,
                            `Removed ${activeFriend.name} from friends.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#881337] hover:bg-[#9F1239] text-[#FFF1F2] text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveId(null)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#255A54] bg-[#0E2927] text-xs text-[#E9F5F2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmRemoveId(activeFriend.friendship.id)
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#153D39] text-xs font-medium text-[#98BEB6] hover:text-[#E9F5F2] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Remove Friend</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Message Stream */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#071716] max-h-[460px]">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-14 text-center space-y-2">
                    <div className="text-sm font-semibold text-[#E9F5F2]">
                      Start the conversation with {activeFriend.name}
                    </div>
                    <p className="text-xs text-[#98BEB6] max-w-sm">
                      Ask a question about Cambridge IGCSE ICT topics 1–11 or plan a quiz challenge together.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 border ${
                            isMine
                              ? 'bg-[#11423D] border-[#1F6B62] text-[#E9F5F2]'
                              : 'bg-[#0E2927] border-[#1E4D48] text-[#E9F5F2]'
                          }`}
                        >
                          <div className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                            {msg.text}
                          </div>
                        </div>
                        <div className="mt-1 px-1 text-[10px] font-mono text-[#6FA096]">
                          {isMine ? 'You' : msg.senderName} ·{' '}
                          {formatMessageTime(msg.createdAtMs)}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => void handleSendMessage(e)}
                className="p-4 border-t border-[#1E4D48] bg-[#0B2220] flex items-end gap-3"
              >
                <div className="flex-1 space-y-1">
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendMessage();
                      }
                    }}
                    placeholder={`Message ${activeFriend.name}... (Press Enter to send)`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#255A54] bg-[#091E1C] text-sm text-[#E9F5F2] placeholder:text-[#6FA096] focus:outline-none focus:ring-2 focus:ring-[#14B8A6] resize-none"
                  />
                  {composerText.length >= 700 && (
                    <div className="text-[11px] font-mono text-[#98BEB6] text-right">
                      {composerText.length}/1000
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!composerText.trim() || sendingMessage}
                  className="px-4 py-3 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingMessage ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
