import { useState } from 'react';
import './ResultPanel.css';

export default function ResultPanel({ topic, finalText, error }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(finalText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (error) {
    return (
      <div className="result-panel" id="result-panel">
        <div className="result-label">Result</div>
        <div className="result-error">
          <span className="result-error-icon">⚠️</span>
          <div className="result-error-text">
            <strong>Error:</strong> {error}
          </div>
        </div>
      </div>
    );
  }

  if (!finalText) return null;

  return (
    <div className="result-panel" id="result-panel">
      <div className="result-label">
        Final Briefing
        <span className="result-badge">✓ Complete</span>
      </div>
      <div className="result-card">
        <div className="result-header">
          <div className="result-topic">Topic: {topic}</div>
          <button
            className={`result-copy-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            id="copy-result-button"
          >
            {copied ? '✓ Copied!' : '📋 Copy'}
          </button>
        </div>
        <div className="result-body">{finalText}</div>
      </div>
    </div>
  );
}
