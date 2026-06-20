import AgentCard from './AgentCard';
import './AgentPipeline.css';

const AGENTS = [
  {
    id: 'researcher',
    name: 'Researcher',
    role: 'Gathers key facts & data points',
    icon: '🔍',
    colorVar: 'var(--researcher-color)',
    bgVar: 'var(--researcher-bg)',
  },
  {
    id: 'writer',
    name: 'Writer',
    role: 'Drafts a clear briefing',
    icon: '✍️',
    colorVar: 'var(--writer-color)',
    bgVar: 'var(--writer-bg)',
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    role: 'Polishes for clarity & accuracy',
    icon: '🔎',
    colorVar: 'var(--reviewer-color)',
    bgVar: 'var(--reviewer-bg)',
  },
];

export default function AgentPipeline({ agentStates }) {
  return (
    <div id="agent-pipeline">
      <div className="pipeline-label">Agent Pipeline</div>
      <div className="pipeline">
        {AGENTS.map((agent, i) => {
          const state = agentStates[agent.id] || { status: 'idle' };
          const isConnectorActive = state.status === 'done';
          return (
            <div key={agent.id}>
              <AgentCard
                agent={agent}
                status={state.status}
                output={state.output}
                message={state.message}
              />
              {i < AGENTS.length - 1 && (
                <div className="pipeline-connector">
                  <div className={`connector-line ${isConnectorActive ? 'active' : ''}`} />
                  <div className="connector-arrow" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
