import './Header.css';

export default function Header({ provider, model }) {
  return (
    <header className="header" id="app-header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="header-logo" aria-hidden="true">🤖</div>
          <div>
            <div className="header-title">Multi-Agent Research Crew</div>
            <div className="header-subtitle">Researcher → Writer → Reviewer</div>
          </div>
        </div>
        <div className="header-right">
          {provider && (
            <div className="provider-badge" id="provider-badge">
              <span className="provider-icon">
                {provider === 'local' ? '🖥️' : '☁️'}
              </span>
              {provider === 'local' ? 'Ollama' : 'Gemini'}
              {model && <span style={{ opacity: 0.6, fontWeight: 400 }}>· {model}</span>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
