import { useEffect, useState } from 'react';
import WidgetChat from './components/WidgetChat';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  if (currentPath === '/widget-frame') return <WidgetChat />;
  if (currentPath === '/admin') return <AdminDashboard />;

  return (
    <main className="hub-page">
      <div className="hub-shell">
        <header className="hub-nav">
          <a className="admin-brand" href="/">
            <span className="admin-brand-mark">V</span>
            <span><strong>vaarta</strong><small>AI CONVERSATION PLATFORM</small></span>
          </a>
          <nav className="hub-nav-links" aria-label="Main navigation">
            <a href="/widget-frame">Chat preview</a>
            <a href="/admin">Admin console</a>
          </nav>
        </header>

        <section className="hub-hero">
          <div className="hub-hero-content">
            <span className="eyebrow">A MORE HUMAN WAY TO GET HELP</span>
            <h1>Good conversations<br />move you forward.</h1>
            <p>
              Meet Vaarta, your AI guide for thoughtful answers, focused learning,
              and the next step in whatever you’re working on.
            </p>
          </div>
        </section>

        <section className="hub-links" aria-label="Explore Vaarta">
          <a className="hub-link-card" href="/widget-frame">
            <span className="hub-link-icon"><i className="bi bi-chat-heart" /></span>
            <span className="hub-link-copy">
              <strong>Start a conversation</strong>
              <small>Tell Vaarta what you’re aiming for and get a guide tailored to you.</small>
            </span>
            <i className="bi bi-arrow-up-right hub-link-arrow" />
          </a>
          <a className="hub-link-card" href="/admin">
            <span className="hub-link-icon"><i className="bi bi-grid-1x2" /></span>
            <span className="hub-link-copy">
              <strong>Open the admin console</strong>
              <small>Review conversations and see how visitors are using your AI.</small>
            </span>
            <i className="bi bi-arrow-up-right hub-link-arrow" />
          </a>
        </section>

        <footer className="hub-footer">Thoughtful conversations, powered by Vaarta AI.</footer>
      </div>
    </main>
  );
}

export default App;
