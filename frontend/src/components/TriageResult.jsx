import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Copy,
  Check,
  HelpCircle,
} from 'lucide-react';

export default function TriageResult({ result, copied, onCopy }) {
  if (!result) {
    return (
      <div
        style={{
          height: '100%',
          minHeight: '380px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          color: '#94a3b8',
          padding: '20px',
        }}
      >
        <Shield size={42} color="#6366f1" style={{ marginBottom: '12px' }} />
        <h3 style={{ margin: '0 0 8px 0', color: '#f8fafc' }}>
          Ready to Triage Incoming Issues
        </h3>
        <p style={{ maxWidth: '420px', fontSize: '14px', margin: 0 }}>
          Select a sample preset or paste any GitHub bug report. TriageGuard AI will
          search live evidence via <strong>Tavily</strong> and verify completeness &amp;
          safety via <strong>Nebius</strong>.
        </p>
      </div>
    );
  }

  const getVerdictStyle = (verdict) => {
    switch (verdict) {
      case 'SECURITY_WARNING':
        return { bg: 'rgba(239,68,68,0.15)', color: '#f87171', border: '#ef4444' };
      case 'LIKELY_DUPLICATE':
        return { bg: 'rgba(6,182,212,0.15)', color: '#22d3ee', border: '#06b6d4' };
      case 'LIKELY_VALID_BUG':
        return { bg: 'rgba(16,185,129,0.15)', color: '#34d399', border: '#10b981' };
      default:
        return { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: '#f59e0b' };
    }
  };

  const style = getVerdictStyle(result.verdict);
  const isUnsafe = result.safety_status === 'UNSAFE_CODE_DETECTED';
  const barColor =
    result.completeness_score >= 70
      ? '#10b981'
      : result.completeness_score >= 40
      ? '#f59e0b'
      : '#ef4444';

  return (
    <section>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          paddingBottom: '16px',
          borderBottom: '1px solid #1e293b',
        }}
      >
        <div>
          <span
            className="mono"
            style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}
          >
            TRIAGE VERDICT
          </span>
          <span
            className="badge mono"
            style={{ background: style.bg, color: style.color, border: `1px solid ${style.border}` }}
          >
            {result.verdict}
          </span>
        </div>

        <div style={{ minWidth: '180px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
            <span style={{ color: '#94a3b8' }}>Report Completeness</span>
            <strong>{result.completeness_score}/100</strong>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${result.completeness_score}%`, background: barColor }}
            />
          </div>
        </div>
      </header>

      <aside
        style={{
          marginTop: '16px',
          padding: '12px 14px',
          borderRadius: '10px',
          background: isUnsafe ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.1)',
          border: isUnsafe ? '1px solid #ef4444' : '1px solid rgba(16,185,129,0.35)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px',
          fontSize: '13px',
        }}
      >
        {isUnsafe ? (
          <AlertTriangle size={18} color="#f87171" style={{ flexShrink: 0, marginTop: '2px' }} />
        ) : (
          <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0, marginTop: '2px' }} />
        )}
        <div>
          <strong className="mono" style={{ display: 'block', marginBottom: '2px' }}>
            {isUnsafe
              ? 'SECURITY GUARDRAIL: DO NOT RUN WITHOUT SANDBOX'
              : 'UNTRUSTED CODE CHECK: NO DANGEROUS COMMANDS DETECTED'}
          </strong>
          <span style={{ color: '#cbd5e1' }}>{result.safety_warning}</span>
        </div>
      </aside>

      <div className="sub-grid">
        <article className="box">
          <h4 style={{ color: '#34d399' }}>
            <CheckCircle2 size={15} /> Verified Facts (Evidence-Backed)
          </h4>
          <ul className="list">
            {result.verified_facts.length > 0 ? (
              result.verified_facts.map((item, idx) => <li key={idx}>{item}</li>)
            ) : (
              <li>No claims verified yet—awaiting reproduction details.</li>
            )}
          </ul>
        </article>

        <article className="box">
          <h4 style={{ color: '#fbbf24' }}>
            <HelpCircle size={15} /> Unverified Hypotheses (Not Confirmed)
          </h4>
          <ul className="list">
            {result.unverified_hypotheses.length > 0 ? (
              result.unverified_hypotheses.map((item, idx) => <li key={idx}>{item}</li>)
            ) : (
              <li>No unverified hypotheses generated.</li>
            )}
          </ul>
        </article>
      </div>

      <div className="sub-grid">
        <article className="box">
          <h4 style={{ color: '#f87171' }}>
            <XCircle size={15} /> Missing Environment Info
          </h4>
          <ul className="list">
            {result.missing_info.length > 0 ? (
              result.missing_info.map((item, idx) => <li key={idx}>{item}</li>)
            ) : (
              <li>All essential reproduction details provided!</li>
            )}
          </ul>
        </article>

        <article className="box">
          <h4 style={{ color: '#22d3ee' }}>
            <ExternalLink size={15} /> Tavily Live Search Evidence
          </h4>
          {result.sources.length > 0 ? (
            result.sources.map((src, idx) => (
              <a
                key={idx}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="source-item"
              >
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {src.title} <ExternalLink size={12} />
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>
                  {src.snippet}...
                </div>
              </a>
            ))
          ) : (
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
              No matching public issues found via Tavily.
            </p>
          )}
        </article>
      </div>

      <footer style={{ marginTop: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="mono" style={{ fontSize: '12px', color: '#94a3b8' }}>
            SUGGESTED MAINTAINER REPLY
          </span>
          <button type="button" className="copy-btn" onClick={onCopy}>
            {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Reply'}
          </button>
        </div>
        <pre className="reply-box">{result.suggested_reply}</pre>
      </footer>
    </section>
  );
}
