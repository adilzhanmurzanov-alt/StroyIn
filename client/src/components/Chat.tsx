import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: number;
  offer_id: number;
  sender: 'buyer' | 'supplier';
  text: string;
  created_at: string;
}

interface ChatProps {
  offerId: number;
}

export function Chat({ offerId }: ChatProps) {
  const { user } = useAuth();
  const sender = user?.role === 'supplier' ? 'supplier' : 'buyer';
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load history
    apiFetch(`/api/offers/${offerId}/messages`)
      .then(r => r.json())
      .then(setMessages)
      .catch(() => {});

    // Connect socket
    const socket = io('http://localhost:3001');
    socketRef.current = socket;

    socket.emit('join_offer', offerId);

    socket.on('new_message', (msg: Message) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socket.disconnect();
    };
  }, [offerId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || !socketRef.current) return;
    socketRef.current.emit('send_message', { offerId, sender, text });
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 'var(--radius-lg)',
      background: 'var(--glass-bg)',
      border: '1px solid var(--glass-border)',
      overflow: 'hidden',
    }}>
      {/* Messages area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minHeight: '120px',
      }}>
        {messages.length === 0 && (
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '13px',
            textAlign: 'center',
            marginTop: '20px',
          }}>
            Напишите поставщику
          </p>
        )}
        {messages.map(msg => (
          <div
            key={msg.id}
            style={{
              alignSelf: msg.sender === sender ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: msg.sender === sender
                ? '16px 16px 4px 16px'
                : '16px 16px 16px 4px',
              background: msg.sender === sender
                ? 'var(--accent)'
                : 'rgba(255,255,255,0.12)',
              color: msg.sender === sender ? '#0A0A0A' : 'var(--text)',
              fontSize: '14px',
              lineHeight: 1.4,
              wordBreak: 'break-word',
            }}
          >
            {msg.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div style={{
        display: 'flex',
        gap: '8px',
        padding: '8px 12px',
        borderTop: '1px solid var(--glass-border)',
      }}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Сообщение..."
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--glass-border)',
            background: 'rgba(255,255,255,0.05)',
            color: 'var(--text)',
            fontSize: '14px',
            fontFamily: 'inherit',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSend}
          style={{
            padding: '10px 16px',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: 'var(--accent)',
            color: '#0A0A0A',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          →
        </button>
      </div>
    </div>
  );
}
