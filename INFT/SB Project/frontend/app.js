// Initialize Icons
lucide.createIcons();
let marketChartInstance = null;
let trendsChartInstance = null;

const DEVICE_MAP = {
  "Smartphone": {
    "Apple": ["iPhone 11","iPhone 12","iPhone 13","iPhone 14"],
    "Samsung": ["Galaxy S21","Galaxy S22","Galaxy S23"]
  },
  "Laptop": {
    "HP": ["Pavilion","Envy"],
    "Dell": ["Inspiron","XPS"]
  },
  "Tablet": {
    "Apple": ["iPad 9","iPad Air"],
    "Samsung": ["Tab S7","Tab S8"]
  }
};

function populateSelect(selectId, options) {
  const select = document.getElementById(selectId);
  if (!select) return;
  select.innerHTML = '';
  options.forEach(opt => {
    const el = document.createElement('option');
    el.value = opt;
    el.textContent = opt;
    select.appendChild(el);
  });
}

function bindHierarchicalDropdowns(typeId, brandId, modelId, onChangeCallback = null) {
  const typeSelect = document.getElementById(typeId);
  const brandSelect = document.getElementById(brandId);
  const modelSelect = document.getElementById(modelId);

  populateSelect(typeId, Object.keys(DEVICE_MAP));

  const updateBrands = () => {
    const type = typeSelect.value;
    const brands = Object.keys(DEVICE_MAP[type] || {});
    populateSelect(brandId, brands);
    updateModels();
  };

  const updateModels = () => {
    const type = typeSelect.value;
    const brand = brandSelect.value;
    const models = (DEVICE_MAP[type] && DEVICE_MAP[type][brand]) ? DEVICE_MAP[type][brand] : [];
    populateSelect(modelId, models);
    if (onChangeCallback) onChangeCallback();
  };

  typeSelect.addEventListener('change', updateBrands);
  brandSelect.addEventListener('change', updateModels);
  if (onChangeCallback) modelSelect.addEventListener('change', onChangeCallback);

  updateBrands();
}

document.addEventListener('DOMContentLoaded', () => {
  bindHierarchicalDropdowns('inputType', 'inputBrand', 'inputModel');
  bindHierarchicalDropdowns('trendDeviceType', 'trendBrand', 'trendModel', renderTrendsChart);
});
function renderTrendsChart() {
  const ctx = document.getElementById('trendsChart').getContext('2d');
  
  if (trendsChartInstance) {
    trendsChartInstance.destroy();
  }

  const modelSelect = document.getElementById('trendModel');
  const selectedModel = modelSelect && modelSelect.value ? modelSelect.value : 'iPhone 13';
  const typeSelect = document.getElementById('trendDeviceType');
  const selectedType = typeSelect && typeSelect.value ? typeSelect.value : 'Smartphone';

  let baseValue = 54000;
  if (selectedType === 'Laptop') baseValue = 75000;
  if (selectedType === 'Tablet') baseValue = 40000;
  
  const bump = (selectedModel.length * 1500) % 10000;
  baseValue += bump;

  const dataPoints = Array.from({length: 12}, (_, i) => baseValue - (i * (baseValue * 0.03)) - (Math.random() * 800));

  Chart.defaults.color = '#a1a1aa';
  Chart.defaults.font.family = 'Inter';

  trendsChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: selectedModel,
          data: dataPoints,
          borderColor: '#4f46e5',
          tension: 0.4,
          fill: true,
          backgroundColor: 'rgba(79, 70, 229, 0.1)'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: {
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, border: { display: false } },
        x: { grid: { display: false }, border: { display: false } }
      }
    }
  });
}

function navTo(viewId, linkId) {
  const views = ['view-home', 'view-devices', 'view-trends', 'view-settings', 'view-repair'];
  const links = ['nav-home', 'nav-devices', 'nav-trends', 'nav-settings', 'nav-repair'];
  
  views.forEach(id => document.getElementById(id).classList.add('hidden'));
  links.forEach(id => {
    const el = document.getElementById(id);
    el.style.color = 'var(--text-secondary)';
    el.style.fontWeight = 'normal';
  });
  
  document.getElementById(viewId).classList.remove('hidden');
  const activeLink = document.getElementById(linkId);
  activeLink.style.color = 'var(--accent-primary)';
  activeLink.style.fontWeight = '500';

  if (viewId === 'view-trends') {
    setTimeout(() => {
      renderTrendsChart();
    }, 50);
  }
}

function showUpload() {
  document.getElementById('zoneUpload').classList.remove('hidden');
  document.getElementById('formManual').classList.add('hidden');
  document.getElementById('btnTabUpload').classList.replace('btn-secondary', 'btn-primary');
  document.getElementById('btnTabManual').classList.replace('btn-primary', 'btn-secondary');
}

function showManual() {
  document.getElementById('zoneUpload').classList.add('hidden');
  document.getElementById('formManual').classList.remove('hidden');
  document.getElementById('btnTabManual').classList.replace('btn-secondary', 'btn-primary');
  document.getElementById('btnTabUpload').classList.replace('btn-primary', 'btn-secondary');
}

function handleFileSelect(e) {
  if (e.target.files && e.target.files[0]) {
    // Simulate image upload processing
    analyzeDevice({
      image_url: "dummy_upload.jpg",
      device_type: "Smartphone",
      brand: "Apple",
      model: "iPhone 13",
      condition: "Average",
      screen_damage: "No",
      other_damage: "None"
    });
  }
}

function submitManual() {
  const data = {
    device_type: document.getElementById('inputType').value,
    brand: document.getElementById('inputBrand').value || 'Unknown',
    model: document.getElementById('inputModel').value || 'Unknown',
    condition: document.getElementById('inputCondition').value,
    screen_damage: document.getElementById('inputScreenDamage').value,
    other_damage: document.getElementById('inputOtherDamage').value
  };
  analyzeDevice(data);
}

function resetApp() {
  document.getElementById('uploadSection').classList.remove('hidden');
  document.getElementById('dashboardSection').classList.add('hidden');
  document.getElementById('btnNewAnalysis').classList.add('hidden');
  document.getElementById('errorBox').classList.add('hidden');
}

async function analyzeDevice(payload) {
  document.getElementById('uploadSection').classList.add('hidden');
  document.getElementById('errorBox').classList.add('hidden');
  document.getElementById('loader').classList.remove('hidden');

  console.log("Sending payload to AI server:", payload);

  try {
    const response = await fetch('http://127.0.0.1:8000/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    const data = await response.json();
    console.log("Server Response:", data);
    
    setTimeout(() => {
      document.getElementById('loader').classList.add('hidden');
      populateDashboard(data);
    }, 800);
  } catch (err) {
    console.error("Failed to connect to AI server:", err.message);
    document.getElementById('loader').classList.add('hidden');
    document.getElementById('uploadSection').classList.remove('hidden');
    const errBox = document.getElementById('errorBox');
    errBox.textContent = "Failed to connect to AI server: " + err.message;
    errBox.classList.remove('hidden');
  }
}

const formatINR = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

function animateValue(id, start, end, duration) {
  const el = document.getElementById(id);
  if (!el) return;
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    el.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

function getScoreColor(score) {
  if (score >= 80) return '#10b981';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
}

let globalDeviceContext = null;

async function populateDashboard(data) {
  const { device, condition_score, prices, decision, explanation, options, repair, metals, co2_saved } = data;
  
  globalDeviceContext = data;

  // Header
  document.getElementById('btnNewAnalysis').classList.remove('hidden');
  document.getElementById('dashboardSection').classList.remove('hidden');

  // Device Info
  const sColor = getScoreColor(condition_score);
  const ring = document.getElementById('scoreCircle');
  if (ring) {
      ring.style.borderColor = sColor;
      ring.style.color = sColor;
      ring.style.boxShadow = `0 0 30px ${sColor}40`;
  }
  animateValue('scoreText', 0, condition_score, 1200);

  document.getElementById('brandModel').textContent = `${device.brand} ${device.model}`;
  document.getElementById('devType').textContent = device.device_type;
  document.getElementById('devCond').textContent = device.condition;

  const dmgContainer = document.getElementById('damageBadges');
  dmgContainer.innerHTML = '';
  if (device.damage_identified.length === 0) {
    dmgContainer.innerHTML = `<span class="badge badge-success"><i data-lucide="check-circle" style="width:14px; height:14px;"></i> Premium Condition</span>`;
  } else {
    device.damage_identified.forEach(dmg => {
      dmgContainer.innerHTML += `<span class="badge badge-warning"><i data-lucide="alert-triangle" style="width:14px; height:14px;"></i> ${dmg}</span>`;
    });
  }

  // Explainable AI & Ranked Pathways
  document.getElementById('bestOptionText').textContent = decision;
  document.getElementById('aiExplanation').textContent = explanation;
  
  const confidencePercent = Math.round(device.confidence * 100);
  animateValue('aiConfidence', 0, confidencePercent, 1000);

  const optsContainer = document.getElementById('optionsBreakdown');
  optsContainer.innerHTML = '';
  options.forEach((opt, index) => {
    const isLoss = opt.profit_loss < 0;
    const profitColor = isLoss ? 'var(--danger)' : 'var(--success)';
    optsContainer.innerHTML += `
      <div class="rank-item rank-item-${index}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:var(--text-primary); font-size:1.1rem;">#${index + 1} ${opt.option_type}</strong>
          <span style="color:${profitColor}; font-weight:700; font-size:1.2rem;">${isLoss ? '-' : '+'}${formatINR(Math.abs(opt.profit_loss))}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.85rem; color:var(--text-secondary);">
          <span>Gross Revenue: ${formatINR(opt.estimated_value)}</span>
          <span style="display:flex; align-items:center; gap:0.25rem;"><i data-lucide="bar-chart" style="width:12px; height:12px;"></i> ${opt.confidence} Confidence</span>
        </div>
      </div>
    `;
  });

  // Repair Master Sync
  document.getElementById('repairContextDevice').textContent = `${device.brand} ${device.model}`;
  document.getElementById('repairContextCondition').textContent = `Condition: ${device.condition} (Score: ${condition_score})`;
  
  const rcDamages = document.getElementById('repairContextDamages');
  rcDamages.innerHTML = '';
  device.damage_identified.forEach(dmg => {
     rcDamages.innerHTML += `<span class="badge badge-warning">${dmg}</span>`;
  });

  document.getElementById('repDiff').textContent = repair.difficulty_level;
  document.getElementById('repTime').textContent = `${repair.estimated_time_minutes} mins`;
  document.getElementById('repCost').textContent = formatINR(repair.estimated_cost);

  const pList = document.getElementById('partsList');
  if (repair.recommended_parts.length > 0) {
    document.getElementById('partsContainer').classList.remove('hidden');
    pList.innerHTML = '';
    repair.recommended_parts.forEach(p => {
       pList.innerHTML += `<div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem; background:rgba(0,0,0,0.03); border-radius:8px;">
          <span style="font-size:0.9rem;">${p.name} - ${formatINR(p.estimated_price)}</span>
          <a href="${p.mock_link}" target="_blank" style="color:var(--accent-primary); font-size:0.85rem; text-decoration:none;">Buy</a>
       </div>`;
    });
  } else {
    document.getElementById('partsContainer').classList.add('hidden');
  }

  document.getElementById('chatInput').disabled = false;
  document.getElementById('chatBtn').disabled = false;

  // Sustainability & Live Metals
  try {
    const mRes = await fetch('http://127.0.0.1:8000/api/metal-prices');
    if (!mRes.ok) throw new Error('Live metal API down');
    const liveMetals = await mRes.json();
    
    document.getElementById('susGold').textContent = `${metals.gold_mg.toFixed(1)} mg (${formatINR((metals.gold_mg / 1000) * liveMetals.gold_per_g)})`;
    document.getElementById('susSilver').textContent = `${metals.silver_mg.toFixed(1)} mg (${formatINR((metals.silver_mg / 1000) * liveMetals.silver_per_g)})`;
    document.getElementById('susCopper').textContent = `${metals.copper_g.toFixed(1)} g (${formatINR((metals.copper_g / 1000) * liveMetals.copper_per_kg)})`;
    
    const liveTotal = ((metals.gold_mg / 1000) * liveMetals.gold_per_g) + 
                      ((metals.silver_mg / 1000) * liveMetals.silver_per_g) + 
                      ((metals.copper_g / 1000) * liveMetals.copper_per_kg);
    document.getElementById('susTotal').textContent = formatINR(liveTotal);
  } catch (err) {
    console.error("Metal fetch failed, using fallback static data.", err);
    document.getElementById('susGold').textContent = `${metals.gold_mg} mg`;
    document.getElementById('susSilver').textContent = `${metals.silver_mg} mg`;
    document.getElementById('susCopper').textContent = `${metals.copper_g} g`;
    document.getElementById('susTotal').textContent = formatINR(metals.base_scrap_value);
  }

  document.getElementById('susCo2').textContent = `${co2_saved} kg`;

  lucide.createIcons();
  renderChart(prices);

  // Auto Scroll
  setTimeout(() => {
    window.scrollTo({
      top: document.getElementById('dashboardSection').offsetTop - 30,
      behavior: 'smooth'
    });
  }, 100);
}

function renderChart(prices) {
  const ctx = document.getElementById('marketChart').getContext('2d');
  
  if (marketChartInstance) {
    marketChartInstance.destroy();
  }

  Chart.defaults.color = '#a1a1aa';
  Chart.defaults.font.family = 'Inter';

  marketChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Resell As-Is', 'Exchange', 'Refurbished'],
      datasets: [{
        label: 'Value (₹)',
        data: [prices.resale, prices.exchange, prices.refurbish],
        backgroundColor: ['#8b5cf6', '#0ea5e9', '#10b981'],
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          grid: { color: 'rgba(0,0,0,0.05)' },
          border: { display: false }
        },
        x: {
          grid: { display: false },
          border: { display: false }
        }
      }
    }
  });
}

async function sendChatMessage() {
  const inputEl = document.getElementById('chatInput');
  const query = inputEl.value.trim();
  if (!query || !globalDeviceContext) return;
  
  inputEl.value = '';
  const history = document.getElementById('chatHistory');
  
  // User bubble
  history.innerHTML += `<div class="chat-bubble user"><p>${query}</p></div>`;
  history.scrollTop = history.scrollHeight;
  
  // Typing indicator
  const typingId = 'typing-' + Date.now();
  history.innerHTML += `<div id="${typingId}" class="chat-bubble server typing-indicator"><span></span><span></span><span></span></div>`;
  history.scrollTop = history.scrollHeight;

  try {
    const d = globalDeviceContext.device;
    const reqBody = {
      query: query,
      device_type: d.device_type,
      brand: d.brand,
      model: d.model,
      condition: d.condition,
      damage_identified: d.damage_identified
    };
    
    const res = await fetch('http://127.0.0.1:8000/api/chat-repair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqBody)
    });
    
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    
    document.getElementById(typingId).remove();
    history.innerHTML += `<div class="chat-bubble server"><p>${data.reply}</p></div>`;
    history.scrollTop = history.scrollHeight;
    
  } catch(err) {
    document.getElementById(typingId).remove();
    history.innerHTML += `<div class="chat-bubble server" style="color:var(--danger);"><p>Error connecting to AI diagnostic server.</p></div>`;
  }
}
