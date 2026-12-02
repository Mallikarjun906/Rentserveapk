import { useCallback, useEffect, useState } from 'react';
import { api, readUser, unwrapItems } from '../services/api';
import { getSocket } from '../services/socket';

export default function TransportChat({ bookingId, title = 'Trip messages' }) {
  const currentUser = readUser();
  const currentUserId = currentUser?.id || currentUser?._id;
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setMessages(unwrapItems(await api(`transport-bookings/${bookingId}/messages`)));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [bookingId]);

  useEffect(() => {
    load();
    const socket = getSocket();
    socket?.emit('chat:join', { bookingId });

    const onMessage = (msg) => {
      if (String(msg?.bookingId || '') !== String(bookingId)) return;
      setMessages((prev) =>
        prev.some((m) => String(m._id) === String(msg._id)) ? prev : [...prev, msg]
      );
    };

    socket?.on('chat:new_message', onMessage);
    return () => {
      socket?.emit('chat:leave', { bookingId });
      socket?.off('chat:new_message', onMessage);
    };
  }, [bookingId, load]);

  async function send(e) {
    e.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError('');
    try {
      const saved = await api(`transport-bookings/${bookingId}/messages`, {
        method: 'POST',
        body: { message },
      });
      setDraft('');
      const item = saved?.data ?? saved;
      if (item?._id) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(item._id)) ? prev : [...prev, item]
        );
      } else {
        await load();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="transport-chat" aria-label={title}>
      <div className="transport-chat-heading">
        <div>
          <span className="eyebrow">BOOKING CHAT</span>
          <h3>{title}</h3>
        </div>
        <span className="chat-live-dot">● Live Socket.IO</span>
      </div>
      <div className="transport-chat-messages" aria-live="polite">
        {messages.length ? (
          messages.map((m) => (
            <article
              className={`transport-chat-message ${
                String(m.senderId?._id || m.senderId) === String(currentUserId) ? 'mine' : ''
              }`}
              key={m._id}
            >
              <p>{m.message}</p>
              <small>
                {m.senderId?.name || 'Participant'} ·{' '}
                {m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''}
              </small>
            </article>
          ))
        ) : (
          <p className="chat-empty">No messages yet. Send a message to coordinate the pickup.</p>
        )}
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <form className="transport-chat-compose" onSubmit={send}>
        <input
          aria-label="Message"
          maxLength={2000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message…"
        />
        <button className="btn" disabled={sending || !draft.trim()}>
          {sending ? 'Sending…' : 'Send'}
        </button>
      </form>
    </section>
  );
}
