// Copyright 2026 Zyvor AI Labs · https://zyvor.dev
// SPDX-License-Identifier: LicenseRef-Zyvor-Production-2.0

const $ = (id) => document.getElementById(id);
let lastResult = null, view = 'simulate', authRequired = false;

/* ---- sign-in: the token lives in this tab only and goes out as a bearer header ---- */
const TK = 'kairo-token';
const token = () => { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } };
async function api(path, opts = {}) {
  const headers = Object.assign({}, opts.headers || {});
  const t = token(); if (t) headers.Authorization = 'Bearer ' + t;
  const r = await fetch(path, Object.assign({}, opts, {headers}));
  if (r.status === 401) { showLogin('Your token was not accepted. Sign in again.'); throw new Error('Signed out'); }
  return r;
}
function showLogin(msg) {
  try { sessionStorage.removeItem(TK); } catch (e) {}
  $('app').classList.add('hidden'); $('login').classList.remove('hidden');
  $('lerr').textContent = msg || ''; $('tok').value = ''; $('tok').focus();
}
function enterApp() {
  $('login').classList.add('hidden'); $('app').classList.remove('hidden');
  $('signout').classList.toggle('hidden', !authRequired);
  route(); startApp();
  api('/api/v1/version').then(r => r.json()).then(v => { $('ver').textContent = 'Kairo ' + v.version; }).catch(() => {});
}
async function checkToken(t) {
  const r = await fetch('/api/v1/auth/check', {method: 'POST', headers: t ? {Authorization: 'Bearer ' + t} : {}});
  return r.status === 204;
}
async function boot() {
  try {
    const r = await fetch('/api/v1/auth/status');
    authRequired = r.ok && !!(await r.json()).auth_required;
  } catch (e) { authRequired = false; }
  if (!authRequired) return enterApp();
  if (token() && await checkToken(token())) return enterApp();
  showLogin('');
}
$('lf').addEventListener('submit', async e => {
  e.preventDefault();
  const t = $('tok').value.trim(); if (!t) { $('lerr').textContent = 'Enter the API token.'; return; }
  const b = $('lgo'); b.disabled = true; b.textContent = 'Checking…';
  try {
    if (await checkToken(t)) { try { sessionStorage.setItem(TK, t); } catch (x) {} enterApp(); }
    else $('lerr').textContent = 'That token was not accepted.';
  } catch (x) { $('lerr').textContent = 'Could not reach the server.'; }
  finally { b.disabled = false; b.textContent = 'Continue'; }
});
$('eye').addEventListener('click', () => { const t = $('tok'); t.type = t.type === 'password' ? 'text' : 'password'; });
$('signout').addEventListener('click', () => { histClear(); showLogin(''); });

/* ---- clipboard (the plain-http fallback matters: navigator.clipboard needs a secure context) ---- */
const toast = (m) => { const t = $('toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 1800); };
async function copyText(t, msg) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(t);
    else { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.parentNode.removeChild(a); }
    if (msg) toast(msg); return true;
  } catch (e) { toast('Could not copy'); return false; }
}
document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
  const ok = await copyText($(b.dataset.copy).textContent);
  b.textContent = ok ? 'Copied' : 'Select + copy'; setTimeout(() => b.textContent = 'Copy', 1600);
}));

/* ---- theme and routing ---- */
$('theme').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next; try { localStorage.setItem('kairo-theme', next); } catch (e) {}
});
function route() {
  const r = (location.hash.replace(/^#\/?/, '') || 'simulate').split('/')[0];
  view = ['simulate', 'explore', 'history', 'about'].includes(r) ? r : 'simulate';
  document.querySelectorAll('[data-view]').forEach(p => p.classList.toggle('hidden', p.dataset.view !== view));
  document.querySelectorAll('[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === view));
  if (view === 'history') renderHistory();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---- upload YAML into the active tab ---- */
const activeEditor = () => document.querySelector('[data-tab].on').dataset.tab === 'cluster' ? $('cluster-editor') : $('desired-editor');
async function takeFile(f) {
  if (!f) return;
  if (f.size > 4 << 20) { toast('That file is over the 4 MiB request limit'); return; }
  activeEditor().value = await f.text(); syncNodeHint();
  $('object-count').textContent = `Loaded ${f.name}`;
}
$('file-in').addEventListener('change', async e => { await takeFile(e.target.files[0]); e.target.value = ''; });
['dragenter', 'dragover'].forEach(ev => $('dz').addEventListener(ev, e => { e.preventDefault(); $('dz').classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => $('dz').addEventListener(ev, e => { e.preventDefault(); $('dz').classList.remove('over'); }));
$('dz').addEventListener('drop', e => takeFile(e.dataTransfer.files[0]));
$('demo').addEventListener('click', async () => { $('workspace').scrollIntoView({behavior: 'smooth'}); await loadDemo().catch(() => {}); runSimulation(); });

/* ---- gate verdict and exports ---- */
const rank = {SAFE: 0, REVIEW: 1, BLOCK: 2};
function drawGate() {
  const g = $('gv'); if (!g || !lastResult) return;
  const t = $('gate').value;
  if (t === 'never') { g.innerHTML = '<span class="gv off">Gate off</span>'; return; }
  const fail = (rank[lastResult.verdict] ?? 0) >= rank[t];
  g.innerHTML = fail ? `<span class="gv fail">Gate FAILED · ${esc(lastResult.verdict)} (fails on ${esc(t)})</span>` : `<span class="gv pass">Gate passed · below ${esc(t)}</span>`;
}
$('gate').addEventListener('change', drawGate);
function markdown(r) {
  const cell = x => String(x).split('|').join('\\|');
  const rows = r.risks.map(x => `| ${cell(x.severity)} | ${cell(x.code || '')} | ${cell(`${x.resource.kind}/${x.resource.namespace}/${x.resource.name}`)} | ${cell(x.title)} |`);
  return `## Kairo: ${r.verdict} (blast radius ${r.blastRadius}/100)\n\n${r.clusterName} · ${r.riskLevel} risk · ${r.objectsAnalyzed} objects · ${r.changedObjects} changed · ${r.createdObjects} created\n\n` +
    `Unschedulable pods: ${r.unschedulablePods} · pods restarted: ${r.podsRestarted} · services affected: ${r.servicesAffected} · destructive PVC risks: ${r.pvcDestructiveRisks}\n\n` +
    (rows.length ? `| Severity | Code | Resource | Finding |\n|---|---|---|---|\n${rows.join('\n')}\n` : 'No findings.\n');
}
$('x-md').addEventListener('click', () => lastResult && copyText(markdown(lastResult), 'Markdown copied'));
$('x-json').addEventListener('click', () => {
  if (!lastResult) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(lastResult, null, 2)], {type: 'application/json'}));
  a.download = 'kairo-simulation.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('x-print').addEventListener('click', () => window.print());

let demo = {clusterYaml:'', desiredYaml:''};

function humanBytes(n) {
  const sign = n < 0 ? '-' : '+';
  n = Math.abs(n);
  const units = ['B','KiB','MiB','GiB','TiB'];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${sign}${n.toFixed(i > 2 ? 1 : 0)} ${units[i]}`;
}
function signed(v, suffix='') { return `${v > 0 ? '+' : ''}${v}${suffix}`; }

async function loadDemo() {
  const response = await api('/api/v1/examples');
  if (!response.ok) throw new Error('Demo examples are unavailable. Run the binary from the repository root or provide your own YAML.');
  demo = await response.json();
  $('cluster-editor').value = demo.clusterYaml;
  $('desired-editor').value = demo.desiredYaml;
  $('object-count').textContent = 'Demo manifests loaded';
  syncNodeHint();
}

function setBusy(busy) {
  const button = $('run');
  button.disabled = busy;
  button.style.opacity = busy ? '.62' : '1';
  button.firstChild.textContent = busy ? 'Simulating… ' : 'Run simulation ';
}

const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el, to) {
  if (REDUCED || !window.requestAnimationFrame) { el.textContent = to; return; }
  const t0 = performance.now(), from = num(el.textContent);
  const step = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function sevStrip(risks) {
  const n = { high: 0, medium: 0, low: 0 };
  (risks || []).forEach(x => { n[x.severity === 'critical' || x.severity === 'high' ? 'high' : x.severity === 'medium' ? 'medium' : 'low']++; });
  const total = n.high + n.medium + n.low;
  if (!total) return '';
  const seg = (k, v) => v ? `<i class="sv-${k}" style="flex:${num(v)}"></i>` : '';
  return `<div class="sevstrip"><div class="sv-bar">${seg('high', n.high)}${seg('medium', n.medium)}${seg('low', n.low)}</div><div class="sv-key"><span class="sv-high">${num(n.high)} high</span><span class="sv-medium">${num(n.medium)} medium</span><span class="sv-low">${num(n.low)} low</span></div></div>`;
}
function podGrid(pods) {
  const cards = (pods || []).map(p => {
    const bad = p.blockedBy || (p.action === 'evict' && !p.reschedulable) || p.action === 'unmanaged';
    return `<i class="${bad ? 'pt bad' : 'pt good'}" title="${esc(p.namespace)}/${esc(p.name)} · ${esc(p.action)}"></i>`;
  }).join('');
  return cards ? `<div class="podgrid" aria-hidden="true">${cards}</div><div class="pg-key"><span class="good">can move</span><span class="bad">blocked or lost</span></div>` : '';
}
function nodeBars(nodes) {
  const bar = (v, c) => `<div class="nb-track"><i style="width:${Math.min(100, Math.round(num(c) > 0 ? num(v) / num(c) * 100 : 0))}%"></i></div>`;
  return `<div class="nodebars">${nodes.map(n => `<div class="nb ${n.removable ? 'remove' : 'keep'}"><div class="nb-name">${esc(n.name)}<small>${n.removable ? 'can be removed' : 'stays'}</small></div><div class="nb-rows"><span>CPU</span>${bar(n.cpuRequested, n.cpuCapacity)}<span>Mem</span>${bar(n.memoryRequestedBytes, n.memoryCapacityBytes)}</div></div>`).join('')}</div>`;
}
function levelBars(nodes) {
  const col = (s) => s >= 60 ? 'bad' : s >= 30 ? 'mid' : 'ok';
  return `<div class="levelbars">${nodes.map(n => `<div class="lb"><span>${esc(n.name)}</span><div class="lb-track"><i class="${col(num(n.score))}" style="width:${Math.min(100, num(n.score))}%"></i></div><b>${num(n.score)}</b></div>`).join('')}</div>`;
}
function showResult(r) {
  $('result-empty').classList.add('hidden');
  $('result-content').classList.remove('hidden');
  $('verdict').textContent = r.verdict;
  $('verdict').className = 'verdict ' + r.verdict;
  $('cluster-name').textContent = `${r.clusterName} · ${r.riskLevel} risk`;
  const ring = $('score-ring'); ring.style.setProperty('--score', num(r.blastRadius)); countUp($('score'), num(r.blastRadius));
  $('sevstrip').innerHTML = sevStrip(r.risks);
  lastResult = r; drawGate();
  $('unsched').textContent = r.unschedulablePods;
  $('restarted').textContent = r.podsRestarted;
  $('services').textContent = r.servicesAffected;
  $('pvc').textContent = r.pvcDestructiveRisks;
  $('cpu-delta').textContent = signed(r.cpuDeltaCores, ' cores');
  $('mem-delta').textContent = humanBytes(r.memoryDeltaBytes);
  $('gpu-delta').textContent = signed(r.gpuDelta);
  $('object-count').textContent = `${r.objectsAnalyzed} objects analyzed · ${r.changedObjects} changed · ${r.createdObjects} created`;
  $('risks').innerHTML = r.risks.length ? r.risks.map(x => `<div class="risk ${escapeHTML(x.severity)}"><div class="risk-head"><span class="risk-dot"></span>${escapeHTML(x.title)}</div><p>${escapeHTML(x.resource.kind)}/${escapeHTML(x.resource.namespace)}/${escapeHTML(x.resource.name)} — ${escapeHTML(x.detail)}</p></div>`).join('') : '<div class="risk low"><div class="risk-head"><span class="risk-dot"></span>No blocking findings</div><p>The current deterministic checks did not find a capacity or destructive-storage blocker.</p></div>';
  showCost(r.cost);
  $('recommendations').innerHTML = r.recommendations.map(x => `<li>${escapeHTML(x)}</li>`).join('');
}
function escapeHTML(s='') { return s.replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }

/* ---- run history: the last runs and their inputs, kept in this browser only ---- */
const HK = 'kairo-history', HMAX = 20;
let restoring = false;
function histLoad() { try { const a = JSON.parse(localStorage.getItem(HK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function histSave(a) {
  while (a.length) { try { localStorage.setItem(HK, JSON.stringify(a)); return; } catch (e) { a.pop(); } }
  try { localStorage.removeItem(HK); } catch (e) {}
}
function histClear() { try { localStorage.removeItem(HK); } catch (e) {} }
function histAdd(r) {
  const n = { high: 0, medium: 0, low: 0 };
  (r.risks || []).forEach(x => { n[x.severity === 'critical' || x.severity === 'high' ? 'high' : x.severity === 'medium' ? 'medium' : 'low']++; });
  const cluster = $('cluster-editor').value, desired = $('desired-editor').value;
  const a = histLoad();
  const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), name: r.clusterName, verdict: r.verdict, score: num(r.blastRadius), risks: n, unsched: num(r.unschedulablePods), cluster, desired };
  if (a.length && a[0].cluster === cluster && a[0].desired === desired) a[0] = entry; else a.unshift(entry);
  histSave(a.slice(0, HMAX));
}
function sparkline(a) {
  const run = a.slice().reverse();
  if (run.length < 2) return '';
  const W = 600, H = 70, step = W / (run.length - 1);
  const xy = run.map((p, i) => [num(i * step).toFixed(1), (H - 8 - (Math.min(100, num(p.score)) / 100) * (H - 16)).toFixed(1)]);
  const pts = xy.map(p => p.join(',')).join(' ');
  const dots = xy.map(p => `<circle cx="${num(p[0])}" cy="${num(p[1])}" r="4"/>`).join('');
  return `<div class="spark-wrap"><span class="label">Blast radius, oldest to newest</span><svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Blast radius across your last runs"><polyline points="${pts}"/>${dots}</svg></div>`;
}
function histList(a) {
  if (!a.length) return '<div class="result-empty"><h3>No runs yet.</h3><p>Run a simulation on the Simulate page and it shows up here.</p></div>';
  const rows = a.map((h, i) => {
    const prev = a[i + 1], d = prev ? num(h.score) - num(prev.score) : 0;
    const trend = d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
    const delta = prev ? `<small class="${trend}">${signed(d)} vs previous</small>` : '';
    return `<div class="hrow"><div class="hv ${esc(h.verdict)}">${esc(h.verdict)}</div><div class="hmain"><b>${esc(h.name)}</b><small>${esc(new Date(num(h.t)).toLocaleString())} · ${num(h.risks && h.risks.high)} high · ${num(h.risks && h.risks.medium)} medium · ${num(h.unsched)} unschedulable</small></div><div class="hscore">${num(h.score)}${delta}</div><div class="hact"><button class="button ghost sm" data-h-restore="${esc(h.id)}">Restore</button><button class="icon" data-h-del="${esc(h.id)}" aria-label="Delete this run" title="Delete this run">✕</button></div></div>`;
  }).join('');
  return `<div class="hlist">${rows}</div>`;
}
function renderHistory() {
  const a = histLoad();
  $('hist-spark').innerHTML = sparkline(a);
  $('hist-list').innerHTML = histList(a);
  $('hist-export').disabled = $('hist-clear').disabled = !a.length;
  $('hist-clear').textContent = 'Clear history';
}
$('hist-list').addEventListener('click', async (e) => {
  const del = e.target.closest('[data-h-del]'), res = e.target.closest('[data-h-restore]');
  if (del) { histSave(histLoad().filter(h => h.id !== del.dataset.hDel)); renderHistory(); return; }
  if (!res) return;
  const h = histLoad().find(x => x.id === res.dataset.hRestore);
  if (!h) return;
  $('cluster-editor').value = h.cluster; $('desired-editor').value = h.desired; syncNodeHint();
  location.hash = '#/simulate';
  restoring = true;
  try { await runSimulation(); } finally { restoring = false; }
  toast('Restored that run’s inputs');
});
let clearArmed = 0;
$('hist-clear').addEventListener('click', () => {
  if (Date.now() - clearArmed < 4000) { histClear(); clearArmed = 0; renderHistory(); return; }
  clearArmed = Date.now(); $('hist-clear').textContent = 'Click again to clear';
});
$('hist-export').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(histLoad(), null, 2)], {type: 'application/json'}));
  a.download = 'kairo-history.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

async function runSimulation() {
  setBusy(true);
  try {
    const response = await api('/api/v1/simulate', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({clusterYaml:$('cluster-editor').value, desiredYaml:$('desired-editor').value, prices:prices()})});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Simulation failed');
    showResult(data);
    if (!restoring) histAdd(data);
  } catch (e) {
    $('result-empty').classList.remove('hidden'); $('result-content').classList.add('hidden');
    $('result-empty').innerHTML = `<div class="empty-glyph">!</div><h3>Couldn’t simulate.</h3><p>${escapeHTML(e.message)}</p>`;
  } finally { setBusy(false); }
}

document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('[data-tab]').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); }); btn.classList.add('on'); btn.setAttribute('aria-selected', 'true');
  const cluster = btn.dataset.tab === 'cluster'; $('cluster-editor').classList.toggle('hidden', !cluster); $('desired-editor').classList.toggle('hidden', cluster);
}));
$('load-demo').addEventListener('click', async () => { await loadDemo(); $('result-empty').classList.remove('hidden'); $('result-content').classList.add('hidden'); });
$('run').addEventListener('click', runSimulation);
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !$('app').classList.contains('hidden')) { e.preventDefault(); if (view === 'explore') runExplore(); else runSimulation(); } });
function startApp() { loadDemo().then(runSimulation).catch(e => { if (e.message !== 'Signed out') $('object-count').textContent = e.message; }); }

// ---- Explore views: drain, consolidation, rollout surge, API removal, change list ----
// Everything interpolated into HTML goes through esc(); numbers are coerced with num().
const esc = (v) => escapeHTML(String(v == null ? '' : v));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const joinEsc = (a, sep = ', ') => (a || []).map(esc).join(sep);
const pct = (v) => `${Math.round(num(v) * 100)}%`;
function bytes(n) { return humanBytes(num(n)).replace(/^\+/, ''); }
const verdictColor = (v) => v === 'BLOCK' ? 'var(--red)' : v === 'REVIEW' ? 'var(--amber)' : 'var(--green)';

function prices() {
  const node = parseFloat($('price-node').value), gib = parseFloat($('price-gib').value);
  const p = {};
  if (node > 0) p.nodeHourPrice = node;
  if (gib > 0) p.gibHourPrice = gib;
  if (!p.nodeHourPrice && !p.gibHourPrice) return undefined;
  const cur = $('price-cur').value.trim();
  if (cur) p.currency = cur;
  return p;
}
function costHTML(c) {
  if (!c) return '';
  const sign = num(c.monthlyDelta) > 0 ? '+' : '';
  return `<div class="cost-box"><span class="label">Estimated monthly cost change</span><b>${sign}${num(c.monthlyDelta).toFixed(2)} ${esc(c.currency)}</b><p>Nodes ${num(c.nodeMonthlyDelta).toFixed(2)} · memory ${num(c.memoryMonthlyDelta).toFixed(2)} · ${esc(c.basis)}. ${esc(c.note)}</p></div>`;
}
function showCost(c) {
  $('cost-box').classList.toggle('hidden', !c);
  if (!c) return;
  const sign = num(c.monthlyDelta) > 0 ? '+' : '';
  $('cost-amount').textContent = `${sign}${num(c.monthlyDelta).toFixed(2)} ${c.currency}`;
  $('cost-note').textContent = `${c.basis}. ${c.note}`;
}
function riskHTML(r) {
  return `<div class="risk ${esc(r.severity)}"><div class="risk-head"><span class="risk-dot"></span>${esc(r.title)} <small>${esc(r.code)}</small></div><p>${esc(r.resource.kind)}/${esc(r.resource.namespace)}/${esc(r.resource.name)} — ${esc(r.detail)}</p></div>`;
}
function metrics(items) {
  return `<div class="x-metrics">${items.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
}

function nodeNames(yaml) {
  const out = [];
  for (const doc of String(yaml).split(/^---\s*$/m)) {
    if (!/^kind:\s*Node\s*$/m.test(doc)) continue;
    const m = doc.match(/^metadata:\s*\{[^}]*\bname:\s*([^\s,}]+)/m) || doc.match(/^\s+name:\s*([^\s#]+)/m);
    if (m) out.push(m[1].replace(/^["']|["']$/g, ''));
  }
  return out;
}
function syncNodeHint() {
  const names = nodeNames($('cluster-editor').value);
  $('node-hint').textContent = names.length ? `Nodes in the snapshot: ${names.join(', ')}` : '';
  if (!$('drain-nodes').value && names.length) $('drain-nodes').value = names[0];
}

function renderDrain(r) {
  const rows = r.pods.map(p => {
    let note = p.blockedBy ? `blocked by PDB ${p.blockedBy}` : p.action === 'evict' ? (p.reschedulable ? 'reschedulable' : 'no node fits') : '';
    const bad = p.blockedBy || (p.action === 'evict' && !p.reschedulable) || p.action === 'unmanaged';
    return `<tr class="${bad ? 'bad' : 'good'}"><td>${esc(p.namespace)}/${esc(p.name)}</td><td>${esc(p.node)}</td><td>${esc(p.action)}</td><td>${esc(note)}</td></tr>`;
  }).join('');
  return `<div class="x-verdict" style="color:${verdictColor(r.verdict)}">${esc(r.verdict)}</div><p class="x-summary">Drain ${esc(r.nodes.join(', '))}</p>` +
    podGrid(r.pods) + metrics([['Evicted', num(r.evicted)], ['Ignored', num(r.ignored)], ['Unmanaged', num(r.unmanaged)], ['Unschedulable', num(r.unschedulable)], ['PDB-blocked', num(r.pdbBlocked)]]) +
    (rows ? `<table class="x-table"><thead><tr><th>Pod</th><th>Node</th><th>Action</th><th>Outcome</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="x-note">No pods run on these nodes.</p>') +
    (r.risks.length ? `<div class="x-h">Findings</div><div>${r.risks.map(riskHTML).join('')}</div>` : '');
}

function renderConsolidate(r) {
  const rows = r.nodes.map(n => `<tr class="${n.removable ? 'remove' : 'keep'}"><td>${esc(n.name)}</td><td>${n.removable ? 'Remove' : 'Keep'}</td><td>${num(n.cpuRequested).toFixed(2)} / ${num(n.cpuCapacity).toFixed(2)}</td><td>${bytes(n.memoryRequestedBytes)} / ${bytes(n.memoryCapacityBytes)}</td><td>${esc(n.reason || '')}</td></tr>`).join('');
  const moves = r.moves.map(m => `<tr><td>${esc(m.namespace)}/${esc(m.name)}</td><td>${esc(m.from)}</td><td>${esc(m.to)}</td></tr>`).join('');
  return `<p class="x-summary">${esc(r.summary)}</p>` +
    metrics([['Nodes', `${num(r.nodesBefore)} → ${num(r.nodesAfter)}`], ['CPU reclaimed', `${num(r.cpuReclaimCores)} cores`], ['Memory reclaimed', bytes(r.memoryReclaimBytes)], ['CPU requested', `${pct(r.utilization.cpuBefore)} → ${pct(r.utilization.cpuAfter)}`], ['Memory requested', `${pct(r.utilization.memoryBefore)} → ${pct(r.utilization.memoryAfter)}`]]) +
    costHTML(r.cost) + nodeBars(r.nodes) +
    `<table class="x-table"><thead><tr><th>Node</th><th>Plan</th><th>CPU requested</th><th>Memory requested</th><th>Why it stays</th></tr></thead><tbody>${rows}</tbody></table>` +
    (moves ? `<div class="x-h">Pods to reschedule</div><table class="x-table"><thead><tr><th>Pod</th><th>From</th><th>To</th></tr></thead><tbody>${moves}</tbody></table>` : '') +
    `<div class="x-h">Not modelled</div><ul class="x-list">${r.notModelled.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

function renderDisruption(r) {
  const cards = r.nodes.map(n => {
    const factors = n.factors.filter(f => num(f.points) > 0).map(f => `<tr><td>${esc(f.code)}</td><td>+${num(f.points).toFixed(1)} / ${num(f.maxPoints)}</td><td>${esc(f.detail)}${f.pods && f.pods.length ? ` <small>(${joinEsc(f.pods)})</small>` : ''}</td></tr>`).join('');
    const blockers = n.blockers.map(b => `<div class="risk high"><div class="risk-head"><span class="risk-dot"></span>Blocker</div><p>${esc(b)}</p></div>`).join('');
    const unknowns = n.unknowns.length ? `<ul class="x-list">${n.unknowns.map(u => `<li>Unknown: ${esc(u)}</li>`).join('')}</ul>` : '';
    return `<div class="x-h">${esc(n.name)} · ${esc(n.level)} · ${num(n.score)}/100 · ${num(n.pods)} movable pod(s)${esc(n.removable ? ' · consolidation candidate' : '')}</div>${blockers}` +
      (factors ? `<table class="x-table"><thead><tr><th>Factor</th><th>Points</th><th>Inputs</th></tr></thead><tbody>${factors}</tbody></table>` : '<p class="x-note">No scored factor applies.</p>') + unknowns;
  }).join('');
  const model = r.weights.map(w => `<li>${esc(w.code)}: max ${num(w.maxPoints)}, saturates at ${num(w.saturatesAt)} ${esc(w.unit)}. ${esc(w.description)}</li>`).join('');
  return `<p class="x-summary">${esc(r.summary)}</p>${levelBars(r.nodes)}${r.warnings.map(w => `<p class="x-note">${esc(w)}</p>`).join('')}${cards}` +
    `<div class="x-h">Scoring model</div><ul class="x-list">${model}</ul><div class="x-h">Not modelled</div><ul class="x-list">${r.notModelled.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

function renderRightsize(r) {
  const unit = (kind, v) => kind === 'cpu' ? `${Math.round(num(v) * 1000)}m` : bytes(v);
  const fmtUnit = (kind, v) => (num(v) > 0 ? esc(unit(kind, v)) : 'none set');
  const rows = r.containers.map(c => ['cpu', 'memory'].filter(k => c[k]).map(k => { const x = c[k];
    return `<tr><td>${esc(c.namespace)}/${esc(c.workload)}/${esc(c.container)}</td><td>${esc(k)}</td><td>${fmtUnit(k, x.current)}</td><td>${fmtUnit(k, x.optimistic)} / ${fmtUnit(k, x.expected)} / ${fmtUnit(k, x.conservative)}</td><td>${esc(x.basis)}</td></tr>`; }).join('')).join('');
  const notes = r.containers.filter(c => c.notes.length).map(c => `<li>${esc(c.workload)}/${esc(c.container)} (${esc(c.status)}): ${joinEsc(c.notes, '; ')}</li>`).join('');
  const scRows = r.scenarios.map(s => `<tr><td>${esc(s.name)}</td><td>${num(s.cpuRequestedCores)} cores / ${bytes(s.memoryRequestedBytes)}</td><td>${num(s.nodesBefore)} → ${num(s.nodesAfter)}</td><td>${joinEsc(s.removable) || 'none'}</td><td>${s.cost ? `${num(s.cost.monthlyDelta).toFixed(2)} ${esc(s.cost.currency)}` : ''}</td></tr>`).join('');
  const missing = r.noUsageDataCount ? `<p class="x-note">No usage data for ${num(r.noUsageDataCount)} pod container(s); their requests stay unchanged: ${joinEsc(r.noUsageData)}</p>` : '';
  return `<p class="x-summary">${esc(r.summary)}</p>` +
    `<table class="x-table"><thead><tr><th>Scenario</th><th>Requested</th><th>Nodes</th><th>Removable</th><th>Monthly</th></tr></thead><tbody>${scRows}</tbody></table>` +
    (r.scenarios[0].cost ? `<p class="x-note">${esc(r.scenarios[0].cost.note)}</p>` : '') + missing +
    (rows ? `<div class="x-h">Recommendations (optimistic / expected / conservative)</div><table class="x-table"><thead><tr><th>Container</th><th>Resource</th><th>Now</th><th>Recommended</th><th>How it was computed</th></tr></thead><tbody>${rows}</tbody></table>` : '') +
    (notes ? `<div class="x-h">Notes</div><ul class="x-list">${notes}</ul>` : '') +
    `<div class="x-h">Not modelled</div><ul class="x-list">${r.notModelled.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

function renderResilience(r) {
  const div = r.diversity.map(d => `<tr><td>${esc(d.capacityType)}</td><td>${num(d.nodes)}</td><td>${num(d.instanceTypes)}</td><td>${num(d.zones)}</td><td>${pct(d.cpuShareOfCluster)}</td><td>${esc(d.largestPool)} (${pct(d.largestPoolShare)})</td></tr>`).join('');
  const rows = r.scenarios.map(x => `<tr class="${esc(x.unschedulable > 0 || x.unmanaged > 0 ? "bad" : "good")}"><td>${esc(x.name)}</td><td>${esc(x.verdict)}</td><td>${num(x.nodes.length)} node(s), ${pct(x.cpuShare)} CPU</td><td>${num(x.evicted)} / ${num(x.unschedulable)} / ${num(x.unmanaged)}</td></tr>`).join('');
  return `<p class="x-summary">${esc(r.summary)}</p>` +
    `<table class="x-table"><thead><tr><th>Capacity</th><th>Nodes</th><th>Instance types</th><th>Zones</th><th>Cluster CPU</th><th>Largest pool</th></tr></thead><tbody>${div}</tbody></table>` +
    `<div class="x-h">If this vanished</div><table class="x-table"><thead><tr><th>Scenario</th><th>Verdict</th><th>Size</th><th>Evicted / unschedulable / unmanaged</th></tr></thead><tbody>${rows}</tbody></table>` +
    (r.findings.length ? `<div class="x-h">Findings</div><div>${r.findings.map(riskHTML).join('')}</div>` : '') +
    (r.unknowns.length ? `<ul class="x-list">${r.unknowns.map(u => `<li>Unknown: ${esc(u)}</li>`).join('')}</ul>` : '') +
    `<div class="x-h">Thresholds</div><ul class="x-list">${r.thresholds.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="x-h">Not modelled</div><ul class="x-list">${r.notModelled.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

function renderRollout(r) {
  const risks = r.risks.filter(x => String(x.code).startsWith('ROLLOUT_'));
  const rolling = r.changes.filter(c => c.action === 'changed' && c.kind === 'Deployment').length;
  return `<p class="x-summary">${risks.length ? `${num(risks.length)} rollout finding(s)` : 'No rollout stall detected'}</p>` +
    metrics([['Rollout risks', num(r.rolloutRisks)], ['Stalled rollouts', num(r.rolloutStalls)], ['Changed Deployments', rolling], ['Pods restarted', num(r.podsRestarted)]]) +
    (risks.length ? `<div>${risks.map(riskHTML).join('')}</div>` : '<p class="x-note">Every changed Deployment’s surge pods (maxSurge) fit alongside the new replicas, or the change does not start a rollout.</p>') +
    '<p class="x-note">Peak capacity is checked with the snapshot’s free resources, requests, selectors and taints. Replica-only changes and Recreate strategies never surge.</p>';
}

function renderAPI(r) {
  const risks = r.risks.filter(x => String(x.code).startsWith('API_'));
  return `<p class="x-summary">Target Kubernetes ${esc(r.targetVersion)}</p>` +
    metrics([['Removed APIs', num(r.apiRemoved)], ['Deprecated APIs', num(r.apiDeprecated)]]) +
    (risks.length ? `<div>${risks.map(riskHTML).join('')}</div>` : `<p class="x-note">All proposed objects use API versions served on ${esc(r.targetVersion)}.</p>`);
}

function renderExplain(r) {
  if (!r.changes.length) return '<p class="x-note">The proposed manifests do not differ from the snapshot.</p>';
  return r.changes.map(c => {
    const rows = c.fields.map(f => `<tr><td>${esc(f.field)}</td><td class="x-old">${esc(f.old)}</td><td class="x-new">${esc(f.new)}</td></tr>`).join('');
    return `<div class="x-h">${esc(c.action)} · ${esc(c.kind)} ${esc(c.namespace)}/${esc(c.name)}</div>` +
      (rows ? `<table class="x-table"><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="x-note">No tracked fields differ (replicas, images, requests and limits).</p>');
  }).join('');
}

const exploreViews = {
  drain: {path: '/api/v1/drain', render: renderDrain, body: () => ({clusterYaml: $('cluster-editor').value, nodes: $('drain-nodes').value.split(',').map(s => s.trim()).filter(Boolean)}),
    check: () => $('drain-nodes').value.trim() ? '' : 'Enter at least one node name.'},
  consolidate: {path: '/api/v1/consolidate', render: renderConsolidate, body: () => ({clusterYaml: $('cluster-editor').value, prices: prices()})},
  disruption: {path: '/api/v1/disruption', render: renderDisruption, body: () => ({clusterYaml: $('cluster-editor').value})},
  resilience: {path: '/api/v1/resilience', render: renderResilience, body: () => ({clusterYaml: $('cluster-editor').value})},
  rightsize: {path: '/api/v1/rightsize', render: renderRightsize,
    body: () => ({clusterYaml: $('cluster-editor').value, usage: JSON.parse($('usage-input').value), options: {cpuMargin: parseFloat($('rs-cpu-margin').value), memoryMargin: parseFloat($('rs-mem-margin').value)}, prices: prices()}),
    check: () => { const t = $('usage-input').value.trim(); if (!t) return 'Paste usage samples as JSON first.'; try { JSON.parse(t); } catch (e) { return 'The usage samples are not valid JSON.'; } return ''; }},
  rollout: {path: '/api/v1/simulate', render: renderRollout, body: () => ({clusterYaml: $('cluster-editor').value, desiredYaml: $('desired-editor').value})},
  api: {path: '/api/v1/simulate', render: renderAPI, body: () => ({clusterYaml: $('cluster-editor').value, desiredYaml: $('desired-editor').value, targetVersion: $('api-target').value})},
  explain: {path: '/api/v1/simulate', render: renderExplain, body: () => ({clusterYaml: $('cluster-editor').value, desiredYaml: $('desired-editor').value})},
};
let exploreView = 'drain';

async function runExplore() {
  const view = exploreViews[exploreView];
  const out = $('explore-result'), status = $('explore-status'), button = $('explore-run');
  const problem = view.check ? view.check() : '';
  if (problem) { out.innerHTML = `<p class="x-note">${esc(problem)}</p>`; return; }
  button.disabled = true; status.textContent = 'Simulating…';
  try {
    const response = await api(view.path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(view.body())});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Simulation failed');
    out.innerHTML = view.render(data);
    status.textContent = '';
  } catch (e) {
    out.innerHTML = `<div class="risk high"><div class="risk-head"><span class="risk-dot"></span>Couldn’t simulate</div><p>${esc(e.message)}</p></div>`;
    status.textContent = '';
  } finally { button.disabled = false; }
}
function selectExplore(name) {
  exploreView = name;
  document.querySelectorAll('[data-explore]').forEach(b => { const on = b.dataset.explore === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== name));
  $('explore-result').innerHTML = '';
}
(function initExplore() {
  const sel = $('api-target');
  sel.innerHTML = '<option value="">Newest known (default)</option>' + Array.from({length: 15}, (_, i) => 33 - i).map(m => `<option value="1.${num(m)}">1.${num(m)}</option>`).join('');
  document.querySelectorAll('[data-explore]').forEach(b => b.addEventListener('click', () => selectExplore(b.dataset.explore)));
  $('explore-run').addEventListener('click', runExplore);
  $('cluster-editor').addEventListener('change', syncNodeHint);
})();

const navShell = document.getElementById('nav-shell');
function syncNav() { navShell.classList.toggle('scrolled', window.scrollY > 8); }
syncNav();
window.addEventListener('scroll', syncNav, {passive: true});
boot();

if ('IntersectionObserver' in window && !REDUCED) {
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('.card, .panel').forEach(el => { el.classList.add('reveal'); io.observe(el); });
}
