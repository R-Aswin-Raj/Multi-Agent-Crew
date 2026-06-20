import { useState } from 'react';
import './TopicInput.css';

export default function TopicInput({ onSubmit, isRunning }) {
  const [topic, setTopic] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = topic.trim();
    if (trimmed && !isRunning) {
      onSubmit(trimmed);
    }
  }

  return (
    <form className="topic-input-container" onSubmit={handleSubmit} id="topic-form">
      <label className="topic-label" htmlFor="topic-input">
        Research Topic
      </label>
      <div className="topic-input-wrapper">
        <input
          id="topic-input"
          className="topic-input"
          type="text"
          placeholder="e.g. the impact of vector databases on enterprise AI"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={isRunning}
          autoComplete="off"
          autoFocus
        />
        <button
          type="submit"
          className={`topic-submit ${isRunning ? 'running' : ''}`}
          disabled={!topic.trim() || isRunning}
          id="submit-button"
        >
          {isRunning ? (
            <>
              <span className="submit-icon">⏳</span>
              Running...
            </>
          ) : (
            <>
              <span className="submit-icon">→</span>
              Run Crew
            </>
          )}
        </button>
      </div>
      <div className="topic-hint">
        <span>💡</span>
        Enter any topic and watch three AI agents collaborate in real time
      </div>
    </form>
  );
}
