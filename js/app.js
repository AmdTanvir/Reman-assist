// REMAN Assist – clickable prototype (vanilla JS, no build step)
import { PRICES, tradeOf, buyOf, VEHICLES, CODING, FAULT_STEPS, DISTRIBUTORS, INSTALL_STEPS, LESSONS, QUIZ, FAILURE_CAUSES } from './data.js?v=8';

/* ---------- state ---------- */
const KEY = 'reman-assist-demo-v1';
const fresh = () => ({
  job: newJob(),
  jobsDone: [],
  academy: { watched: [], quiz: {}, certified: false, name: '' },
  pro: false,
});
function newJob() {
  return {
    step: 1, maxStep: 1, vIdx: null, vinInput: '', searchMsg: '',
    quote: { rate: 75, margin: 0 },
    fault: { codes: null, fuse: null, can: '', interlock: '', connector: null, suction: null },
    order: null,
    install: { checks: {}, photos: {}, coding: false, insulation: '', leak: null, func: null, temp: '' },
    logged: false,
    core: { decl: {}, stage: -1, cause: null },
  };
}
let S = load();
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...fresh(), ...JSON.parse(raw) }; } catch (e) { /* storage unavailable */ }
  return fresh();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => '€' + Math.round(n).toLocaleString('en-GB');
const veh = () => (S.job.vIdx === null ? null : VEHICLES[S.job.vIdx]);
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
function modal(title, html, onMount) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg" data-close="1"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="mh"><b>${esc(title)}</b><button data-close="1" aria-label="Close">×</button></div>
    <div class="mb">${html}</div></div></div>`;
  root.querySelector('.modal-bg').addEventListener('click', (e) => { if (e.target.dataset.close) root.innerHTML = ''; });
  if (onMount) onMount(root);
}
const closeModal = () => { $('#modal-root').innerHTML = ''; };

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'job';
  const [name, qs] = h.split('?');
  const params = new URLSearchParams(qs || '');
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.r === name));
  const views = { job: viewJob, owner: viewOwner, distributor: viewDistributor, academy: viewAcademy };
  (views[name] || viewJob)(params);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
$('#reset').addEventListener('click', (e) => { e.preventDefault(); S = fresh(); save(); toast('Demo reset'); route(); });

/* ============================================================
   GARAGE JOB
   ============================================================ */
const STEPS = ['Find your part', 'Fault check', 'Order', 'Fit and log', 'Core return'];
function stepper(cur) {
  const max = Math.max(S.job.maxStep || 1, cur);
  return `<div class="stepper">${STEPS.map((s, i) => {
    const n = i + 1, cls = n < cur ? 'done' : n === cur ? 'cur' : '';
    const can = n !== cur && n <= max;
    return `<div class="${cls} ${can ? 'go' : ''}" ${can ? `data-go="${n}" role="button" tabindex="0" title="Go to step ${n}"` : ''}><b>STEP ${n}</b>${s}</div>`;
  }).join('')}</div>`;
}
function viewJob(params) {
  const vinParam = params.get('vin');
  if (vinParam) {
    const i = VEHICLES.findIndex((v) => v.vin === vinParam);
    if (i >= 0 && i !== S.job.vIdx) {
      if (jobHasProgress(S.job)) { S.job = newJob(); toast(`New job started for ${VEHICLES[i].make} ${VEHICLES[i].model}`); }
      S.job.vIdx = i; S.job.vinInput = vinParam; S.job.searchMsg = ''; save();
    }
  }
  if (vinParam) history.replaceState(null, '', '#/job');
  const step = S.job.step;
  const head = `<div class="page-h"><div><h1>Garage job</h1><p>One electric A/C compressor job, from the VIN to the deposit credit.</p></div>
    <button class="btn sec small" id="newjob">Start a new job</button></div>${stepper(step)}`;
  const body = [null, jobFind, jobFault, jobOrder, jobFit, jobCore][step]();
  $('#view').innerHTML = head + body;
  $('#newjob').onclick = () => { S.job = newJob(); save(); location.hash = '#/job'; route(); };
  document.querySelectorAll('[data-go]').forEach((el) => {
    const go = () => { S.job.step = Number(el.dataset.go); save(); route(); };
    el.onclick = go; el.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  });
  bindJob(step);
}

/* step 1: VIN look-up */
const norm = (t) => String(t || '').toUpperCase().replace(/[\s.\-_/]/g, '');
function findVehicle(q) {
  const n = norm(q);
  if (!n) return { idx: null, msg: 'Enter a VIN (17 characters), a number plate or an OE reference.' };
  let i = VEHICLES.findIndex((v) => norm(v.vin) === n || norm(v.plate) === n || (v.ref && norm(v.ref) === n) || (!/X{3}/.test(v.oe) && norm(v.oe) === n));
  if (i < 0 && n.length >= 6 && n.length < 17) {
    const hits = VEHICLES.map((v, k) => (norm(v.vin).endsWith(n) ? k : -1)).filter((k) => k >= 0);
    if (hits.length === 1) i = hits[0];
  }
  if (i >= 0) return { idx: i, msg: '' };
  if (n.length === 17) return { idx: null, msg: `VIN ${n} is not in this prototype's sample data. Pick one of the sample vehicles below.` };
  return { idx: null, msg: `No match for "${q.trim()}". Try a full VIN, a plate such as AB-123-CD, an OE number or one of the sample vehicles below.` };
}
function jobHasProgress(j) {
  return j.step > 1 || j.order || Object.values(j.fault).some((x) => x !== null && x !== '');
}
function selectVehicle(idx, input) {
  if (idx !== null && S.job.vIdx !== null && idx !== S.job.vIdx && jobHasProgress(S.job)) {
    const q = S.job.quote;
    S.job = newJob(); S.job.quote = q;
    toast(`New job started for ${VEHICLES[idx].make} ${VEHICLES[idx].model}`);
  }
  S.job.vIdx = idx;
  S.job.vinInput = input;
  save();
}
function quoteNumbers(v) {
  const q = S.job.quote, labour = v.hours * q.rate;
  const reman = (tradeOf(v) * (1 + q.margin / 100) + labour) * (1 + PRICES.vat);
  const neu = (v.newTrade * (1 + q.margin / 100) + labour) * (1 + PRICES.vat);
  return { labour, reman, neu, save: neu - reman };
}
function jobFind() {
  const v = veh();
  let res = '';
  if (S.job.searchMsg) {
    res = `<div class="verdict v-warn">${esc(S.job.searchMsg)}</div>`;
  } else if (v && !v.supported) {
    const c = CODING[v.coding];
    res = `<div class="card mt16"><h3>${esc(v.make)} ${esc(v.model)} (${v.year})</h3>
      <span class="badge b-bad">${c.label}</span><p>${c.text}</p>
      <p class="muted small">Out of scope at launch: models whose software is locked to the OEM network. REMAN Assist refers the job to a partner specialist so the garage keeps the customer relationship.</p>
      <div class="row-btns"><button class="btn sec" data-act="helpline">Call the helpline</button></div></div>`;
  } else if (v) {
    const c = CODING[v.coding], q = S.job.quote, n = quoteNumbers(v);
    res = `<div class="grid2 mt16"><div class="card">
      <p class="muted small mt0 mb0">${esc(v.make)} ${esc(v.model)} (${v.year}) · plate ${esc(v.plate)} · factory compressor OE ${esc(v.oe)}</p>
      <h3 class="mt8">Our reference ${v.ref}</h3>
      <span class="badge b-or">POE oil pre-charged</span><span class="badge b-nv">Refrigerant: ${v.refrigerant}</span><span class="badge b-nv">${v.protocol} control</span>
      <span class="badge ${c.cls === 'ok' ? 'b-ok' : 'b-warn'}">${c.label}</span>
      <div class="mt16">
        <div class="kv"><span>Trade price</span><b>${eur(tradeOf(v))} + ${eur(PRICES.deposit)} deposit</b></div>
        <div class="kv"><span>New part, typical trade price</span><b>${eur(v.newTrade)}</b></div>
        <div class="kv"><span>At your distributor</span><b>${v.stock > 0 ? `${v.stock} in stock · 24–48 h` : 'On order · 3–5 days'}</b></div>
        <div class="kv"><span>Test report</span><b><a href="#" data-act="report">View sample report ›</a></b></div>
      </div>
      <p class="small muted">${c.text} Verified per vehicle: voltage, connector, protocol, displacement, refrigerant, oil type and quantity, build date and software need.</p>
      <div class="row-btns"><button class="btn" data-act="tofault">Run the fault check first</button></div>
    </div>
    <div class="card orl"><h3>Quote for the driver</h3>
      <label class="label small" for="rate">Your labour rate (€/h, ex VAT)</label><input class="input" type="number" inputmode="decimal" id="rate" min="0" max="300" value="${q.rate}">
      <label class="label small mt8" for="margin">Your margin on the part (%)</label><input class="input" type="number" inputmode="decimal" id="margin" min="0" max="100" value="${q.margin}">
      <div class="mt16">
        <div class="kv"><span>Labour ${v.hours.toFixed(1)} h</span><b id="q-labour">${eur(n.labour)}</b></div>
        <div class="kv"><span>Driver price with REMAN Assist</span><b><span id="q-reman">${eur(n.reman)}</span> incl. VAT</b></div>
        <div class="kv"><span>Driver price with a new part</span><b><span id="q-new">${eur(n.neu)}</span> incl. VAT</b></div>
        <div class="kv"><span><b>Driver saves</b></span><b class="ok-t" id="q-save">${eur(n.save)}</b></div>
      </div>
      <div class="row-btns"><button class="btn sec small" data-act="printquote">Print the quote</button></div>
    </div></div>`;
  }
  return `<div class="card"><label class="label" for="vin">VIN, number plate or OE reference</label>
    <form id="findform" style="display:flex;gap:10px" autocomplete="off"><input class="input" id="vin" placeholder="e.g. JTDKN36U101234567, AB-123-CD or 88370-47033" value="${esc(S.job.vinInput)}"><button class="btn" type="submit">Find</button></form>
    <p class="small muted mb0 mt8">Sample vehicles for the prototype:</p>
    <div class="chips">${VEHICLES.map((x, i) => `<button class="chip ${S.job.vIdx === i ? 'chip-on' : ''}" data-v="${i}"><b>${esc(x.make)} ${esc(x.model)}</b><span class="chip-sub">${x.plate} · ${x.vin}</span></button>`).join('')}</div>
    <p class="small muted mb0">In the real product, distributors can embed this look-up in their ordering system.</p></div>${res}`;
}

/* step 2: fault check */
function faultVerdict() {
  const f = S.job.fault;
  for (const s of FAULT_STEPS) {
    if (s.type === 'bool' && f[s.id] === null) return { kind: 'pending' };
    if (s.type === 'num' && f[s.id] === '') return { kind: 'pending' };
    if (s.type === 'bool' && f[s.id] === false) return { kind: 'check', step: s };
    if (s.type === 'num') { const x = Number(f[s.id]); if (Number.isNaN(x) || x < s.min || x > s.max) return { kind: 'check', step: s }; }
    if (s.type === 'suction' && f.suction === null) return { kind: 'pending' };
  }
  return f.suction === 'burnt' ? { kind: 'replace' } : { kind: 'refer' };
}
function jobFault() {
  const v = veh(), f = S.job.fault;
  const rows = FAULT_STEPS.map((s, i) => {
    let ctl = '';
    if (s.type === 'bool') ctl = `<div class="seg" data-f="${s.id}"><button data-val="1" class="${f[s.id] === true ? 'on-ok' : ''}">✓ OK</button><button data-val="0" class="${f[s.id] === false ? 'on-bad' : ''}">✗ Not OK</button></div>`;
    if (s.type === 'num') ctl = `<span class="small muted">${s.target}</span><input class="num" data-n="${s.id}" type="number" inputmode="decimal" step="0.1" value="${esc(f[s.id])}" aria-label="${s.label}"><span>${s.unit}</span>`;
    if (s.type === 'suction') ctl = `<div class="seg" data-f="suction"><button data-val="clean" class="${f.suction === 'clean' ? 'on-ok' : ''}">Clean</button><button data-val="burnt" class="${f.suction === 'burnt' ? 'on-bad' : ''}">Burnt oil</button></div>`;
    return `<div class="fc-row"><span class="n">${i + 1}</span><span>${s.label}</span><div class="ctl">${ctl}</div></div>`;
  }).join('');
  const vd = faultVerdict();
  const verdict = verdictHtml(vd, v);
  return `<div class="grid2"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 class="mb0">Fault check · carmaker order</h3><button class="btn sec small" id="sample">Fill sample values</button></div>${rows}<div id="verdict">${verdict}</div>
    <div class="row-btns"><button class="btn" id="orderbtn" data-act="toorder" ${vd.kind === 'replace' ? '' : 'disabled'}>Order ${v.ref}</button>
    <button class="btn sec" data-act="helpline">Call the helpline</button><button class="btn sec" data-act="back">Back</button></div>
    <p class="small muted" id="lockhint">${vd.kind === 'replace' ? '' : 'The order unlocks when the verdict is "compressor fault".'}</p></div>
    <div><div class="card soft"><h3>Why check first?</h3><p class="mt0">An electric compressor costs €760–820 new. Leaks, sensors, wiring and inverter faults often look like a dead compressor, and a wrong part cannot be explained to the driver.</p>
    <p class="small muted mb0">Sequence based on a carmaker service bulletin for hybrid and electric models (NHTSA TSB 19-HA-001H).</p></div>
    <div class="card mt16"><h4>Try it</h4><p class="small mb0">Click <b>Fill sample values</b>, or mark checks 1, 2 and 5 <b>OK</b> (green), enter 119 Ω and 0.3 Ω, and choose <b>Burnt oil</b>. Change CAN to 60 Ω to see a "check this first" verdict.</p></div></div></div>`;
}

function verdictHtml(vd, v) {
  if (vd.kind === 'pending') return `<div class="verdict v-info">Complete the six checks in order. Limits are loaded for ${esc(v.make)} ${esc(v.model)}.</div>`;
  if (vd.kind === 'check') return `<div class="verdict v-warn">Check this first: ${vd.step.label}. ${vd.step.hint}<br><span class="small">Do not order a compressor yet. In our interviews, 18 of 40 suspected compressors turned out to be something else.</span></div>`;
  if (vd.kind === 'refer') return `<div class="verdict v-info">All checks pass and the suction port is clean: the compressor is probably not the fault. Check the inverter supply and wiring, or call the helpline before ordering.</div>`;
  return `<div class="verdict v-ok">Verdict: compressor fault. Replace the compressor, filter-drier and expansion valve, and flush the system. The kit includes all three.</div>`;
}
function refreshVerdict() {
  const vd = faultVerdict(), ok = vd.kind === 'replace';
  $('#verdict').innerHTML = verdictHtml(vd, veh());
  $('#orderbtn').disabled = !ok;
  $('#lockhint').textContent = ok ? '' : 'The order unlocks when the verdict is "compressor fault".';
}

/* step 3: order */
function jobOrder() {
  const v = veh();
  if (S.job.order) {
    const d = DISTRIBUTORS.find((x) => x.id === S.job.order.dist);
    return `<div class="grid2"><div class="card"><h3>Order confirmed · ${S.job.order.no}</h3>
      <div class="kv"><span>Part</span><b>${v.ref} · remanufactured e-compressor + fitting kit</b></div>
      <div class="kv"><span>From</span><b>${esc(d.name)}</b></div>
      <div class="kv"><span>Delivery</span><b>${d.eta}</b></div>
      <div class="kv"><span>Invoice (ex VAT)</span><b>${eur(tradeOf(v))} + ${eur(PRICES.deposit)} refundable deposit</b></div>
      <div class="kv"><span>Serial number</span><b>${v.serial}</b></div>
      <div class="row-btns"><button class="btn" data-act="tofit">The part has arrived: start fitting</button><button class="btn sec" data-act="report">View the unit's test report</button></div></div>
      <div class="card soft"><h3>In the box</h3><ul class="mt0"><li>Unit with POE oil pre-charged, orange caps on HV and refrigerant ports</li><li>Filter-drier, expansion valve, O-ring and seal set</li><li>Sealed POE top-up bottle</li><li>"POE only · no PAG · no dye" stickers ×2</li><li>Orange HV safety card and box insert</li><li>Printed test report, driver explainer, core-return pack</li></ul></div></div>`;
  }
  return `<div class="grid2"><div class="card"><h3>Order through your distributor</h3>
    <p class="mt0">The fault check result is saved with the order, so a warranty claim never starts with "was it really the compressor?".</p>
    ${DISTRIBUTORS.map((d, i) => `<label class="check"><input type="radio" name="dist" value="${d.id}" ${i === 0 ? 'checked' : ''}><span><b>${esc(d.name)}</b><br><span class="small muted">${d.km} km · next delivery: ${d.eta} · ${v.stock > 0 ? 'in stock' : 'on order, 3–5 days'}</span></span></label>`).join('')}
    <div class="kv mt8"><span>${v.ref}</span><b>${eur(tradeOf(v))} + ${eur(PRICES.deposit)} deposit</b></div>
    <div class="row-btns"><button class="btn" data-act="place">Place order</button><button class="btn sec" data-act="back">Back</button></div></div>
    <div class="card orl"><h3>Standard support is included</h3><p class="mt0 mb0">Readiness check, fault check, VIN look-up, kit, test report, videos, free helpline, 2-year warranty (3 years when logged) and prepaid core return. Expert video sessions are €${PRICES.session}, no fix no fee.</p></div></div>`;
}

/* step 4: fit and log */
function installState() {
  const v = veh(), I = S.job.install;
  const checksOk = INSTALL_STEPS.every((s) => I.checks[s.id] && (!s.photo || I.photos[s.id]));
  const codingOk = v.coding === 'plug' || I.coding;
  const ins = Number(I.insulation), tmp = Number(I.temp);
  const insOk = I.insulation !== '' && ins >= 10;
  const tmpOk = I.temp !== '' && tmp > 0 && tmp <= 10;
  return { checksOk, codingOk, insOk, tmpOk, all: checksOk && codingOk && insOk && I.leak === true && I.func === true && tmpOk };
}
function jobFit() {
  const v = veh(), I = S.job.install, c = CODING[v.coding], st = installState();
  if (S.job.logged) {
    return `<div class="grid2"><div class="card"><div class="verdict v-ok mt0">Job logged · warranty extended to 3 years</div>
      <div class="kv mt8"><span>Unit</span><b>${v.ref} · serial ${v.serial}</b></div>
      <div class="kv"><span>Vehicle</span><b>${esc(v.make)} ${esc(v.model)} (${v.year})</b></div>
      <div class="kv"><span>Insulation after fit</span><b>${esc(I.insulation)} MΩ</b></div>
      <div class="kv"><span>Vent outlet temperature</span><b>${esc(I.temp)} °C</b></div>
      <div class="kv"><span>Warranty</span><b>3 years, unlimited km</b></div>
      <div class="row-btns"><button class="btn" data-act="tocore">Return the old unit</button></div></div>
      <div class="card soft"><h3>Why logging matters</h3><p class="mt0 mb0">The photos and test values document a correct installation. If the unit fails later, the claim is handled directly with us and the failure-cause report shows what happened.</p></div></div>`;
  }
  const checks = INSTALL_STEPS.map((s) => `<div class="check"><input type="checkbox" data-c="${s.id}" ${I.checks[s.id] ? 'checked' : ''} id="c-${s.id}"><label for="c-${s.id}">${s.label}</label>
    ${s.photo ? `<button class="ph-btn ${I.photos[s.id] ? 'on' : ''}" data-p="${s.id}">${I.photos[s.id] ? '✓ photo' : '+ photo'}</button>` : ''}</div>`).join('');
  const coding = v.coding === 'plug' ? `<div class="check"><input type="checkbox" checked disabled><span>Coding / initialisation: <b class="ok-t">not needed</b> (plug and play)</span></div>`
    : `<div class="check"><input type="checkbox" data-coding="1" ${I.coding ? 'checked' : ''} id="c-coding"><label for="c-coding">${c.label} done with an OEM-compatible tool or a partner session</label></div>`;
  const insMsg = I.insulation === '' ? '' : st.insOk ? '<span class="ok-t small">OK</span>' : '<span class="bad-t small">Too low: do not run. Check for PAG contamination and call the helpline.</span>';
  return `<div class="grid2"><div class="card"><h3>Installation checklist · ${v.ref}</h3>${checks}${coding}
    <div class="fc-row"><span class="n">✓</span><span>Insulation resistance after fit (limit ≥ 10 MΩ)</span><div class="ctl"><input class="num" id="ins" type="number" inputmode="decimal" value="${esc(I.insulation)}"><span>MΩ</span></div></div><div id="insmsg">${insMsg}</div>
    <div class="fc-row"><span class="n">✓</span><span>Leak test</span><div class="seg" data-t="leak"><button data-val="1" class="${I.leak === true ? 'on-ok' : ''}">✓ Pass</button><button data-val="0" class="${I.leak === false ? 'on-bad' : ''}">✗ Fail</button></div></div>
    <div class="fc-row"><span class="n">✓</span><span>Function test (compressor runs, no warnings)</span><div class="seg" data-t="func"><button data-val="1" class="${I.func === true ? 'on-ok' : ''}">✓ Pass</button><button data-val="0" class="${I.func === false ? 'on-bad' : ''}">✗ Fail</button></div></div>
    <div class="fc-row"><span class="n">✓</span><span>Vent outlet temperature (≤ 10 °C)</span><div class="ctl"><input class="num" id="tmp" type="number" inputmode="decimal" step="0.1" value="${esc(I.temp)}"><span>°C</span></div></div>
    <div class="row-btns"><button class="btn" id="logbtn" data-act="log" ${st.all ? '' : 'disabled'}>Log the job · extend warranty to 3 years</button></div>
    <p class="small muted" id="loghint">${st.all ? '' : 'Tick every step, add the two photos and enter passing test values to log the job.'}</p></div>
    <div><div class="card orl"><h3>Stuck?</h3><p class="mt0">The helpline is free for garages and distributors' counter staff. For commissioning, book a video session with an HV- and refrigerant-qualified expert.</p>
    <div class="row-btns"><button class="btn" data-act="helpline">Call the helpline (free)</button><button class="btn sec" data-act="session">Book expert session · €${PRICES.session}</button></div></div>
    <div class="card mt16"><h4>Box insert</h4><ol class="small mb0"><li>Fault check first</li><li>HV-qualified person only; confirm 0 V</li><li>POE-only machine; never PAG or PAG dye</li><li>Coding if flagged</li><li>Scan the QR code for this VIN's video</li><li>Return the old unit in this box</li></ol></div></div></div>`;
}

/* step 5: core return */
const STAGES = ['Pick-up booked', 'In transit', 'Received and graded', 'Deposit credited'];
function jobCore() {
  const v = veh(), C = S.job.core;
  const decl = [
    ['hv', 'HV system de-energised, 0 V confirmed per vehicle procedure'],
    ['ref', 'Refrigerant recovered by attested staff (F-gas)'],
    ['caps', 'HV and port caps fitted to the old unit'],
    ['codes', 'VIN and fault codes entered (feeds the failure-cause report)'],
  ];
  const allDecl = decl.every(([k]) => C.decl[k]);
  if (C.stage < 0) {
    return `<div class="grid2"><div class="card"><h3>Core-return declaration</h3><p class="mt0 small muted">A drained compressor holds no dangerous gas, so it travels by ordinary parcel carrier in its original box.</p>
      ${decl.map(([k, t]) => `<div class="check"><input type="checkbox" data-d="${k}" id="d-${k}" ${C.decl[k] ? 'checked' : ''}><label for="d-${k}">${t}</label></div>`).join('')}
      <div class="kv mt8"><span>Pick-up</span><b>With the distributor's next delivery</b></div>
      <div class="row-btns"><button class="btn" data-act="pickup" ${allDecl ? '' : 'disabled'}>Sign and book the free pick-up</button></div></div>
      <div class="card soft"><h3>Deposit ${eur(PRICES.deposit)}</h3><p class="mt0 mb0">Credited within 10 working days of receipt. Burnt-out cores are graded under a published acceptance rule.</p></div></div>`;
  }
  const trk = STAGES.map((s, i) => `<div class="${i < C.stage ? 'd' : i === C.stage ? 'a' : ''}">${s}</div>`).join('');
  const done = C.stage >= 3;
  return `<div class="grid2"><div class="card"><h3>Core return · old unit from ${esc(v.make)} ${esc(v.model)}</h3>
    <div class="trk">${trk}</div>
    <p class="small muted">${done ? 'Deposit credited.' : 'In the real product these steps update automatically. In the demo, move them on yourself.'}</p>
    ${done ? '' : '<div class="row-btns"><button class="btn sec" data-act="advance">Next status ›</button></div>'}
    ${C.stage >= 2 ? `<div class="card soft mt16"><h4>Failure-cause report</h4><p class="mt0 mb0">Root cause: <b>${C.cause}</b>. A one-page note for the driver is ready (PDF). This case is added to the fault-check data.</p></div>` : ''}
    ${done ? `<div class="verdict v-ok">Job complete. ${eur(PRICES.deposit)} deposit credited. The job now appears on the owner dashboard.</div><div class="row-btns"><a class="btn" href="#/owner">Open the owner dashboard</a><button class="btn sec" data-act="again">Start another job</button></div>` : ''}
    </div><div class="card soft"><h3>Why it matters</h3><p class="mt0 mb0">Distributors told us late credits and damaged cores are a reason to drop a supplier. The same box, a prepaid pick-up and a fast credit keep the cores coming back.</p></div></div>`;
}

/* bindings */
function bindJob(step) {
  const view = $('#view');
  view.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); act(b.dataset.act); }));
  if (step === 1) {
    $('#findform').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = $('#vin').value;
      const r = findVehicle(val);
      if (r.idx === null) { S.job.vIdx = null; S.job.vinInput = val; S.job.searchMsg = r.msg; save(); route(); return; }
      S.job.searchMsg = '';
      selectVehicle(r.idx, val.trim()); route();
    });
    view.querySelectorAll('[data-v]').forEach((c) => c.onclick = () => { S.job.searchMsg = ''; selectVehicle(Number(c.dataset.v), VEHICLES[Number(c.dataset.v)].vin); route(); });
    ['rate', 'margin'].forEach((id) => {
      const el = $('#' + id); if (!el) return;
      el.addEventListener('input', () => {
        const x = Number(String(el.value).replace(',', '.'));
        S.job.quote[id] = Number.isFinite(x) && x >= 0 ? x : 0; save();
        const n = quoteNumbers(veh());
        $('#q-labour').textContent = eur(n.labour); $('#q-reman').textContent = eur(n.reman);
        $('#q-new').textContent = eur(n.neu); $('#q-save').textContent = eur(n.save);
      });
    });
  }
  if (step === 2) {
    view.querySelectorAll('.seg[data-f]').forEach((g) => g.querySelectorAll('button').forEach((b) => b.onclick = () => {
      const k = g.dataset.f; S.job.fault[k] = k === 'suction' ? b.dataset.val : b.dataset.val === '1'; save(); route();
    }));
    view.querySelectorAll('[data-n]').forEach((inp) => inp.addEventListener('input', () => { S.job.fault[inp.dataset.n] = inp.value.replace(',', '.'); save(); refreshVerdict(); }));
    $('#sample').onclick = () => { Object.assign(S.job.fault, { codes: true, fuse: true, can: '119', interlock: '0.3', connector: true, suction: 'burnt' }); save(); route(); toast('Sample values filled'); };
  }
  if (step === 4) {
    const I = S.job.install;
    view.querySelectorAll('[data-c]').forEach((c) => c.onchange = () => { I.checks[c.dataset.c] = c.checked; save(); route(); });
    view.querySelectorAll('[data-p]').forEach((p) => p.onclick = () => { I.photos[p.dataset.p] = !I.photos[p.dataset.p]; save(); route(); });
    const cd = view.querySelector('[data-coding]'); if (cd) cd.onchange = () => { I.coding = cd.checked; save(); route(); };
    view.querySelectorAll('.seg[data-t]').forEach((g) => g.querySelectorAll('button').forEach((b) => b.onclick = () => { I[g.dataset.t] = b.dataset.val === '1'; save(); route(); }));
    const refresh = () => {
      const st = installState();
      $('#logbtn').disabled = !st.all;
      $('#loghint').textContent = st.all ? '' : 'Tick every step, add the two photos and enter passing test values to log the job.';
      $('#insmsg').innerHTML = I.insulation === '' ? '' : st.insOk ? '<span class="ok-t small">OK</span>' : '<span class="bad-t small">Too low: do not run. Check for PAG contamination and call the helpline.</span>';
    };
    const ins = $('#ins'); if (ins) ins.addEventListener('input', () => { I.insulation = ins.value.replace(',', '.'); save(); refresh(); });
    const tmp = $('#tmp'); if (tmp) tmp.addEventListener('input', () => { I.temp = tmp.value.replace(',', '.'); save(); refresh(); });
  }
  if (step === 5) {
    view.querySelectorAll('[data-d]').forEach((c) => c.onchange = () => { S.job.core.decl[c.dataset.d] = c.checked; save(); route(); });
  }
}
function act(a) {
  const v = veh();
  switch (a) {
    case 'tofault': S.job.step = 2; break;
    case 'back': S.job.step = Math.max(1, S.job.step - 1); break;
    case 'toorder': S.job.step = 3; break;
    case 'place': {
      const d = document.querySelector('input[name=dist]:checked');
      S.job.order = { dist: d ? d.value : DISTRIBUTORS[0].id, no: 'RA-' + String(Date.now()).slice(-6) };
      toast('Order sent to your distributor'); break;
    }
    case 'tofit': S.job.step = 4; break;
    case 'log': S.job.logged = true; toast('Job logged · 3-year warranty registered'); break;
    case 'tocore': S.job.step = 5; break;
    case 'pickup': S.job.core.stage = 0; S.job.core.cause = FAILURE_CAUSES[(S.job.vIdx || 0) % FAILURE_CAUSES.length]; toast('Pick-up booked with the next delivery'); break;
    case 'advance':
      S.job.core.stage = Math.min(3, S.job.core.stage + 1);
      if (S.job.core.stage === 3) {
        S.jobsDone.unshift({ date: 'Today', vehicle: `${v.make} ${v.model}`, ref: v.ref, result: 'First-time fix', deposit: 'Credited' });
        toast(`Deposit ${eur(PRICES.deposit)} credited`);
      }
      break;
    case 'again': S.job = newJob(); break;
    case 'report': showReport(v); return;
    case 'helpline': showHelpline(); return;
    case 'session': showSession(); return;
    case 'printquote': showQuote(v); return;
    default: return;
  }
  S.job.maxStep = Math.max(S.job.maxStep || 1, S.job.step);
  save(); route();
}

/* modals */
function showQuote(v) {
  const n = quoteNumbers(v), q = S.job.quote;
  modal('Repair quote', `<div id="quote-doc">
    <p class="mt0"><b>Demo garage · Grenoble</b><br><span class="small muted">Quote no. Q-${String(Date.now()).slice(-5)} · valid 15 days</span></p>
    <div class="kv"><span>Vehicle</span><b>${esc(v.make)} ${esc(v.model)} (${v.year}) · ${esc(v.plate)}</b></div>
    <div class="kv"><span>Work</span><b>Replace electric A/C compressor, filter-drier and valve; flush and recharge</b></div>
    <div class="kv"><span>Remanufactured compressor ${v.ref} + kit</span><b>${eur(tradeOf(v) * (1 + q.margin / 100))}</b></div>
    <div class="kv"><span>Labour ${v.hours.toFixed(1)} h × ${eur(q.rate)}</span><b>${eur(n.labour)}</b></div>
    <div class="kv"><span>VAT 20%</span><b>${eur(n.reman / 1.2 * 0.2)}</b></div>
    <div class="kv"><span><b>Total incl. VAT</b></span><b>${eur(n.reman)}</b></div>
    <div class="card soft mt16 small">Same job with a new part: ${eur(n.neu)} incl. VAT. <b>You save ${eur(n.save)}.</b> The remanufactured unit is 100% tested, with a test report per serial number and a 2-year warranty (3 years when the installation is logged).</div></div>
    <div class="row-btns"><button class="btn" id="doprint">Print</button></div>`, (root) => {
    root.querySelector('#doprint').onclick = () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); };
  });
}
function showReport(v) {
  modal(`Unit test report · ${v.serial}`, `
    <div class="kv"><span>Reference</span><b>${v.ref}</b></div><div class="kv"><span>Replaces OE</span><b>${esc(v.oe)}</b></div>
    <div class="kv"><span>Fits</span><b>${esc(v.make)} ${esc(v.model)}</b></div><div class="kv"><span>Oil</span><b>POE, OE quantity</b></div>
    <table class="t mt16"><tr><th>TEST (100% OF UNITS)</th><th>LIMIT</th><th>RESULT</th></tr>
      <tr><td>Visual inspection</td><td>no damage</td><td class="ok-t">pass</td></tr>
      <tr><td>Insulation resistance</td><td>≥ 100 MΩ (design target)</td><td class="ok-t">${v.insulation} MΩ</td></tr>
      <tr><td>Winding resistance</td><td>OE specification</td><td class="ok-t">within limits</td></tr>
      <tr><td>Inverter function at operating voltage</td><td>OE specification</td><td class="ok-t">pass</td></tr>
      <tr><td>LIN/CAN communication</td><td>responds to ECU</td><td class="ok-t">pass</td></tr>
      <tr><td>Bench run on refrigerant loop</td><td>current and capacity vs OE</td><td class="ok-t">within limits</td></tr>
      <tr><td>Helium leak test</td><td>no leak above limit</td><td class="ok-t">pass</td></tr></table>
    <p class="small muted">Renewed in every unit: bearings, shaft seal, O-rings, gaskets, HV connector seals. Warranty 2 years, unlimited km; 3 years when the installation is logged. Values are illustrative.</p>`);
}
function showHelpline() {
  modal('Technical helpline', `<p class="mt0">Free for garages and for distributors' counter staff. Answered by HV- and refrigerant-qualified technicians.</p>
    <div class="kv"><span>Phone</span><b>Number given at launch</b></div><div class="kv"><span>Hours</span><b>Mon–Fri 7:30–18:00</b></div>
    <div class="kv"><span>Target</span><b>80% solved within 30 minutes</b></div>
    <div class="row-btns"><button class="btn" id="cb">Request a call-back</button></div>`, (root) => {
    root.querySelector('#cb').onclick = () => { closeModal(); toast('Call-back requested · within 30 minutes'); };
  });
}
function showSession() {
  const slots = ['Today 14:30', 'Today 16:00', 'Tomorrow 09:00', 'Tomorrow 11:30'];
  modal(`Expert video session · €${PRICES.session}`, `<p class="mt0">Up to 45 minutes with an HV- and refrigerant-qualified expert. <b>No fix, no fee.</b> Started by you and recorded only with your consent. Partner coding fees are passed on at cost.</p>
    <div class="chips">${slots.map((s, i) => `<button class="chip" data-s="${i}">${s}</button>`).join('')}</div>`, (root) => {
    root.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { closeModal(); toast(`Session booked · ${slots[b.dataset.s]}`); });
  });
}

/* ============================================================
   OWNER DASHBOARD
   ============================================================ */
function viewOwner() {
  const demo = S.jobsDone.length;
  const fits = 7 + demo, retained = 2 + demo;
  const certified = 2 + (S.academy.certified ? 1 : 0);
  const base = [
    { date: '2027-03-14', vehicle: 'Renault Zoe R110', ref: 'RA-RN-0012', result: 'First-time fix', deposit: 'Credited' },
    { date: '2027-03-09', vehicle: 'Toyota Prius 1.8 HEV', ref: 'RA-TY-0047', result: 'First-time fix', deposit: 'Credited' },
    { date: '2027-03-02', vehicle: 'Nissan Leaf (ZE0)', ref: 'RA-NI-0021', result: 'Fault check: not the compressor', deposit: '—' },
    { date: '2027-02-26', vehicle: 'Toyota Yaris Hybrid', ref: 'RA-TY-0052', result: 'First-time fix', deposit: 'In transit' },
  ];
  const rows = [...S.jobsDone, ...base].slice(0, 8);
  $('#view').innerHTML = `<div class="page-h"><div><h1>Owner dashboard</h1><p>Demo garage, Grenoble · ${S.pro ? 'REMAN Assist Pro' : 'Standard support'}</p></div>
    <button class="btn ${S.pro ? 'sec' : ''} small" id="pro">${S.pro ? 'Switch back to Standard' : `Upgrade to Pro · €${PRICES.pro}/year, up to ${PRICES.proSessions} sessions`}</button></div>
    <div class="grid4">
      <div class="card stat"><b>${fits}</b><span>compressor jobs this year</span></div>
      <div class="card stat"><b>96%</b><span>first-time fix</span></div>
      <div class="card stat or"><b>${retained}</b><span>jobs kept that used to leave the garage</span></div>
      <div class="card stat"><b>${certified} of 4</b><span>technicians certified</span></div>
    </div>
    <div class="grid2 mt16"><div class="card"><h3>Recent jobs</h3><table class="t"><tr><th>DATE</th><th>VEHICLE</th><th>RESULT</th><th>DEPOSIT</th></tr>
      ${rows.map((r, i) => `<tr class="${i < demo ? 'hl' : ''}"><td>${r.date}</td><td>${esc(r.vehicle)}<br><span class="small muted">${r.ref}</span></td><td>${esc(r.result)}</td><td>${r.deposit}</td></tr>`).join('')}</table>
      <p class="small muted mb0">Highlighted rows were completed in this demo.</p></div>
    <div class="card orl"><h3>Your business case</h3>
      <label class="label small">Compressor jobs kept per year: <span id="bjv"></span></label><input class="range" type="range" id="bj" min="0" max="15" value="${retained}">
      <label class="label small mt8">Value of each kept job (labour and parts margin): <span id="bvv"></span></label><input class="range" type="range" id="bv" min="300" max="900" step="50" value="600">
      <div id="bc" class="mt16"></div>
      <p class="small muted mb0">Interview garages lost €500–700 per compressor job that left the workshop. A garage like GAR-01 would keep about two such jobs a year (about €1,000–1,250).</p></div></div>
    <div class="grid3 mt16">
      <div class="card"><h4>Open deposits</h4><p class="mt0 mb0">1 core in transit · ${eur(PRICES.deposit)}</p></div>
      <div class="card"><h4>Next training</h4><p class="mt0 mb0">e-Compressor Essentials, lesson 4 · <a href="#/academy">continue</a></p></div>
      <div class="card"><h4>HV qualification</h4><p class="mt0 mb0">1 technician needs B1VL/B2VL · partner course at your distributor's centre</p></div></div>`;
  const calc = () => {
    const j = Number($('#bj').value), val = Number($('#bv').value);
    const gain = j * val, cost = S.pro ? PRICES.pro : 0;
    $('#bjv').textContent = j; $('#bvv').textContent = eur(val);
    $('#bc').innerHTML = `<div class="kv"><span>${j} jobs × ${eur(val)}</span><b>${eur(gain)}</b></div>
      <div class="kv"><span>Support plan</span><b>${S.pro ? `Pro −${eur(PRICES.pro)}` : 'Standard: included'}</b></div>
      <div class="kv"><span><b>Net gain per year</b></span><b class="ok-t">${eur(gain - cost)}</b></div>`;
  };
  $('#bj').oninput = calc; $('#bv').oninput = calc; calc();
  $('#pro').onclick = () => { S.pro = !S.pro; save(); toast(S.pro ? 'REMAN Assist Pro activated (demo)' : 'Back to Standard'); route(); };
}

/* ============================================================
   DISTRIBUTOR
   ============================================================ */
function viewDistributor() {
  const advice = [
    { v: VEHICLES[1], checks: 31, orders: 14, stock: 3, adv: 4 },
    { v: VEHICLES[0], checks: 24, orders: 11, stock: 4, adv: 4 },
    { v: VEHICLES[2], checks: 12, orders: 6, stock: 2, adv: 3 },
    { v: VEHICLES[3], checks: 9, orders: 4, stock: 0, adv: 3 },
  ];
  $('#view').innerHTML = `<div class="page-h"><div><h1>Distributor view</h1><p>Grenoble Sud branch · about 70 garage customers (demo)</p></div></div>
    <div class="grid4">
      <div class="card stat"><b>€370 / €410</b><span>your buy price (Toyota / Zoe, Leaf)</span></div>
      <div class="card stat"><b>€460 / €510</b><span>garage trade price, support included</span></div>
      <div class="card stat or"><b>€90–100 · ~20%</b><span>your margin per unit (average €96)</span></div>
      <div class="card stat"><b>≤ 10 days</b><span>deposit credit to your garages</span></div>
    </div>
    <div class="grid2 mt16"><div class="card"><h3>Stock advice · next 90 days</h3>
      <table class="t"><tr><th>REFERENCE</th><th>FAULT CHECKS</th><th>ORDERS</th><th>STOCK</th><th>ADVICE</th></tr>
      ${advice.map((a) => `<tr class="${a.stock < a.adv ? 'hl' : ''}"><td><b>${a.v.ref}</b><br><span class="small muted">${a.v.make} ${a.v.model}</span></td><td>${a.checks}</td><td>${a.orders}</td><td>${a.stock}</td><td>${a.stock < a.adv ? `Hold ${a.adv} (+${a.adv - a.stock})` : 'OK'}</td></tr>`).join('')}</table>
      <p class="small muted mb0">Built from fault checks and orders by your garages. Distributors asked for 3–4 units on the top five references and the rest on order.</p></div>
    <div class="card orl"><h3>Your money case</h3>
      <p class="small mt0">Today you sell about 17 reman compressors a year at about €110 each, and lose or delay about 50 compressor enquiries a year (two interview distributors combined).</p>
      <label class="label small">Share of lost or delayed enquiries recovered: <span id="rsv"></span></label><input class="range" type="range" id="rs" min="0" max="100" step="10" value="50">
      <div id="mc" class="mt16"></div></div></div>
    <div class="grid3 mt16"><div class="card"><h4>Core returns</h4><p class="mt0 mb0">6 cores on your delivery runs this week · prepaid labels · we grade and credit within 10 working days.</p></div>
      <div class="card"><h4>Counter-staff helpline</h4><p class="mt0 mb0">Your counter staff call the same free helpline as garages for fitment and compatibility questions.</p></div>
      <div class="card"><h4>Warranty claims</h4><p class="mt0 mb0">Handled directly between us and the garage. You are never left in the middle.</p></div></div>`;
  const calc = () => {
    const share = Number($('#rs').value) / 100;
    const extra = Math.round(50 * share), units = 17 + extra;
    $('#rsv').textContent = Math.round(share * 100) + '%';
    const today = 17 * 110, after = units * (PRICES.trade - PRICES.distributorBuy);
    $('#mc').innerHTML = `<div class="kv"><span>Today: 17 units × €110</span><b>${eur(today)}</b></div>
      <div class="kv"><span>With REMAN Assist: ${units} units × about €${PRICES.trade - PRICES.distributorBuy}</span><b>${eur(after)}</b></div>
      <div class="kv"><span><b>Difference per year</b></span><b class="${after >= today ? 'ok-t' : 'bad-t'}">${after >= today ? '+' : ''}${eur(after - today)}</b></div>`;
  };
  $('#rs').oninput = calc; calc();
}

/* ============================================================
   ACADEMY
   ============================================================ */
let currentLesson = 1;
function viewAcademy() {
  const A = S.academy;
  const watched = A.watched.length;
  const pct = Math.round(((watched + (A.certified ? 1 : 0)) / (LESSONS.length + 1)) * 100);
  const side = LESSONS.map((l) => `<button class="lesson ${l.id === currentLesson ? 'on' : ''} ${A.watched.includes(l.id) ? 'done' : ''}" data-l="${l.id}">${l.id} · ${l.title}<small>${A.watched.includes(l.id) ? '✓ done · ' : ''}${l.mins} min · ${l.format}</small></button>`).join('')
    + `<button class="lesson ${currentLesson === 'test' ? 'on' : ''} ${A.certified ? 'done' : ''}" data-l="test">Test · 5 questions, pass 80%<small>${A.certified ? '✓ passed' : 'unlocks after the four lessons'}</small></button>`;
  let main;
  if (currentLesson === 'test') main = academyTest();
  else {
    const l = LESSONS.find((x) => x.id === currentLesson);
    main = `<h2 class="mt0" style="color:var(--navy)">Lesson ${l.id} · ${l.title}</h2><p class="muted mt0">${l.mins} min · ${l.format} · 3–6-minute rewatchable videos; the same videos open from the QR code on the box.</p>
      <div class="card soft" style="background:#1F2D3D;color:#fff;height:200px;display:flex;align-items:center;justify-content:center;font-size:42px">▶</div>
      <h4 class="mt16">Key points</h4><ul>${l.points.map((p) => `<li>${p}</li>`).join('')}</ul>
      <div class="row-btns"><button class="btn" id="watch" ${A.watched.includes(l.id) ? 'disabled' : ''}>${A.watched.includes(l.id) ? 'Watched' : 'Mark as watched'}</button>
      ${l.id < LESSONS.length ? `<button class="btn sec" data-next="${l.id + 1}">Next lesson ›</button>` : `<button class="btn sec" data-next="test">Go to the test ›</button>`}</div>`;
  }
  $('#view').innerHTML = `<div class="page-h"><div><h1>REMAN Assist Academy</h1><p>e-Compressor Essentials: four short lessons, a test and a certificate. It complements national HV qualifications; it does not replace them.</p></div></div>
    <div class="grid2" style="grid-template-columns:300px 1fr"><div>${side}<p class="small muted">Module progress</p><div class="bar"><div style="width:${pct}%"></div></div>
    <div class="card orl mt16 small"><b>Need HV qualification first?</b> Book a partner B1VL/B2VL course at your distributor's training centre.</div></div>
    <div class="card">${main}</div></div>`;
  $('#view').querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { currentLesson = b.dataset.l === 'test' ? 'test' : Number(b.dataset.l); route(); });
  $('#view').querySelectorAll('[data-next]').forEach((b) => b.onclick = () => { currentLesson = b.dataset.next === 'test' ? 'test' : Number(b.dataset.next); route(); });
  const w = $('#watch'); if (w) w.onclick = () => { if (!A.watched.includes(currentLesson)) A.watched.push(currentLesson); save(); toast('Lesson marked as watched'); route(); };
  bindTest();
}
function academyTest() {
  const A = S.academy;
  if (A.certified) {
    return `<div class="cert"><div class="seal">✓</div><h2 style="color:var(--navy);margin:10px 0 4px">REMAN Assist Certified technician</h2>
      <p class="mt0">${esc(A.name || 'Demo technician')} · e-Compressor Essentials · valid 3 years</p><p class="small muted mb0">Your garage is now listed in the certified-garage finder.</p></div>
      <div class="row-btns"><button class="btn sec" id="retake">Retake the test</button></div>`;
  }
  if (A.watched.length < LESSONS.length) {
    return `<h2 class="mt0" style="color:var(--navy)">Test</h2><p>Watch the four lessons first (${A.watched.length} of ${LESSONS.length} done).</p><button class="btn sec" id="unlock">Skip for the demo</button>`;
  }
  const answered = Object.keys(A.quiz).length;
  const right = QUIZ.filter((q, i) => A.quiz[i] === q.ok).length;
  return `<h2 class="mt0" style="color:var(--navy)">Test · 5 questions</h2>
    ${QUIZ.map((q, i) => `<div class="mt16"><b>${i + 1}. ${q.q}</b>${q.a.map((a, j) => {
      const picked = A.quiz[i] === j, cls = A.quiz[i] === undefined ? '' : (j === q.ok ? 'right' : picked ? 'wrong' : '');
      return `<button class="opt ${cls}" data-q="${i}" data-a="${j}" ${A.quiz[i] !== undefined ? 'disabled' : ''}>${a}</button>`;
    }).join('')}</div>`).join('')}
    ${answered === QUIZ.length ? `<div class="verdict ${right / QUIZ.length >= 0.8 ? 'v-ok' : 'v-warn'}">${right} of ${QUIZ.length} correct. ${right / QUIZ.length >= 0.8 ? 'Passed.' : 'You need 80% to pass.'}</div>
      ${right / QUIZ.length >= 0.8 ? `<label class="label mt16">Name on the certificate</label><input class="input" id="cname" placeholder="Your name"><div class="row-btns"><button class="btn" id="getcert">Get the certificate</button></div>` : '<div class="row-btns"><button class="btn sec" id="retry">Try again</button></div>'}` : ''}`;
}
function bindTest() {
  const A = S.academy;
  document.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { A.quiz[b.dataset.q] = Number(b.dataset.a); save(); route(); });
  const u = $('#unlock'); if (u) u.onclick = () => { A.watched = LESSONS.map((l) => l.id); save(); route(); };
  const r = $('#retry'); if (r) r.onclick = () => { A.quiz = {}; save(); route(); };
  const rt = $('#retake'); if (rt) rt.onclick = () => { A.quiz = {}; A.certified = false; save(); route(); };
  const g = $('#getcert'); if (g) g.onclick = () => { A.name = $('#cname').value.trim(); A.certified = true; save(); toast('Certificate issued'); route(); };
}

route();
