// ─── Login ────────────────────────────────────────────────────────────────────
function doLogin() {
  const name  = document.getElementById('login-name').value.trim();
  const email = document.getElementById('login-email').value.trim();
  const errEl = document.getElementById('login-error');

  if (!name)  { errEl.textContent = 'Please enter your name.'; return; }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEl.textContent = 'Please enter a valid email.'; return;
  }
  errEl.textContent = '';

  localStorage.setItem('stockiq_user', JSON.stringify({ name, email }));
  applyUser({ name, email });
}

function doLogout() {
  localStorage.removeItem('stockiq_user');
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('login-name').value = '';
  document.getElementById('login-email').value = '';
}

function applyUser(user) {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  document.getElementById('user-name-display').textContent = user.name;
  document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
  // update dashboard greeting
  const ph = document.getElementById('page-dashboard').querySelector('.page-header p');
  if (ph) ph.textContent = 'Welcome back, ' + user.name + '. Here\'s your activity overview.';
  refreshDashboard();
}

// ─── State ───────────────────────────────────────────────────────────────────
let mode = 'single';
let history = JSON.parse(localStorage.getItem('stockiq_history') || '[]');
let stats = JSON.parse(localStorage.getItem('stockiq_stats') || '{"profit":0,"analyses":0,"txs":0,"days":0}');
let lastResult = null;
let lastPrices = null;

// ─── Clock ────────────────────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent = now.toLocaleTimeString();
}
setInterval(updateClock, 1000);
updateClock();

// ─── Navigation ───────────────────────────────────────────────────────────────
function navigate(page, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  if (el) el.classList.add('active');
  document.getElementById('topbar-title').textContent =
    { dashboard: 'Dashboard', analyzer: 'Analyzer', history: 'History', about: 'About' }[page];
  if (page === 'dashboard') refreshDashboard();
  if (page === 'history') renderHistory();
  // close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── Mode ─────────────────────────────────────────────────────────────────────
function setMode(m, el) {
  mode = m;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('k-wrap').style.display = m === 'k' ? 'block' : 'none';
}

// ─── Algorithms ───────────────────────────────────────────────────────────────
function solveSingle(prices) {
  let minP = Infinity, maxProfit = 0, buyDay = 0, sellDay = 0, tempBuy = 0;
  for (let i = 0; i < prices.length; i++) {
    if (prices[i] < minP) { minP = prices[i]; tempBuy = i; }
    else if (prices[i] - minP > maxProfit) {
      maxProfit = prices[i] - minP; buyDay = tempBuy; sellDay = i;
    }
  }
  const txs = maxProfit > 0 ? [{ buy: buyDay, sell: sellDay, profit: maxProfit }] : [];
  return { profit: maxProfit, transactions: txs, algo: 'DP — O(n) · Single Transaction' };
}

function solveMulti(prices) {
  let profit = 0; const txs = []; let i = 0;
  while (i < prices.length - 1) {
    while (i < prices.length - 1 && prices[i] >= prices[i + 1]) i++;
    const buyDay = i;
    while (i < prices.length - 1 && prices[i] <= prices[i + 1]) i++;
    const sellDay = i;
    if (sellDay > buyDay) { const p = prices[sellDay] - prices[buyDay]; profit += p; txs.push({ buy: buyDay, sell: sellDay, profit: p }); }
  }
  return { profit, transactions: txs, algo: 'Greedy — O(n) · Unlimited Transactions' };
}

function solveK(prices, k) {
  const n = prices.length;
  if (k >= Math.floor(n / 2)) return { ...solveMulti(prices), algo: `Greedy — O(n) · K≥n/2 (unlimited)` };
  const dp = Array.from({ length: k + 1 }, () => new Array(n).fill(0));
  for (let t = 1; t <= k; t++) {
    let maxSoFar = -Infinity, bestBuy = 0;
    for (let d = 1; d < n; d++) {
      if (dp[t - 1][d - 1] - prices[d - 1] > maxSoFar) { maxSoFar = dp[t - 1][d - 1] - prices[d - 1]; bestBuy = d - 1; }
      dp[t][d] = Math.max(dp[t][d - 1], maxSoFar + prices[d]);
    }
  }
  const totalProfit = dp[k][n - 1];
  const greedy = solveMulti(prices);
  const topK = [...greedy.transactions].sort((a, b) => b.profit - a.profit).slice(0, k);
  return { profit: totalProfit, transactions: topK, algo: `DP — O(kn) · At Most ${k} Transactions` };
}

function runAlgo(prices) {
  if (mode === 'single') return solveSingle(prices);
  if (mode === 'multi') return solveMulti(prices);
  const k = parseInt(document.getElementById('k-val').value) || 2;
  return solveK(prices, k);
}

// ─── Parse & Validate ─────────────────────────────────────────────────────────
function parsePrices(raw) {
  const prices = raw.split(/[\s,]+/).filter(Boolean).map(Number);
  if (prices.length < 2) return { error: 'Enter at least 2 prices.' };
  if (prices.some(isNaN)) return { error: 'Invalid input — numbers only.' };
  if (prices.some(p => p < 0)) return { error: 'Prices must be non-negative.' };
  return { prices };
}

// ─── Analyzer Page ────────────────────────────────────────────────────────────
function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg; el.classList.toggle('show', !!msg);
}

function runAnalysis() {
  showError('a-error', '');
  const { prices, error } = parsePrices(document.getElementById('a-prices').value);
  if (error) return showError('a-error', error);
  const result = runAlgo(prices);
  lastResult = result; lastPrices = prices;
  renderAnalyzerResult(prices, result);
  saveToHistory(prices, result);
  updateStats(result, prices);
}

function renderAnalyzerResult(prices, result) {
  document.getElementById('a-result').style.display = 'block';
  document.getElementById('a-algo-tag').textContent = result.algo;
  document.getElementById('a-profit').textContent = '$' + result.profit.toFixed(2);
  document.getElementById('a-txcount').textContent = result.transactions.length;

  const min = Math.min(...prices), max = Math.max(...prices);
  const avg = (prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2);
  document.getElementById('a-stats').innerHTML = `
    <div class="stat"><div class="val" style="color:var(--accent)">$${min}</div><div class="lbl">Min</div></div>
    <div class="stat"><div class="val" style="color:var(--red)">$${max}</div><div class="lbl">Max</div></div>
    <div class="stat"><div class="val" style="color:var(--accent2)">$${avg}</div><div class="lbl">Avg</div></div>
    <div class="stat"><div class="val">${prices.length}</div><div class="lbl">Days</div></div>
  `;

  const txEl = document.getElementById('a-txlist');
  txEl.innerHTML = result.transactions.length === 0
    ? '<div style="color:var(--muted);padding:12px 0;">No profitable transaction found.</div>'
    : result.transactions.map((tx, i) => `
      <div class="tx-item">
        <span class="tx-num">Tx ${i + 1}</span>
        <span class="tx-buy">BUY</span><span class="tx-price">$${prices[tx.buy]}</span>
        <span class="tx-day">Day ${tx.buy + 1}</span>
        <span style="color:var(--muted)">→</span>
        <span class="tx-sell">SELL</span><span class="tx-price">$${prices[tx.sell]}</span>
        <span class="tx-day">Day ${tx.sell + 1}</span>
        <span class="tx-gain">+$${tx.profit.toFixed(2)}</span>
      </div>`).join('');

  drawChart('a-chart', prices, result.transactions);
}

function loadExample() {
  const ex = { single: '7, 1, 5, 3, 6, 4', multi: '3, 3, 5, 0, 0, 3, 1, 4', k: '3, 2, 6, 5, 0, 3' };
  document.getElementById('a-prices').value = ex[mode];
  if (mode === 'k') document.getElementById('k-val').value = 2;
}

function clearAnalyzer() {
  document.getElementById('a-prices').value = '';
  document.getElementById('a-result').style.display = 'none';
  showError('a-error', '');
}

// ─── Quick Analyze (Dashboard) ────────────────────────────────────────────────
function quickAnalyze() {
  const { prices, error } = parsePrices(document.getElementById('quick-input').value);
  const el = document.getElementById('quick-result');
  if (error) { el.innerHTML = `<div style="color:var(--red);font-size:0.85rem;">${error}</div>`; return; }
  const result = solveSingle(prices);
  el.innerHTML = `
    <div class="quick-profit">$${result.profit.toFixed(2)}</div>
    <div class="quick-detail">${result.transactions.length > 0
      ? `Buy Day ${result.transactions[0].buy + 1} @ $${prices[result.transactions[0].buy]} → Sell Day ${result.transactions[0].sell + 1} @ $${prices[result.transactions[0].sell]}`
      : 'No profitable trade found.'}</div>
  `;
  saveToHistory(prices, result);
  updateStats(result, prices);
  refreshDashboard();
}

// ─── History ──────────────────────────────────────────────────────────────────
function saveToHistory(prices, result) {
  history.unshift({
    prices: prices.slice(0, 20),
    profit: result.profit,
    txs: result.transactions.length,
    algo: result.algo,
    time: new Date().toLocaleTimeString()
  });
  if (history.length > 50) history.pop();
  localStorage.setItem('stockiq_history', JSON.stringify(history));
}

function renderHistory() {
  const el = document.getElementById('history-list');
  document.getElementById('hist-count').textContent = history.length + ' analyses';
  if (!history.length) { el.innerHTML = '<div style="color:var(--muted);padding:20px 0;">No history yet.</div>'; return; }
  el.innerHTML = history.map(h => `
    <div class="hist-row">
      <span class="hist-mode">${h.algo.split('·')[1]?.trim() || 'Single'}</span>
      <span class="hist-prices">${h.prices.join(', ')}${h.prices.length === 20 ? '…' : ''}</span>
      <span class="hist-profit">+$${h.profit.toFixed(2)}</span>
      <span class="hist-time">${h.time}</span>
    </div>`).join('');
}

function clearHistory() {
  history = []; localStorage.removeItem('stockiq_history');
  renderHistory();
  refreshDashboard();
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats(result, prices) {
  stats.analyses++;
  stats.txs += result.transactions.length;
  stats.days += prices.length;
  if (result.profit > stats.profit) stats.profit = result.profit;
  localStorage.setItem('stockiq_stats', JSON.stringify(stats));
}

function refreshDashboard() {
  document.getElementById('kpi-profit').textContent = '$' + stats.profit.toFixed(2);
  document.getElementById('kpi-analyses').textContent = stats.analyses;
  document.getElementById('kpi-txs').textContent = stats.txs;
  document.getElementById('kpi-days').textContent = stats.days;

  // recent history on dashboard
  const el = document.getElementById('dash-history');
  if (!history.length) { el.innerHTML = '<div style="color:var(--muted);padding:16px 0;">No analyses yet.</div>'; return; }
  el.innerHTML = history.slice(0, 5).map(h => `
    <div class="hist-row">
      <span class="hist-mode">${h.algo.split('·')[1]?.trim() || 'Single'}</span>
      <span class="hist-prices">${h.prices.join(', ')}${h.prices.length === 20 ? '…' : ''}</span>
      <span class="hist-profit">+$${h.profit.toFixed(2)}</span>
      <span class="hist-time">${h.time}</span>
    </div>`).join('');

  // redraw last chart on dashboard
  if (lastPrices && lastResult) {
    document.getElementById('dash-empty').style.display = 'none';
    drawChart('dash-chart', lastPrices, lastResult.transactions);
  }
}

// ─── Chart ────────────────────────────────────────────────────────────────────
function drawChart(canvasId, prices, transactions) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const wrap = canvas.parentElement;
  const DPR = window.devicePixelRatio || 1;
  const W = wrap.clientWidth, H = 220;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.scale(DPR, DPR);
  ctx.clearRect(0, 0, W, H);

  const pad = { top: 24, bottom: 32, left: 48, right: 16 };
  const cW = W - pad.left - pad.right, cH = H - pad.top - pad.bottom;
  const n = prices.length;
  const minP = Math.min(...prices) * 0.93, maxP = Math.max(...prices) * 1.07;
  const xOf = i => pad.left + (n === 1 ? cW / 2 : (i / (n - 1)) * cW);
  const yOf = p => pad.top + cH - ((p - minP) / (maxP - minP || 1)) * cH;

  // Grid
  for (let g = 0; g <= 4; g++) {
    const y = pad.top + (g / 4) * cH;
    ctx.strokeStyle = '#252840'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
    const val = maxP - (g / 4) * (maxP - minP);
    ctx.fillStyle = '#6b7280'; ctx.font = '10px Segoe UI'; ctx.textAlign = 'right';
    ctx.fillText('$' + val.toFixed(0), pad.left - 6, y + 4);
  }

  // Shade regions
  transactions.forEach(tx => {
    ctx.fillStyle = '#00d4aa14';
    ctx.fillRect(xOf(tx.buy), pad.top, xOf(tx.sell) - xOf(tx.buy), cH);
  });

  // Area fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, H);
  grad.addColorStop(0, '#00d4aa33'); grad.addColorStop(1, '#00d4aa00');
  ctx.beginPath();
  prices.forEach((p, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(p)) : ctx.lineTo(xOf(i), yOf(p)));
  ctx.lineTo(xOf(n - 1), H - pad.bottom); ctx.lineTo(xOf(0), H - pad.bottom);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();

  // Line
  ctx.beginPath();
  prices.forEach((p, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(p)) : ctx.lineTo(xOf(i), yOf(p)));
  ctx.strokeStyle = '#00d4aa'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

  // Day labels
  ctx.fillStyle = '#6b7280'; ctx.font = '10px Segoe UI'; ctx.textAlign = 'center';
  const step = Math.max(1, Math.ceil(n / 10));
  for (let i = 0; i < n; i += step) ctx.fillText('D' + (i + 1), xOf(i), H - 10);

  // Markers
  transactions.forEach(tx => {
    [[tx.buy, '#4fc3f7'], [tx.sell, '#ff9f43']].forEach(([day, color]) => {
      ctx.beginPath(); ctx.arc(xOf(day), yOf(prices[day]), 6, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = '#0d0f18'; ctx.lineWidth = 2; ctx.stroke();
    });
  });

  // Legend
  ctx.font = '11px Segoe UI'; ctx.textAlign = 'left';
  [[pad.left + 8, '#4fc3f7', 'Buy'], [pad.left + 58, '#ff9f43', 'Sell']].forEach(([x, c, lbl]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, pad.top + 10, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#aaa'; ctx.fillText(lbl, x + 10, pad.top + 14);
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
const savedUser = localStorage.getItem('stockiq_user');
if (savedUser) {
  applyUser(JSON.parse(savedUser));
} else {
  refreshDashboard(); // still init stats in memory
}
window.addEventListener('resize', () => {
  if (lastPrices && lastResult) {
    drawChart('a-chart', lastPrices, lastResult.transactions);
    drawChart('dash-chart', lastPrices, lastResult.transactions);
  }
});
