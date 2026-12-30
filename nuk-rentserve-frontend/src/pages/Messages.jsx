import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MessageSquare, Search, ArrowLeft, RefreshCw } from 'lucide-react';
import { api, unwrapItems } from '../services/api';
import { getSocket } from '../services/socket';
import { ChatPanel } from '../components/ChatPanel';

export default function Messages() {
  const { threadId } = useParams();
  const navigate = useNavigate();

  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterQuery, setFilterQuery] = useState('');

  const loadThreads = useCallback(async () => {
    setError('');
    try {
      const res = await api('chat/conversations');
      const items = unwrapItems(res);
      setThreads(items);
    } catch (err) {
      setError(err.message || 'Could not load your conversations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();

    const socket = getSocket();
    if (!socket) return;

    const refresh = () => loadThreads();
    socket.on('chat:new_message', refresh);
    socket.on('user:online', refresh);
    socket.on('user:offline', refresh);

    return () => {
      socket.off('chat:new_message', refresh);
      socket.off('user:online', refresh);
      socket.off('user:offline', refresh);
    };
  }, [loadThreads]);

  const activeThread =
    threads.find((t) => String(t.id) === String(threadId) || String(t.bookingId) === String(threadId)) ||
    (!threadId && threads[0]) ||
    null;

  const filteredThreads = threads.filter((t) => {
    if (!filterQuery.trim()) return true;
    const q = filterQuery.toLowerCase();
    return (
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.role || '').toLowerCase().includes(q) ||
      String(t.lastMessage || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#C8102E]">
            REAL-TIME MESSAGING
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Messages & Inquiries
          </h1>
        </div>

        <button
          type="button"
          onClick={loadThreads}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#111827] hover:border-[#C8102E] hover:text-[#C8102E]"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden shadow-sm min-h-[540px]">
        {/* Left Thread List */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col ${
            threadId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-[#E5E7EB] bg-[#F8FAFC]">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4B5563]"
              />
              <input
                type="search"
                aria-label="Search conversations"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:border-[#C8102E]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-center text-sm text-[#4B5563]">Loading conversations...</div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-bold text-[#111827]">No conversations yet</p>
                <p className="text-xs text-[#4B5563] mt-1 mb-4">
                  Start a chat directly from any rental property, service provider, or active booking.
                </p>
                <Link
                  to="/rentals"
                  className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#C8102E] text-white text-xs font-bold hover:bg-[#9E0B22]"
                >
                  Browse Listings
                </Link>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = activeThread && String(activeThread.id) === String(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigate(`/messages/${t.id}`)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-[#FDF2F4]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {t.name}
                        </span>
                        {t.isOnline && (
                          <span
                            title="Online"
                            className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                          />
                        )}
                      </div>
                      <span className="inline-block text-[11px] font-semibold text-slate-500">
                        {t.role}
                      </span>
                      <p className="text-xs text-slate-600 truncate mt-1 mb-0">
                        {t.lastMessage}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] text-slate-400">
                        {t.time
                          ? new Date(t.time).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : ''}
                      </span>
                      {t.unread > 0 && (
                        <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full bg-[#C8102E] text-white text-[10px] font-extrabold">
                          {t.unread}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Chat Window */}
        <div
          className={`lg:col-span-8 flex flex-col ${
            !threadId && threads.length > 0 ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {threadId && (
            <div className="lg:hidden px-3 py-2 border-b border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => navigate('/messages')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <ArrowLeft size={14} /> All Conversations
              </button>
            </div>
          )}
          <ChatPanel thread={activeThread} onMessageSent={loadThreads} />
        </div>
      </div>
    </div>
  );
}
