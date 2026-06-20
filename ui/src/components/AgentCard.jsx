import './AgentCard.css';

const STATUS_LABELS = {
  idle: 'Waiting',
  working: 'Processing',
  done: 'Complete',
};

export default function AgentCard({ agent, status, output, message }) {
  const { name, role, icon, colorVar, bgVar } = agent;

  return (
    <div
      className={`agent-card ${status}`}
      style={{ '--agent-color': colorVar, '--agent-bg': bgVar }}
      id={`agent-card-${name.toLowerCase()}`}
    >
      <div className="agent-card-header">
        <div className="agent-icon">{icon}</div>
        <div className="agent-card-info">
          <div className="agent-name">{name}</div>
          <div className="agent-role">{role}</div>
        </div>
        <div className="agent-status-indicator">
          {status === 'working' && (
            <div className="typing-dots">
              <span /><span /><span />
            </div>
          )}
          {status === 'done' && <span>✓</span>}
          {STATUS_LABELS[status]}
        </div>
      </div>

      {status === 'working' && message && (
        <div className="agent-message">{message}</div>
      )}

      {status === 'done' && output && (
        <div className="agent-output">{output}</div>
      )}
    </div>
  );
}
