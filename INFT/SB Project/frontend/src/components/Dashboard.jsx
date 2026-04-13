import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { DollarSign, AlertTriangle, Leaf, Wrench, CheckCircle, Smartphone, Award, Link as LinkIcon, Info, Activity, ShieldCheck, TrendingUp } from 'lucide-react';

export default function Dashboard({ data }) {
  const device = data.device || data.device_detection;
  const prices = data.prices || {
    resale: data.pricing_analysis?.resale_price ?? 0,
    exchange: data.pricing_analysis?.exchange_price ?? 0,
    refurbish: data.pricing_analysis?.refurbished_value ?? 0,
  };
  const repair = data.repair || data.repair_assistant;
  const metals = data.metals || {
    gold_mg: data.sustainability?.gold_content_mg ?? 0,
    silver_mg: data.sustainability?.silver_content_mg ?? 0,
    copper_g: data.sustainability?.copper_content_g ?? 0,
    base_scrap_value: data.sustainability?.total_scrap_value ?? 0,
  };
  const co2Saved = data.co2_saved ?? data.sustainability?.co2_saved_kg ?? 0;
  const options = data.options || data.pricing_analysis?.options || [];
  const bestRecommendation = data.decision || data.pricing_analysis?.best_recommendation || 'Review';

  const healthScore = device?.condition_score ?? 0;
  const resaleValue = prices.resale ?? 0;
  const statusLabel = healthScore >= 75 ? 'Repairable' : healthScore >= 45 ? 'Risky' : 'Critical';
  const statusClass = healthScore >= 75 ? 'badge-success' : healthScore >= 45 ? 'badge-warning' : 'badge-danger';

  const getScoreColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const chartData = [
    { name: 'Resell As-Is', value: prices.resale ?? 0, color: '#8b5cf6' },
    { name: 'Exchange', value: prices.exchange ?? 0, color: '#0ea5e9' },
    { name: 'Refurbished', value: prices.refurbish ?? 0, color: '#10b981' },
  ];

  return (
    <div className="dashboard-grid animate-fade-in">
      <div className="metric-strip" style={{ gridColumn: 'span 12' }}>
        <div className="metric-card glass-card">
          <div className="metric-icon"><Activity size={20} /></div>
          <div>
            <div className="metric-label">Device Health</div>
            <div className="metric-value">{healthScore}%</div>
          </div>
        </div>
        <div className="metric-card glass-card">
          <div className="metric-icon"><TrendingUp size={20} /></div>
          <div>
            <div className="metric-label">Resale Value</div>
            <div className="metric-value">Rs {Math.round(resaleValue)}</div>
          </div>
        </div>
        <div className="metric-card glass-card">
          <div className="metric-icon"><Leaf size={20} /></div>
          <div>
            <div className="metric-label">CO2 Saved</div>
            <div className="metric-value">{co2Saved} kg</div>
          </div>
        </div>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 8', display: 'flex', alignItems: 'center', gap: '2rem' }}>
        <div className="score-circle" style={{ borderColor: getScoreColor(healthScore), boxShadow: `0 0 30px ${getScoreColor(healthScore)}40` }}>
          <span style={{ color: getScoreColor(healthScore) }}>{healthScore}</span>
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Smartphone size={24} /> {device?.brand} {device?.model}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginTop: '0.25rem' }}>
            Type: <span style={{ color: 'white' }}>{device?.device_type}</span> |
            Condition: <span style={{ color: 'white' }}> {device?.condition}</span>
          </p>
          <div className="progress-track" style={{ marginTop: '1rem' }}>
            <div className="progress-fill" style={{ width: `${healthScore}%`, background: getScoreColor(healthScore) }} />
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className={`badge ${statusClass}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <ShieldCheck size={14} /> {statusLabel}
            </span>
            {(device?.damage_identified || []).map((damage, i) => (
              <span key={i} className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <AlertTriangle size={14} /> {damage}
              </span>
            ))}
            {(device?.damage_identified || []).length === 0 && (
              <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <CheckCircle size={14} /> Premium Condition
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'var(--accent-gradient)', border: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Award size={24} color="white" />
          <h3 style={{ color: 'white', margin: 0 }}>Best Option</h3>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 700, color: 'white', letterSpacing: '-0.02em' }}>
          {bestRecommendation}
        </div>
        <p style={{ color: 'rgba(255,255,255,0.8)', marginTop: '0.5rem' }}>
          Highest projected profit/value retention among all options.
        </p>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 8' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <DollarSign size={20} className="text-gradient" /> Market Value Analysis
        </h3>
        <div style={{ height: '300px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--text-secondary)" tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-secondary)" tickLine={false} axisLine={false} tickFormatter={(val) => `Rs ${val}`} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                formatter={(value) => [`Rs ${value}`, 'Value']}
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 4' }}>
        <h3 style={{ marginBottom: '1.5rem' }}>Decision Breakdown</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {options.map((opt, i) => (
            <div key={i} style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong style={{ color: 'white' }}>{opt.option_type}</strong>
                <span style={{ color: opt.profit_loss > 0 ? 'var(--success)' : 'var(--danger)' }}>
                  Rs {opt.profit_loss.toFixed(2)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span>Value: Rs {opt.estimated_value.toFixed(2)}</span>
                <span>Confidence: {opt.confidence}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 6' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Wrench size={20} className="text-gradient" /> Repair Assistant
        </h3>

        <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Difficulty</div>
            <div style={{ fontSize: '1.1rem', color: 'white' }}>{repair?.difficulty_level}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Time Estimate</div>
            <div style={{ fontSize: '1.1rem', color: 'white' }}>{repair?.estimated_time_minutes} mins</div>
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Cost Estimate</div>
            <div style={{ fontSize: '1.1rem', color: 'white' }}>Rs {repair?.estimated_cost?.toFixed(2)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <h4 style={{ marginBottom: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Repair Steps:</h4>
            <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {(repair?.steps || []).map((step) => (
                <li key={step.step_number} style={{ color: 'var(--text-primary)' }}>{step.instruction}</li>
              ))}
            </ol>
          </div>

          {(repair?.recommended_parts || []).length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h4 style={{ marginBottom: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Recommended Parts:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {repair.recommended_parts.map((part, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                    <span style={{ fontSize: '0.9rem' }}>{part.name} - Rs {part.estimated_price.toFixed(2)}</span>
                    <a href={part.mock_link} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.25rem', textDecoration: 'none', fontSize: '0.85rem' }}>
                      <LinkIcon size={14} /> Buy
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card glass-card" style={{ gridColumn: 'span 6', display: 'flex', flexDirection: 'column' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Leaf size={20} className="text-gradient" /> Eco & E-Waste Impact
        </h3>

        <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.02))', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.2)', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Leaf size={24} color="#10b981" />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981' }}>{co2Saved} kg</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>CO2 Emissions Saved by Reusing</div>
            </div>
          </div>
        </div>

        <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Info size={16} /> Device Scrap Metal Value
        </h4>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.85rem', color: '#fbbf24' }}>Gold Content</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{metals.gold_mg} mg</div>
          </div>
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Silver Content</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{metals.silver_mg} mg</div>
          </div>
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.85rem', color: '#b45309' }}>Copper Content</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>{metals.copper_g} g</div>
          </div>
          <div style={{ padding: '1rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '8px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--accent-primary)' }}>Total Metal Value</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--accent-primary)' }}>Rs {metals.base_scrap_value?.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
