'use strict';
/* ============================================================
   QUEUELESS — ADMIN LOGIN JS  (frontend-only)
   ============================================================ */

// ——— State ———
var adm = {
  admin: null,
  currentToken: 'G-041',
  tokenIndex: 0,
  elapsedSeconds: 0,
  elapsedInterval: null,
  queues: [
    { id:1, name:'City Hospital OPD', counters:3, capacity:100, waiting:34, served:28, active:true },
    { id:2, name:'National Bank — Accounts', counters:2, capacity:60, waiting:12, served:41, active:true },
    { id:3, name:'Passport Office', counters:1, capacity:80, waiting:21, served:9, active:true },
    { id:4, name:'Tax Department', counters:2, capacity:50, waiting:18, served:55, active:false },
  ],
  tokens: [
    { id:'G-041', user:'Ravi Kumar', queue:'City Hospital OPD', status:'serving', joined:'10:22 AM' },
    { id:'G-042', user:'Priya Sharma', queue:'City Hospital OPD', status:'waiting', joined:'10:24 AM' },
    { id:'G-043', user:'Ahmed Ali', queue:'City Hospital OPD', status:'waiting', joined:'10:26 AM' },
    { id:'G-044', user:'Sara Thomas', queue:'City Hospital OPD', status:'waiting', joined:'10:27 AM' },
    { id:'G-045', user:'James Nair', queue:'City Hospital OPD', status:'waiting', joined:'10:29 AM' },
    { id:'B-012', user:'Deepa Raj', queue:'National Bank — Accounts', status:'waiting', joined:'10:31 AM' },
    { id:'B-013', user:'Faiz Khan', queue:'National Bank — Accounts', status:'waiting', joined:'10:33 AM' },
    { id:'P-007', user:'Meera Das', queue:'Passport Office', status:'waiting', joined:'10:35 AM' },
  ]
};

// ——— DOM Ready ———
document.addEventListener('DOMContentLoaded', function () {
  initFormEyes();
  initAdminForm();
  initDashboard();
});

/* ============================================================
   PASSWORD TOGGLES
   ============================================================ */
function initFormEyes() {
  document.querySelectorAll('.form-eye').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var inp = document.getElementById(btn.getAttribute('data-input'));
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  });
}

/* ============================================================
   ADMIN LOGIN FORM
   ============================================================ */
function initAdminForm() {
  document.getElementById('adm-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var adminId   = document.getElementById('adm-id').value.trim();
    var password  = document.getElementById('adm-password').value;
    var accessKey = document.getElementById('adm-key').value;

    if (!adminId || !password || !accessKey) {
      shakeEl(this);
      return;
    }

    var btn = document.getElementById('adm-submit');
    btn.querySelector('span').textContent = 'Verifying\u2026';
    btn.disabled = true;

    setTimeout(function () {
      adm.admin = { id: adminId };
      document.getElementById('adm-auth').classList.add('hidden');
      document.getElementById('adm-dash').classList.remove('hidden');

      // Set avatar
      var initial = adminId.charAt(0).toUpperCase();
      document.querySelectorAll('.adm-avatar').forEach(function (el) { el.textContent = initial; });
      document.getElementById('adm-user-name').textContent = adminId;

      renderStats();
      renderLiveQueue();
      renderManageQueues();
      renderAllTokens();
      renderAnalytics();
      startElapsed();
    }, 1500);
  });

  var s = document.createElement('style');
  s.textContent = '@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}';
  document.head.appendChild(s);
}

function shakeEl(el) {
  el.style.animation = 'shake 0.4s ease';
  setTimeout(function () { el.style.animation = ''; }, 400);
}

/* ============================================================
   DASHBOARD INIT
   ============================================================ */
function initDashboard() {
  // Nav
  document.querySelectorAll('.adm-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var view = btn.getAttribute('data-view');
      switchView(view);
      document.querySelectorAll('.adm-nav-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-view') === view);
      });
      document.getElementById('adm-sidebar').classList.remove('mobile-open');
    });
  });

  // Mobile hamburger
  document.getElementById('adm-hamburger').addEventListener('click', function () {
    document.getElementById('adm-sidebar').classList.toggle('mobile-open');
  });

  // Logout
  document.getElementById('adm-logout').addEventListener('click', function () {
    clearInterval(adm.elapsedInterval);
    adm.admin = null;
    document.getElementById('adm-dash').classList.add('hidden');
    document.getElementById('adm-auth').classList.remove('hidden');
    document.getElementById('adm-form').reset();
    document.getElementById('adm-submit').querySelector('span').textContent = 'Access Dashboard';
    document.getElementById('adm-submit').disabled = false;
  });

  // Action buttons
  document.getElementById('btn-call-next').addEventListener('click', callNext);
  document.getElementById('btn-complete').addEventListener('click', completeServing);
  document.getElementById('btn-skip').addEventListener('click', skipToken);

  // Create queue
  document.getElementById('adm-create-btn').addEventListener('click', function () {
    document.getElementById('new-queue-modal').classList.remove('hidden');
  });
  document.getElementById('nq-cancel').addEventListener('click', function () {
    document.getElementById('new-queue-modal').classList.add('hidden');
  });
  document.getElementById('nq-backdrop').addEventListener('click', function () {
    document.getElementById('new-queue-modal').classList.add('hidden');
  });
  document.getElementById('new-queue-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('nq-name').value.trim();
    var counters = parseInt(document.getElementById('nq-counters').value) || 1;
    var capacity = parseInt(document.getElementById('nq-capacity').value) || 50;
    if (!name) { shakeEl(this); return; }
    adm.queues.push({ id: adm.queues.length + 10, name:name, counters:counters, capacity:capacity, waiting:0, served:0, active:true });
    document.getElementById('new-queue-modal').classList.add('hidden');
    this.reset();
    renderManageQueues();
    renderStats();
    renderAnalytics();
  });

  // Token search
  document.getElementById('token-search').addEventListener('input', function () {
    renderAllTokens(this.value.toLowerCase());
  });
}

function switchView(name) {
  document.querySelectorAll('.adm-view').forEach(function (v) { v.classList.add('hidden'); });
  document.getElementById('view-' + name).classList.remove('hidden');
}

/* ============================================================
   STATS
   ============================================================ */
function renderStats() {
  var totalWaiting = adm.tokens.filter(function (t) { return t.status === 'waiting'; }).length;
  var totalServed  = adm.queues.reduce(function (s, q) { return s + q.served; }, 0);
  var activeQueues = adm.queues.filter(function (q) { return q.active; }).length;
  var nowServing   = adm.tokens.filter(function (t) { return t.status === 'serving'; }).length;

  document.getElementById('adm-stats').innerHTML = [
    { label:'Waiting', val: totalWaiting, trend:'\u25b2 +3 vs yesterday', cls:'up' },
    { label:'Now Serving', val: nowServing, trend:'Active tokens', cls:'up' },
    { label:'Served Today', val: totalServed, trend:'\u25b2 +12 vs yesterday', cls:'up' },
    { label:'Active Queues', val: activeQueues, trend:'of ' + adm.queues.length + ' total', cls:'warn' },
  ].map(function (s) {
    return '<div class="adm-stat-card">' +
      '<div class="adm-stat-val">' + s.val + '</div>' +
      '<div class="adm-stat-label">' + s.label + '</div>' +
      '<div class="adm-stat-trend ' + s.cls + '">' + s.trend + '</div>' +
    '</div>';
  }).join('');
}

/* ============================================================
   LIVE QUEUE
   ============================================================ */
function renderLiveQueue() {
  var nowToken = adm.tokens.find(function (t) { return t.status === 'serving'; });
  document.getElementById('adm-now-token').textContent = nowToken ? nowToken.id : '—';

  var waiting = adm.tokens.filter(function (t) { return t.status === 'waiting'; });
  document.getElementById('adm-queue-rows').innerHTML = [
    '<div class="adm-table-head" style="grid-template-columns:80px 1fr 100px 80px 100px">' +
    '<span>Token</span><span>User</span><span>Queue</span><span>Status</span><span>Action</span></div>'
  ].concat(adm.tokens.map(function (t, idx) {
    var rowClass = t.status === 'serving' ? 'adm-trow serving' : 'adm-trow';
    var statusClass = t.status;
    var badge = t.status === 'serving' ? 'adm-t-badge orange' : 'adm-t-badge';
    return '<div class="' + rowClass + '" data-tid="' + t.id + '">' +
      '<span><span class="' + badge + '">' + t.id + '</span></span>' +
      '<span style="font-size:0.875rem;color:var(--color-cream)">' + t.user + '</span>' +
      '<span style="font-size:0.75rem;color:var(--color-muted)">' + t.queue + '</span>' +
      '<span><span class="adm-status-pill ' + statusClass + '">' + capitalise(t.status) + '</span></span>' +
      '<span>' + (t.status !== 'serving' && t.status !== 'done' ?
        '<button class="adm-trow-btn remove" data-tid="' + t.id + '">Remove</button>' : '&mdash;') +
      '</span>' +
    '</div>';
  })).join('');

  // Bind remove buttons
  document.querySelectorAll('#adm-queue-rows .adm-trow-btn.remove').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tid = btn.getAttribute('data-tid');
      var idx = adm.tokens.findIndex(function (t) { return t.id === tid; });
      if (idx !== -1) {
        adm.tokens[idx].status = 'done';
        flashRow(tid);
        setTimeout(function () { renderLiveQueue(); renderAllTokens(); renderStats(); }, 400);
      }
    });
  });
}

function callNext() {
  var nextIdx = adm.tokens.findIndex(function (t) { return t.status === 'waiting'; });
  if (nextIdx === -1) return;
  // Mark current as done
  var curr = adm.tokens.find(function (t) { return t.status === 'serving'; });
  if (curr) curr.status = 'done';
  adm.tokens[nextIdx].status = 'serving';
  adm.elapsedSeconds = 0;
  document.getElementById('adm-now-token').textContent = adm.tokens[nextIdx].id;
  renderLiveQueue(); renderAllTokens(); renderStats();
  flashRow(adm.tokens[nextIdx].id);
}

function completeServing() {
  var curr = adm.tokens.find(function (t) { return t.status === 'serving'; });
  if (curr) {
    curr.status = 'done';
    adm.queues[0].served++;
    callNext();
  }
}

function skipToken() {
  var curr = adm.tokens.find(function (t) { return t.status === 'serving'; });
  if (curr) { curr.status = 'skipped'; callNext(); }
}

function flashRow(tid) {
  var row = document.querySelector('[data-tid="' + tid + '"]');
  if (row) { row.classList.add('flash-row'); setTimeout(function () { row.classList.remove('flash-row'); }, 600); }
}

function startElapsed() {
  clearInterval(adm.elapsedInterval);
  adm.elapsedInterval = setInterval(function () {
    adm.elapsedSeconds++;
    var m = Math.floor(adm.elapsedSeconds / 60);
    var s = adm.elapsedSeconds % 60;
    var el = document.getElementById('adm-elapsed');
    if (el) el.textContent = pad2(m) + ':' + pad2(s);
  }, 1000);
}

/* ============================================================
   MANAGE QUEUES
   ============================================================ */
function renderManageQueues() {
  var svgQueue = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';

  document.getElementById('adm-queues-list').innerHTML = adm.queues.map(function (q) {
    var chk = q.active ? 'checked' : '';
    return '<div class="adm-queue-item" id="qi-' + q.id + '">' +
      '<div class="adm-qi-icon">' + svgQueue + '</div>' +
      '<div class="adm-qi-info">' +
        '<div class="adm-qi-name">' + q.name + '</div>' +
        '<div class="adm-qi-meta">Counters: ' + q.counters + ' &bull; Capacity: ' + q.capacity + '</div>' +
      '</div>' +
      '<div class="adm-qi-stats">' +
        '<div class="adm-qi-stat"><div class="adm-qi-stat-val">' + q.waiting + '</div><div class="adm-qi-stat-label">Waiting</div></div>' +
        '<div class="adm-qi-stat"><div class="adm-qi-stat-val">' + q.served + '</div><div class="adm-qi-stat-label">Served</div></div>' +
      '</div>' +
      '<label class="toggle-switch" aria-label="Toggle queue ' + q.name + '">' +
        '<input type="checkbox" ' + chk + ' data-qid="' + q.id + '" />' +
        '<div class="toggle-track"></div>' +
      '</label>' +
    '</div>';
  }).join('');

  // Bind toggles
  document.querySelectorAll('#adm-queues-list input[type=checkbox]').forEach(function (chk) {
    chk.addEventListener('change', function () {
      var qid = parseInt(chk.getAttribute('data-qid'));
      var q = adm.queues.find(function (q) { return q.id === qid; });
      if (q) q.active = chk.checked;
      renderStats(); renderAnalytics();
    });
  });
}

/* ============================================================
   ALL TOKENS
   ============================================================ */
function renderAllTokens(filter) {
  filter = filter || '';
  var list = filter
    ? adm.tokens.filter(function (t) {
        return t.id.toLowerCase().includes(filter) ||
               t.user.toLowerCase().includes(filter) ||
               t.queue.toLowerCase().includes(filter);
      })
    : adm.tokens;

  document.getElementById('adm-token-rows').innerHTML = list.map(function (t) {
    var rowClass = t.status === 'serving' ? 'adm-trow serving' : 'adm-trow';
    var btnHtml = t.status === 'waiting'
      ? '<button class="adm-trow-btn complete2" data-tid="' + t.id + '">Complete</button>' +
        '<button class="adm-trow-btn remove" data-tid="' + t.id + '" style="margin-left:4px">Remove</button>'
      : '<span style="color:var(--color-muted);font-size:0.75rem">' + capitalise(t.status) + '</span>';
    return '<div class="' + rowClass + '" data-tid="' + t.id + '">' +
      '<span><span class="adm-t-badge' + (t.status === 'serving' ? ' orange' : '') + '">' + t.id + '</span></span>' +
      '<span style="font-size:0.875rem;color:var(--color-cream)">' + t.user + '</span>' +
      '<span style="font-size:0.75rem;color:var(--color-muted)">' + t.queue + '</span>' +
      '<span><span class="adm-status-pill ' + t.status + '">' + capitalise(t.status) + '</span></span>' +
      '<span style="font-size:0.75rem;color:var(--color-muted)">' + t.joined + '</span>' +
      '<span>' + btnHtml + '</span>' +
    '</div>';
  }).join('');

  // Bind actions
  document.querySelectorAll('#adm-token-rows .complete2').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = adm.tokens.find(function (t) { return t.id === btn.getAttribute('data-tid'); });
      if (t) { t.status = 'done'; renderAllTokens(filter); renderLiveQueue(); renderStats(); }
    });
  });
  document.querySelectorAll('#adm-token-rows .remove').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = adm.tokens.findIndex(function (t) { return t.id === btn.getAttribute('data-tid'); });
      if (idx !== -1) { adm.tokens.splice(idx, 1); renderAllTokens(filter); renderLiveQueue(); renderStats(); }
    });
  });
}

/* ============================================================
   ANALYTICS
   ============================================================ */
function renderAnalytics() {
  var totalServed  = adm.queues.reduce(function (s, q) { return s + q.served; }, 0);
  var totalWaiting = adm.tokens.filter(function (t) { return t.status === 'waiting'; }).length;
  var avgWait = 18;

  var cards = [
    { label:'Total Served Today', val: totalServed, sub:'Across all active queues' },
    { label:'Currently Waiting', val: totalWaiting, sub:'In all queues combined' },
    { label:'Avg. Wait Time', val: avgWait + 'min', sub:'Based on last 50 tokens' },
  ];

  var barData = adm.queues.map(function (q) {
    var pct = q.capacity > 0 ? Math.round((q.waiting / q.capacity) * 100) : 0;
    return { label: q.name.substring(0,14) + (q.name.length > 14 ? '\u2026' : ''), pct: pct, val: q.waiting };
  });

  document.getElementById('analytics-grid').innerHTML =
    cards.map(function (c) {
      return '<div class="analytics-card">' +
        '<div class="analytics-card-label">' + c.label + '</div>' +
        '<div class="analytics-card-val">' + c.val + '</div>' +
        '<div class="analytics-card-sub">' + c.sub + '</div>' +
      '</div>';
    }).join('') +
    '<div class="analytics-card" style="grid-column:1/-1;">' +
      '<div class="analytics-card-label">Queue Load</div>' +
      '<div class="analytics-bar-wrap">' +
        barData.map(function (b) {
          return '<div class="analytics-bar-row">' +
            '<div class="analytics-bar-label">' + b.label + '</div>' +
            '<div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:' + b.pct + '%"></div></div>' +
            '<div class="analytics-bar-val">' + b.val + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
}

/* ============================================================
   HELPERS
   ============================================================ */
function capitalise(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function pad2(n) { return n < 10 ? '0' + n : '' + n; }