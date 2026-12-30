import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, ImagePlus, Check, CheckCheck, Phone, Circle, X, Loader2 } from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { getSocket } from '../services/socket';
import { useToast } from '../context/ToastContext';

export function ChatPanel({ thread, onMessageSent }) {
  const currentUser = readUser();
  const { showToast } = useToast();
  const threadId = thread?.bookingId || thread?.id;

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherOnline, setOtherOnline] = useState(Boolean(thread?.isOnline));

  const endRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setOtherOnline(Boolean(thread?.isOnline));
  }, [thread?.isOnline, threadId]);

  const loadMessages = useCallback(async () => {
    if (!threadId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api(`chat/${threadId}/messages`);
      setMessages(unwrapItems(res));
    } catch (err) {
      setError(err.message || 'Could not load chat messages.');
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    if (!threadId) return;
    loadMessages();

    const socket = getSocket();
    if (!socket) return;

    socket.emit('chat:join', { conversationId: threadId, bookingId: threadId });

    const onNewMessage = (msg) => {
      const msgRoom = String(msg?.conversationId || msg?.bookingId || '');
      if (msgRoom !== String(threadId)) return;
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
        return [...prev, msg];
      });
      const senderId = String(msg?.senderId?._id || msg?.senderId || '');
      if (senderId && senderId !== String(currentUser?.id)) {
        api(`chat/${threadId}/read`, { method: 'PATCH' }).catch(() => {});
        socket.emit('chat:mark_read', { conversationId: threadId, bookingId: threadId });
      }
      if (onMessageSent) onMessageSent(msg);
    };

    const onTyping = (payload) => {
      const room = String(payload?.conversationId || payload?.bookingId || '');
      if (room !== String(threadId)) return;
      if (String(payload?.userId) === String(currentUser?.id)) return;
      setOtherTyping(Boolean(payload?.isTyping));
    };

    const onRead = (payload) => {
      const room = String(payload?.conversationId || payload?.bookingId || '');
      if (room !== String(threadId)) return;
      if (String(payload?.readerId) === String(currentUser?.id)) return;
      setMessages((prev) =>
        prev.map((m) => (!m.readAt ? { ...m, readAt: payload.readAt || new Date().toISOString() } : m))
      );
    };

    const onUserOnline = ({ userId }) => {
      if (thread?.otherUserId && String(userId) === String(thread.otherUserId)) {
        setOtherOnline(true);
      }
    };

    const onUserOffline = ({ userId }) => {
      if (thread?.otherUserId && String(userId) === String(thread.otherUserId)) {
        setOtherOnline(false);
      }
    };

    socket.on('chat:new_message', onNewMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:messages_read', onRead);
    socket.on('user:online', onUserOnline);
    socket.on('user:offline', onUserOffline);

    return () => {
      socket.emit('chat:leave', { conversationId: threadId, bookingId: threadId });
      socket.off('chat:new_message', onNewMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:messages_read', onRead);
      socket.off('user:online', onUserOnline);
      socket.off('user:offline', onUserOffline);
    };
  }, [threadId, thread?.otherUserId, currentUser?.id, loadMessages, onMessageSent]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, otherTyping]);

  useEffect(() => {
    return () => {
      if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    };
  }, [attachmentPreview]);

  const emitTypingState = (isTyping) => {
    const socket = getSocket({ connectIfMissing: false });
    if (socket && threadId) {
      socket.emit('chat:typing', {
        conversationId: threadId,
        bookingId: threadId,
        isTyping,
      });
    }
  };

  const handleTextChange = (value) => {
    setText(value);
    emitTypingState(Boolean(value.trim()));
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => emitTypingState(false), 2000);
  };

  const handleSelectImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Only image files can be sent in chat.', 'error');
      return;
    }
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachmentFile(file);
    setAttachmentPreview(URL.createObjectURL(file));
  };

  const clearAttachment = () => {
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachmentFile(null);
    setAttachmentPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if ((!trimmed && !attachmentFile) || sending || !threadId) return;

    setSending(true);
    emitTypingState(false);

    try {
      let body;
      if (attachmentFile) {
        const fd = new FormData();
        if (trimmed) fd.append('message', trimmed);
        fd.append('image', attachmentFile);
        body = fd;
      } else {
        body = { message: trimmed };
      }

      const res = await api(`chat/${threadId}/messages`, {
        method: 'POST',
        body,
      });
      const saved = res?.data ?? res;
      if (saved && saved._id) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(saved._id)) ? prev : [...prev, saved]
        );
      }
      setText('');
      clearAttachment();
      if (onMessageSent) onMessageSent(saved);
    } catch (err) {
      showToast(err.message || 'Failed to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (!thread) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[380px] p-8 text-center text-slate-500">
        <p className="text-sm font-bold text-slate-700">Select a conversation to start messaging</p>
        <p className="text-xs text-slate-500 mt-1">
          Messages update live with typing indicators, online status, and read receipts.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-[460px] max-h-[75vh] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5E7EB] bg-[#F8FAFC]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate m-0">
              {thread.name}
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                otherOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200/70 text-slate-600'
              }`}
            >
              <Circle
                size={7}
                className={otherOnline ? 'fill-emerald-500 text-emerald-500' : 'fill-slate-400 text-slate-400'}
              />
              {otherOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <p className="text-xs font-medium text-slate-500 truncate m-0">
            {thread.role || 'Member'}
            {otherTyping && <span className="ml-2 text-[#C8102E] font-bold">typing...</span>}
          </p>
        </div>

        {thread.phone && (
          <a
            href={`tel:${thread.phone}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E] transition-colors shrink-0"
          >
            <Phone size={13} />
            Call
          </a>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#faf9f7]">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 text-sm gap-2">
            <Loader2 size={18} className="animate-spin" /> Loading messages...
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-sm text-slate-500">
            No messages yet. Say hello to start the conversation.
          </div>
        ) : (
          messages.map((m) => {
            const senderId = String(m?.senderId?._id || m?.senderId || '');
            const isMine = senderId === String(currentUser?.id);
            return (
              <div
                key={m._id || `${m.createdAt}-${senderId}`}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                    isMine
                      ? 'bg-[#C8102E] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                  }`}
                >
                  {!isMine && m.senderId?.name && (
                    <span className="block text-[11px] font-bold text-slate-500 mb-0.5">
                      {m.senderId.name}
                    </span>
                  )}
                  {m.attachmentUrl && /^(https:\/\/|http:\/\/|\/uploads\/)/i.test(m.attachmentUrl) && (
                    <a
                      href={m.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block mb-1.5 rounded-lg overflow-hidden border border-black/10"
                    >
                      <img
                        src={m.attachmentUrl}
                        alt="Chat attachment"
                        width={320}
                        height={224}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="max-h-56 w-auto object-cover"
                      />
                    </a>
                  )}
                  {m.message && <p className="m-0 whitespace-pre-wrap break-words">{m.message}</p>}
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      isMine ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    <span>
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                    {isMine &&
                      (m.readAt ? (
                        <CheckCheck size={12} className="text-emerald-200" />
                      ) : (
                        <Check size={12} />
                      ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Attachment preview */}
      {attachmentPreview && (
        <div className="px-4 py-2 bg-[#F8FAFC] border-t border-[#E5E7EB] flex items-center gap-3">
          <img
            src={attachmentPreview}
            alt="Preview"
            width={48}
            height={48}
            className="w-12 h-12 rounded-lg object-cover border border-[#E5E7EB]"
          />
          <span className="text-xs font-medium text-[#4B5563] truncate flex-1">
            {attachmentFile?.name}
          </span>
          <button
            type="button"
            aria-label="Remove attachment"
            onClick={clearAttachment}
            className="p-1 rounded-md text-[#4B5563] hover:text-red-600 hover:bg-red-50"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#E5E7EB] flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleSelectImage}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Attach image"
          aria-label="Attach image"
          className="p-2.5 rounded-xl border border-[#E5E7EB] text-[#4B5563] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors shrink-0"
        >
          <ImagePlus size={18} />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Type a message..."
          maxLength={2000}
          className="flex-1 h-10 px-3.5 rounded-xl border border-[#E5E7EB] text-sm text-[#111827] focus:border-[#C8102E]"
        />
        <button
          type="submit"
          disabled={sending || (!text.trim() && !attachmentFile)}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#C8102E] text-white text-sm font-bold hover:bg-[#9E0B22] disabled:opacity-50 transition-colors shrink-0"
        >
          <Send size={15} />
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
