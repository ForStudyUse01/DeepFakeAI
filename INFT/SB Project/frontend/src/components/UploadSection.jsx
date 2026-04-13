import { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Smartphone } from 'lucide-react';

export default function UploadSection({ onAnalyze }) {
  const [dragActive, setDragActive] = useState(false);
  const [mode, setMode] = useState('upload'); // 'upload' or 'manual'
  const fileInputRef = useRef(null);

  const [manualData, setManualData] = useState({
    device_type: 'smartphone',
    brand: '',
    model: '',
    condition: 'Average'
  });

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    // In a real app we'd upload the file and get an image URL.
    // Here we'll just simulate by sending an empty request which uses defaults.
    onAnalyze({});
  };

  const submitManual = (e) => {
    e.preventDefault();
    onAnalyze({
      device_type: manualData.device_type,
      brand: manualData.brand || 'Unknown',
      model: manualData.model || 'Unknown Device',
      condition: manualData.condition
    });
  };

  return (
    <div className="card animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        <button 
          className={`btn ${mode === 'upload' ? 'btn-primary' : 'btn-secondary'}`} 
          onClick={() => setMode('upload')}
          style={{ flex: 1 }}
        >
          <ImageIcon size={18} /> AI Image Upload
        </button>
        <button 
          className={`btn ${mode === 'manual' ? 'btn-primary' : 'btn-secondary'}`} 
          onClick={() => setMode('manual')}
          style={{ flex: 1 }}
        >
          <Smartphone size={18} /> Manual Entry
        </button>
      </div>

      {mode === 'upload' ? (
        <div 
          className={`upload-zone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            ref={fileInputRef}
            type="file" 
            accept="image/*" 
            style={{ display: 'none' }} 
            onChange={handleChange}
          />
          <UploadCloud size={64} color="var(--accent-primary)" style={{ marginBottom: '1rem', opacity: 0.8 }} />
          <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Drop device image here</h3>
          <p style={{ color: 'var(--text-secondary)' }}>or click to browse from your computer</p>
          <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            AI will automatically detect the device model, condition, and analyze visible damage.
          </p>
        </div>
      ) : (
        <form onSubmit={submitManual} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Device Type</label>
              <select 
                style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white' }}
                value={manualData.device_type}
                onChange={(e) => setManualData({...manualData, device_type: e.target.value})}
              >
                <option value="smartphone">Smartphone</option>
                <option value="tablet">Tablet</option>
                <option value="laptop">Laptop</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Brand</label>
              <input 
                type="text" 
                placeholder="e.g., Apple, Samsung" 
                style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white' }}
                value={manualData.brand}
                onChange={(e) => setManualData({...manualData, brand: e.target.value})}
              />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Model</label>
              <input 
                type="text" 
                placeholder="e.g., iPhone 13 Pro" 
                style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white' }}
                value={manualData.model}
                onChange={(e) => setManualData({...manualData, model: e.target.value})}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Estimated Condition</label>
              <select 
                style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'white' }}
                value={manualData.condition}
                onChange={(e) => setManualData({...manualData, condition: e.target.value})}
              >
                <option value="Good">Good</option>
                <option value="Average">Average</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Analyze Manual Data
          </button>
        </form>
      )}
    </div>
  );
}
