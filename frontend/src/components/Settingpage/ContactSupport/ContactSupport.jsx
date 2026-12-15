import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiX, FiSend, FiMail, FiPhone, FiHelpCircle, FiChevronRight, FiTrash2 } from 'react-icons/fi';
import './ContactSupport.css';

export default function ContactSupport() {
  const navigate = useNavigate();
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Load the saved chat history, starting empty when no history exists.
  const [messages, setMessages] = useState(() => {
    try {
      const stored = localStorage.getItem('cityspace_live_chat_messages');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Start with an empty chat if saved history is invalid.
    }
    return [];
  });

  const [inputText, setInputText] = useState('');
  const chatBodyRef = useRef(null);

  // Auto-scroll chat body on message change or modal open
  useEffect(() => {
    if (isChatOpen && chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isChatOpen]);

  // Persist messages to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('cityspace_live_chat_messages', JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: currentTime,
    };

    const hasCreatedTicket = messages.some((m) => m.sender === 'system' && m.text.includes('CS-'));
    const ticketId = `CS-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    const systemReplyText = hasCreatedTicket
      ? 'Your follow-up was added to the support ticket.'
      : `Your message was saved as ticket ${ticketId}. You can follow up from Ticket History.`;

    const systemMsg = {
      id: (Date.now() + 1).toString(),
      sender: 'system',
      text: systemReplyText,
      timestamp: currentTime,
    };

    setMessages((prev) => [...prev, userMsg, systemMsg]);
    setInputText('');
  };

  const handleClearChat = () => {
    if (window.confirm('Delete all messages in this chat?')) {
      setMessages([]);
      localStorage.removeItem('cityspace_live_chat_messages');
    }
  };

  const handleDeleteMessage = (id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="cs-page-wrapper">
      {/* ── Top Bar ── */}
      <header className="cs-top-bar">
        <button
          className="cs-back-btn"
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Back to Settings"
        >
          <FiArrowLeft />
          <span>Back to Settings</span>
        </button>

        <h1 className="cs-top-title">Contact Support</h1>

        <div className="cs-spacer" />
      </header>

      {/* ── Main Container ── */}
      <main className="cs-container">
        <div className="cs-page-intro">
          <h2 className="cs-page-title">How would you like to connect?</h2>
          <p className="cs-page-subtitle">
            Our support advisors are available to assist you with bookings, refunds, and queries.
          </p>
        </div>

        {/* ── LIVE CHAT CARD (Image 1 Exact Design) ── */}
        <section className="cs-livechat-card-wrap">
          {/* Black Fastest Response Badge */}
          <div className="cs-fastest-badge">Fastest Response</div>

          <div className="cs-livechat-card">
            <div className="cs-livechat-header">
              {/* Speech bubble icon */}
              <div className="cs-livechat-icon-wrap" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>

              <div className="cs-livechat-text-block">
                <h3 className="cs-livechat-title">Live chat</h3>
                <p className="cs-livechat-desc">Chat with an advisor</p>
              </div>
            </div>

            {/* Start Chat Button */}
            <button
              className="cs-start-chat-btn"
              type="button"
              onClick={() => setIsChatOpen(true)}
              aria-label="Start live chat"
            >
              Start Chat
            </button>
          </div>
        </section>

        {/* ── OTHER SUPPORT CHANNELS (Merged with Setting palette) ── */}
        <section className="cs-channels-card" aria-label="Other support options">
          <h4 className="cs-channels-title">Other Channels</h4>

          <div
            className="cs-channel-row"
            onClick={() => navigate('/help-center')}
            role="button"
            tabIndex={0}
          >
            <div className="cs-channel-left">
              <div className="cs-channel-icon">
                <FiMail />
              </div>
              <div>
                <h5 className="cs-channel-name">Send us a message</h5>
                <p className="cs-channel-sub">Email support desk (response within 24 hours)</p>
              </div>
            </div>
            <FiChevronRight color="#94a3b8" />
          </div>

          <a
            href="tel:+919876543210"
            className="cs-channel-row"
          >
            <div className="cs-channel-left">
              <div className="cs-channel-icon green">
                <FiPhone />
              </div>
              <div>
                <h5 className="cs-channel-name">Phone Helpline</h5>
                <p className="cs-channel-sub">+91 98765 43210 · Mon – Sat (9 AM – 8 PM)</p>
              </div>
            </div>
            <FiChevronRight color="#94a3b8" />
          </a>

          <div
            className="cs-channel-row"
            onClick={() => navigate('/help-center')}
            role="button"
            tabIndex={0}
          >
            <div className="cs-channel-left">
              <div className="cs-channel-icon">
                <FiHelpCircle />
              </div>
              <div>
                <h5 className="cs-channel-name">Help Center & FAQs</h5>
                <p className="cs-channel-sub">Common solutions for dining, tickets, and bookings</p>
              </div>
            </div>
            <FiChevronRight color="#94a3b8" />
          </div>
        </section>
      </main>

      {/* ============================================================
          SUPPORT CHAT MODAL POPUP (Image 2 Exact Design)
          ============================================================ */}
      {isChatOpen && (
        <div className="cs-modal-backdrop" onClick={() => setIsChatOpen(false)}>
          <div
            className="cs-chat-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cs-chat-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="cs-chat-header">
              <div className="cs-chat-header-info">
                <h3 id="cs-chat-title" className="cs-chat-header-title">
                  Support chat
                </h3>
                <p className="cs-chat-header-sub">
                  Leave a message for the support team.
                </p>
              </div>

              <div className="cs-chat-header-actions">
                {messages.length > 0 && (
                  <button
                    className="cs-chat-action-btn"
                    type="button"
                    onClick={handleClearChat}
                    title="Delete entire chat"
                    aria-label="Delete entire chat"
                  >
                    <FiTrash2 />
                  </button>
                )}
                <button
                  className="cs-chat-close-btn"
                  type="button"
                  onClick={() => setIsChatOpen(false)}
                  aria-label="Close support chat"
                >
                  <FiX />
                </button>
              </div>
            </div>

            {/* Notice Banner */}
            <div className="cs-chat-notice">
              Live agent chat isn't connected yet. Messages are saved as a support ticket and can be followed up from Ticket History.
            </div>

            {/* Chat Messages Stream */}
            <div className="cs-chat-body" ref={chatBodyRef}>
              {messages.length === 0 ? (
                <div className="cs-chat-empty">
                  <span>Chat history deleted. Type a message below to start a new chat.</span>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`cs-bubble-wrap ${msg.sender === 'user' ? 'is-user' : 'is-system'}`}
                  >
                    <div className={msg.sender === 'user' ? 'cs-bubble-user' : 'cs-bubble-system'}>
                      <span>{msg.text}</span>
                    </div>
                    {msg.sender === 'user' && (
                      <button
                        type="button"
                        className="cs-msg-del-btn"
                        onClick={() => handleDeleteMessage(msg.id)}
                        title="Delete this message"
                        aria-label="Delete this message"
                      >
                        <FiTrash2 size={13} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Chat Input Bar */}
            <form className="cs-chat-footer" onSubmit={handleSendMessage}>
              <div className="cs-chat-input-wrap">
                <textarea
                  className="cs-chat-textarea"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  rows={1}
                />
              </div>

              <button
                className="cs-chat-send-btn"
                type="submit"
                disabled={!inputText.trim()}
                aria-label="Send message"
              >
                <FiSend />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
