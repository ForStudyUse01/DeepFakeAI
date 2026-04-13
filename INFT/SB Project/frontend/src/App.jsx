import { useState } from 'react';
import { Activity, LayoutDashboard, Settings, Smartphone, Cpu } from 'lucide-react';
import UploadSection from './components/UploadSection';
import Dashboard from './components/Dashboard';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

function App() {
  const [analysisData, setAnalysisData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAnalyze = async (deviceDetails) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deviceDetails)
      });
      if (!response.ok) throw new Error('Failed to analyze device');
      const data = await response.json();
      // add a small delay to show the nice loading animation
      setTimeout(() => {
        setAnalysisData(data);
        setLoading(false);
      }, 800);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div>
          <h2 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
            <Cpu size={28} />
            SmartLife AI
          </h2>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <a href="#" style={{ color: 'var(--accent-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 500 }}>
            <LayoutDashboard size={20} /> Dashboard
          </a>
          <a href="#" style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', transition: 'color 0.2s' }}>
            <Smartphone size={20} /> My Devices
          </a>
          <a href="#" style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', transition: 'color 0.2s' }}>
            <Activity size={20} /> Market Trends
          </a>
          <a href="#" style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem', transition: 'color 0.2s' }}>
            <Settings size={20} /> Settings
          </a>
        </nav>
      </aside>

      <main className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Device Analysis</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Evaluate health, market value, and sustainability.</p>
          </div>
          {analysisData && (
            <button className="btn btn-secondary" onClick={() => setAnalysisData(null)}>
              Analyze New Device
            </button>
          )}
        </header>

        {error && (
          <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '8px', marginBottom: '2rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            Error: {error}
          </div>
        )}

        {loading ? (
          <div className="loader-container">
            <div className="spinner"></div>
            <p style={{ marginTop: '1.5rem', color: 'var(--text-secondary)', fontSize: '1.1rem' }}>AI Module processing device forensics...</p>
          </div>
        ) : !analysisData ? (
          <UploadSection onAnalyze={handleAnalyze} />
        ) : (
          <Dashboard data={analysisData} />
        )}
      </main>
    </div>
  );
}

export default App;
