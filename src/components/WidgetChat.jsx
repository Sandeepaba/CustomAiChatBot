import { useCallback, useEffect, useRef, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function WidgetChat() {
  const [visitorId, setVisitorId] = useState(localStorage.getItem('varta_visitor_id') || '');
  const [visitorName, setVisitorName] = useState(localStorage.getItem('varta_visitor_name') || '');
  const [conversationId, setConversationId] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [professionInput, setProfessionInput] = useState('Student');
  const [goalInput, setGoalInput] = useState('');
  const [onboardLoading, setOnboardLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(
    Boolean(localStorage.getItem('varta_visitor_id'))
  );
  const [copiedMessageIndex, setCopiedMessageIndex] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!visitorId) return undefined;
    let active = true;

    const fetchHistory = async () => {
      try {
        const response = await fetch(`${API_BASE}/widget/history/${visitorId}`);
        const data = await response.json();

        if (active && response.ok) {
          setVisitorName(data.visitorName || '');
          if (data.conversationId) {
            setConversationId(data.conversationId);
            setMessages(data.messages || []);
          }
        }
      } catch (error) {
        console.error('Error loading returning visitor history:', error);
      } finally {
        if (active) setHistoryLoading(false);
      }
    };

    fetchHistory();
    return () => {
      active = false;
    };
  }, [visitorId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  const handleOnboardSubmit = async (event) => {
    event.preventDefault();
    if (!nameInput.trim() || !goalInput.trim()) return;

    setOnboardLoading(true);
    try {
      const response = await fetch(`${API_BASE}/widget/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameInput.trim(),
          profession: professionInput,
          goal: goalInput.trim(),
        }),
      });
      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('varta_visitor_id', data.visitorId);
        localStorage.setItem('varta_visitor_name', data.visitorName);
        setVisitorId(data.visitorId);
        setVisitorName(data.visitorName);
        setConversationId(data.conversationId);
        setMessages([
          {
            sender: 'ai',
            text: `Hi **${data.visitorName}**! I'm your AI Guide. I see you're a **${professionInput}** aiming to: *"${goalInput.trim()}"*. What would you like to work on today?`,
            createdAt: new Date(),
          },
        ]);
      } else {
        window.alert(data.error || 'Failed to complete onboarding.');
      }
    } catch (error) {
      console.error('Onboarding request failed:', error);
      window.alert('Network error during onboarding. Please try again.');
    } finally {
      setOnboardLoading(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    if (!inputText.trim() || isTyping) return;

    const userMessageText = inputText.trim();
    setInputText('');
    setMessages((previous) => [
      ...previous,
      { sender: 'visitor', text: userMessageText, createdAt: new Date() },
    ]);
    setIsTyping(true);

    try {
      const response = await fetch(`${API_BASE}/widget/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          conversationId,
          messages: [{ text: userMessageText }],
        }),
      });
      const data = await response.json();

      if (response.ok) {
        setMessages((previous) => [
          ...previous,
          { sender: 'ai', text: data.reply, createdAt: new Date() },
        ]);
      } else {
        const errorMessage = data.details || data.error || 'Request failed.';
        setMessages((previous) => [
          ...previous,
          { sender: 'ai', text: `Error: ${errorMessage}`, createdAt: new Date() },
        ]);
      }
    } catch (error) {
      console.error('Chat endpoint error:', error);
      setMessages((previous) => [
        ...previous,
        {
          sender: 'ai',
          text: 'Connection lost. Please check your internet connection.',
          createdAt: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const formatMarkdown = (text) => {
    if (!text) return '';

    let escapedText = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    escapedText = escapedText.replace(
      /```([\s\S]*?)```/g,
      (_, code) => `<pre class="my-2"><code>${code.trim()}</code></pre>`
    );
    escapedText = escapedText.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    escapedText = escapedText.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    escapedText = escapedText.replace(/^\s*[-*]\s+(.+)/gm, '• $1');
    escapedText = escapedText.replace(/\n/g, '<br />');

    return <span dangerouslySetInnerHTML={{ __html: escapedText }} />;
  };

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopiedMessageIndex(index);
        window.setTimeout(() => setCopiedMessageIndex(null), 2000);
      })
      .catch((error) => console.error('Failed to copy text:', error));
  };

  const closeChatWidget = () => {
    window.parent.postMessage('varta-close-chat', '*');
  };

  const resetOnboarding = () => {
    if (!window.confirm('Reset onboarding and clear chat?')) return;

    localStorage.removeItem('varta_visitor_id');
    localStorage.removeItem('varta_visitor_name');
    setVisitorId('');
    setVisitorName('');
    setConversationId('');
    setMessages([]);
    setInputText('');
  };

  if (!visitorId) {
    return (
      <main className="chat-shell chat-onboarding">
        <header className="chat-header">
          <div className="chat-brand">
            <span className="chat-brand-mark">V</span>
            <span><strong>vaarta</strong><small>YOUR AI GUIDE</small></span>
          </div>
          <span className="chat-secure-label"><i /> PRIVATE SESSION</span>
          <button
            aria-label="Close chat"
            className="chat-icon-button"
            onClick={closeChatWidget}
            type="button"
          >
            <i className="bi bi-x-lg" />
          </button>
        </header>

        <div className="onboarding-content">
          <div className="onboarding-orbit">
            <span className="orbit orbit-one" />
            <span className="orbit orbit-two" />
            <span className="onboarding-spark"><i className="bi bi-stars" /></span>
          </div>
          <span className="chat-eyebrow">A LITTLE CONTEXT GOES A LONG WAY</span>
          <h1>Let’s make your next move count.</h1>
          <p className="onboarding-description">
            Tell me a little about yourself and I’ll tailor our conversation to your goals.
          </p>

          <form className="onboarding-form" onSubmit={handleOnboardSubmit}>
            <label className="chat-field">
              <span>Your name</span>
              <input
                autoComplete="name"
                onChange={(event) => setNameInput(event.target.value)}
                placeholder="e.g. Alex Morgan"
                required
                value={nameInput}
              />
            </label>

            <label className="chat-field">
              <span>What best describes you?</span>
              <select
                onChange={(event) => setProfessionInput(event.target.value)}
                value={professionInput}
              >
                <option value="Student">Student</option>
                <option value="Developer">Developer</option>
                <option value="Founder">Founder</option>
                <option value="Job Seeker">Job seeker</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="chat-field">
              <span>What would you like to achieve?</span>
              <textarea
                onChange={(event) => setGoalInput(event.target.value)}
                placeholder="Share a goal, question, or challenge…"
                required
                rows="3"
                value={goalInput}
              />
            </label>

            <button className="chat-primary-button" disabled={onboardLoading} type="submit">
              {onboardLoading ? 'Preparing your guide…' : 'Start a conversation'}
              {!onboardLoading && <i className="bi bi-arrow-up-right" />}
            </button>
          </form>

          <p className="onboarding-footnote">
            <i className="bi bi-shield-lock" /> Your details stay private.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="chat-shell chat-conversation">
      <header className="chat-header conversation-header">
        <div className="chat-brand">
          <span className="chat-brand-mark">V</span>
          <span><strong>vaarta</strong><small>AI LEARNING GUIDE</small></span>
        </div>
        <div className="chat-header-user">
          <span className="chat-user-avatar">{(visitorName || 'V').charAt(0).toUpperCase()}</span>
          <span className="chat-user-name">{visitorName}</span>
        </div>
        <div className="chat-header-actions">
          <button
            aria-label="Reset chat"
            className="chat-icon-button"
            onClick={resetOnboarding}
            title="Start a new chat"
            type="button"
          >
            <i className="bi bi-arrow-counterclockwise" />
          </button>
          <button
            aria-label="Close chat"
            className="chat-icon-button"
            onClick={closeChatWidget}
            type="button"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </header>

      <div className="chat-context-strip">
        <span className="assistant-live-dot" />
        <span>{isTyping ? 'Vaarta is thinking…' : 'Here to help you make progress'}</span>
        <i className="bi bi-stars" />
      </div>

      <section aria-label="Chat messages" className="chat-messages custom-scrollbar">
        {historyLoading ? (
          <div className="chat-loading-state">
            <span className="loading-ring" />
            <p>Picking up where you left off…</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-state">
            <span className="chat-empty-icon"><i className="bi bi-chat-heart" /></span>
            <strong>What’s on your mind?</strong>
            <p>Ask a question or tell me what you’re working on.</p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isVisitor = message.sender === 'visitor';
            return (
              <article
                className={`chat-message-row${isVisitor ? ' from-visitor' : ''}`}
                key={`${message.createdAt}-${index}`}
              >
                {!isVisitor && <span className="message-avatar">V</span>}
                <div className="chat-message-content">
                  <div className="chat-message-meta">
                    <strong>{isVisitor ? 'You' : 'Vaarta'}</strong>
                    <time>
                      {message.createdAt
                        ? new Date(message.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                        : ''}
                    </time>
                  </div>
                  <div className={`message-bubble${isVisitor ? ' visitor' : ' ai'}`}>
                    {formatMarkdown(message.text)}
                    {!isVisitor && (
                      <button
                        aria-label={copiedMessageIndex === index ? 'Copied' : 'Copy response'}
                        className="copy-message-button"
                        onClick={() => copyToClipboard(message.text, index)}
                        title={copiedMessageIndex === index ? 'Copied' : 'Copy response'}
                        type="button"
                      >
                        <i className={`bi ${copiedMessageIndex === index ? 'bi-check2' : 'bi-copy'}`} />
                      </button>
                    )}
                  </div>
                </div>
                {isVisitor && (
                  <span className="message-avatar visitor-avatar">
                    {(visitorName || 'Y').charAt(0).toUpperCase()}
                  </span>
                )}
              </article>
            );
          })
        )}

        {isTyping && (
          <div className="chat-message-row">
            <span className="message-avatar">V</span>
            <div className="typing-indicator" aria-label="Vaarta is typing">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </section>

      <form className="chat-composer" onSubmit={handleSendMessage}>
        <div className="chat-composer-field">
          <input
            aria-label="Message"
            autoComplete="off"
            disabled={isTyping || historyLoading}
            onChange={(event) => setInputText(event.target.value)}
            placeholder="Write a message…"
            value={inputText}
          />
          <button
            aria-label="Send message"
            disabled={isTyping || historyLoading || !inputText.trim()}
            type="submit"
          >
            <i className="bi bi-arrow-up" />
          </button>
        </div>
        <span className="composer-hint">Press Enter to send <i className="bi bi-lock" /></span>
      </form>
    </main>
  );
}
