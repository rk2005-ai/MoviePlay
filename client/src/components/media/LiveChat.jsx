import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Send } from 'lucide-react';
import { mediaApi } from '../../api/mediaApi';
import { getApiErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

export function LiveChat({ mediaId }) {
  const { isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadMessages = useCallback(async () => {
    try {
      const res = await mediaApi.getLiveChat(mediaId);
      setMessages(res.items || []);
    } catch {
      // ignore polling error
    }
  }, [mediaId]);

  useEffect(() => {
    loadMessages();
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [loadMessages]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await mediaApi.postLiveChat(mediaId, trimmed);
      setMessages((prev) => [...prev, res.item]);
      setInput('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-80 flex-col rounded-2xl border border-zinc-800 bg-zinc-900/50">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Radio className="h-4 w-4 animate-pulse text-rose-500" />
          Live Chat
        </div>
        <span className="text-[11px] text-zinc-500">Auto-updating</span>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
        {messages.length === 0 ? (
          <p className="text-center text-xs text-zinc-500">No messages yet. Say hello!</p>
        ) : (
          messages.map((m) => (
            <div key={m._id} className="leading-snug">
              <span className="mr-2 font-semibold text-rose-400">{m.userName}:</span>
              <span className="text-zinc-200">{m.message}</span>
            </div>
          ))
        )}
      </div>

      {error && <p className="px-4 pb-1 text-xs text-rose-400">{error}</p>}

      {isAuthenticated ? (
        <form onSubmit={handleSend} className="flex gap-2 border-t border-zinc-800 p-3">
          <input
            type="text"
            maxLength={300}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Send a live message..."
            className="flex-1 rounded-xl border border-zinc-700/80 bg-zinc-950 px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send live chat message"
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-500 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      ) : (
        <div className="border-t border-zinc-800 p-3 text-center text-xs text-zinc-400">
          <Link to="/login" className="font-semibold text-rose-400 hover:underline">
            Sign in
          </Link>{' '}
          to join the live chat.
        </div>
      )}
    </div>
  );
}
