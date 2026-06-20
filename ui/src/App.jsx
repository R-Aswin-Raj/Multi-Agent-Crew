import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import TopicInput from './components/TopicInput';
import AgentPipeline from './components/AgentPipeline';
import ResultPanel from './components/ResultPanel';
import './App.css';

const API_BASE = 'http://localhost:5000';

export default function App() {
  const [provider, setProvider] = useState(null);
  const [model, setModel] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [currentTopic, setCurrentTopic] = useState('');
  const [agentStates, setAgentStates] = useState({});
  const [finalText, setFinalText] = useState('');
  const [error, setError] = useState('');

  // Fetch config on mount
  useEffect(() => {
    fetch(`${API_BASE}/config`)
      .then((r) => r.json())
      .then((data) => {
        setProvider(data.provider);
        setModel(data.model);
      })
      .catch(() => {
        // Server not reachable — no problem, we'll show it when it's up
      });
  }, []);

  const runCrew = useCallback((topic) => {
    // Reset state
    setIsRunning(true);
    setCurrentTopic(topic);
    setFinalText('');
    setError('');
    setAgentStates({
      researcher: { status: 'idle' },
      writer: { status: 'idle' },
      reviewer: { status: 'idle' },
    });

    // Use fetch + ReadableStream to consume SSE
    fetch(`${API_BASE}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        function processChunk({ done, value }) {
          if (done) {
            setIsRunning(false);
            return;
          }

          buffer += decoder.decode(value, { stream: true });

          // Split on double-newline (SSE event boundary)
          const parts = buffer.split('\n\n');
          buffer = parts.pop(); // Keep incomplete part in buffer

          for (const part of parts) {
            if (!part.trim()) continue;

            // Parse SSE format: "event: xxx\ndata: {...}"
            let eventType = 'message';
            let dataStr = '';

            for (const line of part.split('\n')) {
              if (line.startsWith('event: ')) {
                eventType = line.slice(7).trim();
              } else if (line.startsWith('data: ')) {
                dataStr = line.slice(6);
              }
            }

            if (!dataStr) continue;

            try {
              const data = JSON.parse(dataStr);
              handleSSEEvent(eventType, data);
            } catch {
              // Skip malformed JSON
            }
          }

          return reader.read().then(processChunk);
        }

        return reader.read().then(processChunk);
      })
      .catch((err) => {
        setError(err.message || 'Failed to connect to the server. Is the Flask backend running?');
        setIsRunning(false);
      });
  }, []);

  function handleSSEEvent(eventType, data) {
    switch (eventType) {
      case 'agent_start':
        setAgentStates((prev) => ({
          ...prev,
          [data.agent]: { status: 'working', message: data.message },
        }));
        break;

      case 'agent_done':
        setAgentStates((prev) => ({
          ...prev,
          [data.agent]: { status: 'done', output: data.output },
        }));
        break;

      case 'complete':
        setFinalText(data.final);
        setIsRunning(false);
        break;

      case 'error':
        setError(data.message);
        setIsRunning(false);
        break;

      default:
        break;
    }
  }

  const showPipeline = isRunning || finalText || error;

  return (
    <div className="app" id="app-root">
      <Header provider={provider} model={model} />

      <main className="app-main">
        <section className="section-topic">
          <TopicInput onSubmit={runCrew} isRunning={isRunning} />
        </section>

        {showPipeline && (
          <section className="section-pipeline">
            <AgentPipeline agentStates={agentStates} />
          </section>
        )}

        {(finalText || error) && (
          <section className="section-result">
            <ResultPanel
              topic={currentTopic}
              finalText={finalText}
              error={error}
            />
          </section>
        )}
      </main>
    </div>
  );
}
