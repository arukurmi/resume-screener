import { useState, useRef, useEffect, useCallback } from "react";
import "./App.css";

const API = "http://localhost:3001";

function ScoreBadge({ score }) {
  const color = score >= 70 ? "#22c55e" : score >= 40 ? "#f59e0b" : "#ef4444";
  const radius = 36;
  const circ = 2 * Math.PI * radius;
  const dash = (score / 100) * circ;

  return (
    <div className="score-badge">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle
          cx="48" cy="48" r={radius}
          fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 48 48)"
        />
        <text x="48" y="48" textAnchor="middle" dominantBaseline="central"
          fontSize="22" fontWeight="700" fill={color}>
          {score}
        </text>
      </svg>
      <span className="score-label" style={{ color }}>/ 100</span>
    </div>
  );
}

function Spinner() {
  return <span className="spinner" aria-label="Loading" />;
}

function scoreColor(s) {
  return s >= 70 ? "#22c55e" : s >= 40 ? "#f59e0b" : "#ef4444";
}

export default function App() {
  const [jobDescription, setJobDescription] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [countdown, setCountdown] = useState(null); // seconds remaining before auto-retry

  const [pastOpen, setPastOpen] = useState(false);
  const [pastAnalyses, setPastAnalyses] = useState(null);
  const [pastLoading, setPastLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const fileRef = useRef();
  // Holds the FormData for the pending retry so the countdown effect can fire it
  const pendingFormRef = useRef(null);

  const submitAnalysis = useCallback(async (form) => {
    setLoading(true);
    setResult(null);
    setError("");
    setCountdown(null);
    try {
      const res = await fetch(`${API}/api/analyze`, { method: "POST", body: form });
      const data = await res.json();

      if (res.status === 429) {
        const seconds = data.retryAfter ?? 30;
        pendingFormRef.current = form;
        setCountdown(seconds);
        return;
      }

      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
      setPastAnalyses(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Tick the countdown down every second; fire retry when it reaches 0
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      const form = pendingFormRef.current;
      pendingFormRef.current = null;
      setCountdown(null);
      if (form) submitAnalysis(form);
      return;
    }
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown, submitAnalysis]);

  function handleAnalyze(e) {
    e.preventDefault();
    if (!file) return setError("Please upload a resume file.");
    if (!jobDescription.trim()) return setError("Please enter a job description.");

    const form = new FormData();
    form.append("resume", file);
    form.append("jobDescription", jobDescription);
    submitAnalysis(form);
  }

  function handleDownload() {
    if (!result) return;
    const blob = new Blob([result.analysis], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.candidateName}-analysis.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleTogglePast() {
    const next = !pastOpen;
    setPastOpen(next);
    if (next && pastAnalyses === null) {
      setPastLoading(true);
      try {
        const res = await fetch(`${API}/api/analyses`);
        const data = await res.json();
        setPastAnalyses(data.results || []);
      } catch {
        setPastAnalyses([]);
      } finally {
        setPastLoading(false);
      }
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchResults([]);
    try {
      const res = await fetch(`${API}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: searchQuery }),
      });
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Resume Screener</h1>
        <p className="app-subtitle">AI-powered candidate analysis · Google Gemini + ChromaDB</p>
      </header>

      <div className="main-grid">
        {/* ── LEFT PANEL ── */}
        <section className="panel">
          <h2>New Analysis</h2>
          <form onSubmit={handleAnalyze} className="analyze-form">
            <div className="field">
              <label htmlFor="jd">Job Description</label>
              <textarea
                id="jd"
                rows={10}
                placeholder="Paste the job description here…"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Upload Resume</label>
              <div className="file-row">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => fileRef.current.click()}
                >
                  {file ? "Change file" : "Choose file"}
                </button>
                <span className="file-name">{file ? file.name : "No file chosen"}</span>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                className="visually-hidden"
                onChange={(e) => setFile(e.target.files[0] || null)}
              />
            </div>

            {error && <p className="error-msg">{error}</p>}

            {countdown !== null && (
              <p className="rate-limit-msg">
                <Spinner /> Retrying in {countdown}s…
              </p>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading || countdown !== null}>
              {loading ? <><Spinner /> Analyzing…</> : "Analyze Resume"}
            </button>
          </form>
        </section>

        {/* ── RIGHT PANEL ── */}
        <section className="panel panel-result">
          {result ? (
            <>
              <div className="result-header">
                <div>
                  <h2 className="candidate-name">{result.candidateName}</h2>
                  <p className="result-sub">Analysis complete</p>
                </div>
                {result.score !== null && <ScoreBadge score={result.score} />}
              </div>

              <div className="analysis-box">
                <pre className="analysis-text">{result.analysis}</pre>
              </div>

              <button className="btn btn-outline" onClick={handleDownload}>
                Download Analysis
              </button>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <p>Upload a resume and enter a job description<br />to see the analysis here.</p>
            </div>
          )}
        </section>
      </div>

      {/* ── PAST ANALYSES ── */}
      <section className="past-section">
        <button className="collapsible" onClick={handleTogglePast}>
          <span>Past Analyses</span>
          <span className="chevron">{pastOpen ? "▲" : "▼"}</span>
        </button>

        {pastOpen && (
          <div className="past-body">
            {pastLoading ? (
              <div className="center-row"><Spinner /></div>
            ) : pastAnalyses === null || pastAnalyses.length === 0 ? (
              <p className="muted">No analyses stored yet.</p>
            ) : (
              <ul className="analyses-list">
                {pastAnalyses.map((a, i) => (
                  <li key={i} className="analysis-row">
                    <span className="row-name">{a.candidateName}</span>
                    {a.score !== null && (
                      <span className="row-score" style={{ color: scoreColor(a.score) }}>
                        {a.score}/100
                      </span>
                    )}
                    <span className="row-date">
                      {a.timestamp ? new Date(a.timestamp).toLocaleDateString() : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <form className="search-form" onSubmit={handleSearch}>
              <input
                className="search-input"
                placeholder="Semantic search (e.g. 'React developer with 3+ years')…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-outline" disabled={searchLoading}>
                {searchLoading ? <Spinner /> : "Search"}
              </button>
            </form>

            {searchResults.length > 0 && (
              <ul className="search-results">
                {searchResults.map((r, i) => (
                  <li key={i} className="search-result">
                    <div className="search-meta">
                      <strong>{r.candidateName}</strong>
                      {r.score !== null && (
                        <span style={{ color: scoreColor(r.score) }}>{r.score}/100</span>
                      )}
                      <span className="muted">
                        Similarity: {(1 - r.similarityScore).toFixed(2)}
                      </span>
                    </div>
                    <p className="search-excerpt">{r.excerpt}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
