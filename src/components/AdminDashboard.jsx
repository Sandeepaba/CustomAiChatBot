import { useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export default function AdminDashboard() {
  const [authorized, setAuthorized] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [conversations, setConversations] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [transcriptCleared, setTranscriptCleared] = useState(false);

  const getHeaders = (token = adminToken) => ({
    Authorization: `Bearer ${token}`,
  });

  const fetchDashboardData = async (token = adminToken) => {
    if (!token) return;

    setLoading(true);
    setDashboardError('');

    try {
      const [convRes, anaRes] = await Promise.all([
        fetch(`${API_BASE}/conversations`, { headers: getHeaders(token) }),
        fetch(`${API_BASE}/analytics`, { headers: getHeaders(token) }),
      ]);

      if (convRes.status === 401 || anaRes.status === 401) {
        setAuthorized(false);
        setAdminToken('');
        throw new Error('Admin session expired. Please log in again.');
      }

      if (!convRes.ok || !anaRes.ok) {
        throw new Error('Unable to fetch dashboard data.');
      }

      const [convData, anaData] = await Promise.all([
        convRes.json(),
        anaRes.json(),
      ]);

      setConversations(Array.isArray(convData) ? convData : []);
      setAnalytics(anaData);
    } catch (error) {
      console.error('Dashboard error:', error);
      setDashboardError(error.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_BASE}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.error || 'Access denied. Check your password and try again.');
        return;
      }

      setAdminToken(data.token);
      setAuthorized(true);
      setPasswordInput('');
      await fetchDashboardData(data.token);
    } catch (error) {
      console.error('Admin login error:', error);
      setLoginError('Cannot connect to the server. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  const selectConversation = async (conversation) => {
    setSelectedChat(conversation);
    setChatMessages([]);
    setTranscriptCleared(false);
    setChatError('');
    setChatLoading(true);

    try {
      const response = await fetch(`${API_BASE}/messages/${conversation._id}`, {
        headers: getHeaders(),
      });

      if (response.status === 401) {
        setAuthorized(false);
        setAdminToken('');
        throw new Error('Admin session expired. Please log in again.');
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to load conversation.');
      }

      setChatMessages(data.conversation?.messages || []);
    } catch (error) {
      console.error('Conversation error:', error);
      setChatError(error.message || 'Unable to load conversation.');
    } finally {
      setChatLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ' · ' +
      date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatMarkdown = (text) => {
    if (!text) return '';

    let escaped = String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    escaped = escaped.replace(
      /```([\s\S]*?)```/g,
      (_, code) => `<pre class="my-2"><code>${code.trim()}</code></pre>`
    );
    escaped = escaped.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    escaped = escaped.replace(/^\s*[-*]\s+(.+)/gm, '• $1');
    escaped = escaped.replace(/\n/g, '<br />');

    return <span dangerouslySetInnerHTML={{ __html: escaped }} />;
  };

  const lockPortal = () => {
    setAuthorized(false);
    setAdminToken('');
    setSelectedChat(null);
    setChatMessages([]);
    setAnalytics(null);
    setConversations([]);
    setSearchTerm('');
  };

  const query = searchTerm.trim().toLowerCase();
  const filteredConversations = conversations.filter((conversation) => {
    const visitor = conversation.visitorId || {};
    return !query || [visitor.name, visitor.profession, visitor.goal]
      .some((value) => value?.toLowerCase().includes(query));
  });
  const professionCounts = analytics?.professionCounts || [];
  const maxProfessionCount = Math.max(
    1,
    ...professionCounts.map((item) => item.count || 0)
  );

  if (!authorized) {
    return (
      <main className="admin-login-screen">
        <div className="login-orb login-orb-one" />
        <div className="login-orb login-orb-two" />
        <section className="admin-login-card">
          <a className="admin-brand login-brand" href="/">
            <span className="admin-brand-mark">V</span>
            <span>
              <strong>vaarta</strong>
              <small>ADMIN CONSOLE</small>
            </span>
          </a>

          <div className="login-copy">
            <span className="eyebrow">PRIVATE WORKSPACE</span>
            <h1>Welcome back.</h1>
            <p>Sign in to review conversations and see how your AI is performing.</p>
          </div>

          <form className="login-form" onSubmit={handleAdminLogin}>
            <label htmlFor="admin-password">Admin password</label>
            <div className="password-field">
              <input
                autoComplete="current-password"
                id="admin-password"
                onChange={(event) => setPasswordInput(event.target.value)}
                placeholder="Enter your password"
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                required
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {loginError && (
              <p className="form-error" role="alert">{loginError}</p>
            )}

            <button className="login-submit" disabled={loginLoading} type="submit">
              {loginLoading ? 'Verifying access…' : 'Enter dashboard'}
              {!loginLoading && <span aria-hidden="true">↗</span>}
            </button>
          </form>

          <a className="login-back-link" href="/">← Back to Vaarta</a>
          <div className="login-security-note">
            <span aria-hidden="true">●</span>
            Secure, private admin access
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">
          <span className="admin-brand-mark">V</span>
          <span>
            <strong>vaarta</strong>
            <small>ADMIN CONSOLE</small>
          </span>
        </a>

        <div className="admin-topbar-right">
          <span className="system-status"><i /> Systems operational</span>
          <button
            className="admin-icon-button"
            disabled={loading}
            onClick={() => fetchDashboardData()}
            title="Refresh dashboard"
            type="button"
          >
            <i className={`bi bi-arrow-clockwise${loading ? ' spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button className="admin-lock-button" onClick={lockPortal} type="button">
            <i className="bi bi-lock" />
            Lock portal
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">INBOX</span>
              <h2>Conversations</h2>
            </div>
            <span className="conversation-count">{conversations.length}</span>
          </div>

          <label className="conversation-search">
            <i className="bi bi-search" />
            <input
              aria-label="Search conversations"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search people or goals"
              value={searchTerm}
            />
            <kbd>⌘ K</kbd>
          </label>

          <div className="conversation-list">
            {loading && conversations.length === 0 ? (
              <div className="sidebar-empty">
                <span className="loading-ring" />
                <p>Loading conversations…</p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="sidebar-empty">
                <span className="empty-icon"><i className="bi bi-chat-square-text" /></span>
                <strong>{query ? 'No matches' : 'It’s quiet here'}</strong>
                <p>{query ? 'Try another name or goal.' : 'New conversations will show up here.'}</p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const visitor = conversation.visitorId || {};
                const visitorName = visitor.name || 'Anonymous visitor';
                const isSelected = selectedChat?._id === conversation._id;

                return (
                  <button
                    className={`conversation-item${isSelected ? ' is-selected' : ''}`}
                    key={conversation._id}
                    onClick={() => selectConversation(conversation)}
                    type="button"
                  >
                    <span className="visitor-avatar">
                      {visitorName.charAt(0).toUpperCase()}
                    </span>
                    <span className="conversation-copy">
                      <span className="conversation-title">
                        <strong>{visitorName}</strong>
                        <time>{formatDate(conversation.createdAt)}</time>
                      </span>
                      <span className="conversation-profession">
                        {visitor.profession || 'Visitor'}
                      </span>
                      <span className="conversation-goal">
                        {visitor.goal || 'No goal provided'}
                      </span>
                    </span>
                    <i className="bi bi-chevron-right conversation-chevron" />
                  </button>
                );
              })
            )}
          </div>

          <div className="sidebar-footer">
            <span className="sidebar-avatar">A</span>
            <span><strong>Administrator</strong><small>Workspace owner</small></span>
            <i className="bi bi-shield-check" />
          </div>
        </aside>

        <main className="admin-main">
          {dashboardError && (
            <div className="dashboard-alert" role="alert">
              <i className="bi bi-exclamation-circle" />
              <span>{dashboardError}</span>
              <button onClick={() => setDashboardError('')} type="button" aria-label="Dismiss error">×</button>
            </div>
          )}

          {selectedChat ? (
            <section className="transcript-view">
              <header className="transcript-header">
                <div className="transcript-title-group">
                  <button
                    aria-label="Back to overview"
                    className="back-button"
                    onClick={() => setSelectedChat(null)}
                    type="button"
                  >
                    <i className="bi bi-arrow-left" />
                  </button>
                  <span className="visitor-avatar transcript-avatar">
                    {(selectedChat.visitorId?.name || 'A').charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <span className="eyebrow">CONVERSATION</span>
                    <h1>{selectedChat.visitorId?.name || 'Anonymous visitor'}</h1>
                    <p>
                      {selectedChat.visitorId?.profession || 'Visitor'}
                      <span>·</span>
                      {selectedChat.visitorId?.goal || 'No goal provided'}
                    </p>
                  </div>
                </div>
                <div className="transcript-actions">
                  <button
                    className="transcript-action"
                    disabled={chatLoading || chatMessages.length === 0}
                    onClick={() => {
                      setChatMessages([]);
                      setTranscriptCleared(true);
                    }}
                    type="button"
                  >
                    <i className="bi bi-eye-slash" />
                    Clear view
                  </button>
                  <button
                    aria-label="Close transcript"
                    className="transcript-close"
                    onClick={() => setSelectedChat(null)}
                    type="button"
                  >
                    <i className="bi bi-x-lg" />
                  </button>
                </div>
              </header>

              <div className="transcript-body custom-scrollbar">
                {chatLoading ? (
                  <div className="transcript-state">
                    <span className="loading-ring" />
                    <p>Loading conversation…</p>
                  </div>
                ) : chatError ? (
                  <div className="transcript-state error-state">
                    <i className="bi bi-exclamation-circle" />
                    <p>{chatError}</p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="transcript-state">
                    <span className="empty-icon"><i className="bi bi-chat-square-text" /></span>
                    <strong>{transcriptCleared ? 'View cleared' : 'No messages yet'}</strong>
                    <p>
                      {transcriptCleared
                        ? 'Messages remain safely stored in the database.'
                        : 'This conversation has no messages to display.'}
                    </p>
                  </div>
                ) : (
                  <div className="transcript-messages">
                    <div className="transcript-date">
                      <span>{formatDate(selectedChat.createdAt)}</span>
                    </div>
                    {chatMessages.map((message, index) => {
                      const isVisitor = message.sender === 'visitor';
                      return (
                        <article
                          className={`transcript-message${isVisitor ? ' from-visitor' : ''}`}
                          key={message._id || `${message.createdAt}-${index}`}
                        >
                          <span className="transcript-message-avatar">
                            {isVisitor
                              ? (selectedChat.visitorId?.name || 'V').charAt(0).toUpperCase()
                              : 'V'}
                          </span>
                          <div className="transcript-message-content">
                            <div className="transcript-message-meta">
                              <strong>{isVisitor ? selectedChat.visitorId?.name || 'Visitor' : 'Vaarta AI'}</strong>
                              <time>{formatDate(message.createdAt)}</time>
                            </div>
                            <div className="transcript-bubble">
                              {formatMarkdown(message.text)}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="transcript-footnote">
                <i className="bi bi-lock" />
                This transcript is visible only to workspace administrators.
              </div>
            </section>
          ) : (
            <section className="analytics-view">
              <div className="analytics-heading">
                <div>
                  <span className="eyebrow">WORKSPACE OVERVIEW</span>
                  <h1>Your conversations, at a glance.</h1>
                  <p>Monitor visitor activity and understand who your AI is helping.</p>
                </div>
                <span className="overview-pill"><i /> Live overview</span>
              </div>

              <div className="metric-grid">
                {[
                  {
                    icon: 'bi-people',
                    value: analytics?.totalVisitors,
                    label: 'Total visitors',
                    detail: 'People who started a chat',
                    color: 'violet',
                  },
                  {
                    icon: 'bi-chat-square-dots',
                    value: analytics?.totalConversations,
                    label: 'Conversations',
                    detail: 'Visitor sessions created',
                    color: 'blue',
                  },
                  {
                    icon: 'bi-envelope-paper',
                    value: analytics?.totalMessages,
                    label: 'Messages exchanged',
                    detail: 'Across all conversations',
                    color: 'mint',
                  },
                ].map((metric) => (
                  <article className="metric-card" key={metric.label}>
                    <span className={`metric-icon ${metric.color}`}>
                      <i className={`bi ${metric.icon}`} />
                    </span>
                    <span className="metric-label">{metric.label}</span>
                    <strong className="metric-value">
                      {loading && !analytics ? '—' : (metric.value ?? 0).toLocaleString()}
                    </strong>
                    <span className="metric-detail">{metric.detail}</span>
                    <span className="metric-decoration" />
                  </article>
                ))}
              </div>

              <div className="insights-grid">
                <section className="insight-card audience-card">
                  <div className="insight-heading">
                    <div>
                      <span className="eyebrow">YOUR AUDIENCE</span>
                      <h2>Visitor professions</h2>
                    </div>
                    <span className="insight-icon"><i className="bi bi-bar-chart-line" /></span>
                  </div>

                  {loading && !analytics ? (
                    <div className="insight-empty">Loading audience insights…</div>
                  ) : professionCounts.length === 0 ? (
                    <div className="insight-empty">
                      <span className="empty-icon"><i className="bi bi-graph-up" /></span>
                      <strong>Insights will appear here</strong>
                      <p>Visitor professions show up as people start chatting.</p>
                    </div>
                  ) : (
                    <div className="profession-list">
                      {professionCounts.map((item, index) => (
                        <div className="profession-row" key={item._id || index}>
                          <div className="profession-meta">
                            <span>{item._id || 'Other'}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div className="profession-track">
                            <span
                              className="profession-fill"
                              style={{ width: `${(item.count / maxProfessionCount) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <aside className="insight-card tip-card">
                  <span className="tip-glow" />
                  <span className="tip-icon"><i className="bi bi-stars" /></span>
                  <span className="eyebrow">A QUICK TIP</span>
                  <h2>Good conversations start with context.</h2>
                  <p>
                    Visitor goals help your AI give more useful, personal answers.
                    Check the inbox to see what people are looking for.
                  </p>
                  <button
                    className="tip-link"
                    onClick={() => {
                      if (filteredConversations[0]) {
                        selectConversation(filteredConversations[0]);
                      }
                    }}
                    disabled={conversations.length === 0}
                    type="button"
                  >
                    Explore conversations <span aria-hidden="true">↗</span>
                  </button>
                </aside>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
