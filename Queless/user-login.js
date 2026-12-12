'use strict';
/* ============================================================
   QUEUELESS — USER LOGIN JS  (frontend-only, no backend)
   ============================================================ */

// ——— Sample queue data ———
var QUEUES = [
  { id:1, name:'City Hospital', sub:'OPD General Queue', cat:'health', status:'busy', waiting:34, wait:27, counter:3, icon:'🏥', iconBg:'rgba(40,102,83,0.2)', iconColor:'var(--color-mint)' },
  { id:2, name:'National Bank', sub:'Account Services', cat:'bank', status:'open', waiting:12, wait:8, counter:2, icon:'🏦', iconBg:'rgba(229,138,53,0.15)', iconColor:'var(--color-orange)' },
  { id:3, name:'Passport Office', sub:'New Applications', cat:'govt', status:'open', waiting:21, wait:45, counter:1, icon:'🏛️', iconBg:'rgba(207,232,222,0.1)', iconColor:'var(--color-mint)' },
  { id:4, name:'City Clinic', sub:'Doctor Consultations', cat:'health', status:'open', waiting:7, wait:14, counter:2, icon:'⚕️', iconBg:'rgba(40,102,83,0.2)', iconColor:'var(--color-mint)' },
  { id:5, name:'Central Bank', sub:'Loan Services', cat:'bank', status:'closed', waiting:0, wait:0, counter:0, icon:'🏦', iconBg:'rgba(229,138,53,0.1)', iconColor:'rgba(229,138,53,0.4)' },
  { id:6, name:'Tax Department', sub:'Returns & Filing', cat:'govt', status:'open', waiting:18, wait:35, counter:2, icon:'📋', iconBg:'rgba(207,232,222,0.08)', iconColor:'rgba(207,232,222,0.5)' },
  { id:7, name:'SuperMart', sub:'Customer Service Desk', cat:'retail', status:'open', waiting:5, wait:6, counter:1, icon:'🛒', iconBg:'rgba(229,138,53,0.12)', iconColor:'var(--color-orange)' },
  { id:8, name:'Dental Clinic', sub:'Walk-in Appointments', cat:'health', status:'busy', waiting:9, wait:20, counter:1, icon:'🦷', iconBg:'rgba(40,102,83,0.15)', iconColor:'var(--color-mint)' },
  { id:9, name:'Electronics Store', sub:'Repairs & Returns', cat:'retail', status:'open', waiting:3, wait:5, counter:2, icon:'💻', iconBg:'rgba(40,102,83,0.12)', iconColor:'var(--color-mint)' },
];

var HISTORY = [
  { token:'G-021', name:'National Bank — Account Services', date:'20 Sep 2026, 10:45 AM', status:'done' },
  { token:'G-009', name:'City Hospital — OPD General', date:'18 Sep 2026, 2:00 PM', status:'done' },
  { token:'H-034', name:'Tax Department — Returns', date:'15 Sep 2026, 11:30 AM', status:'left' },
  { token:'G-005', name:'Passport Office — New Applications', date:'10 Sep 2026, 9:15 AM', status:'done' },
];

// ——— State ———
var state = {
  user: null,
  activeToken: null,
  currentCat: 'all',
  ahead: 8,
  counterInterval: null
};

// ——— DOM Ready ———
document.addEventListener('DOMContentLoaded', function () {
  initTabs();
  initForms();
  initPasswordToggles();
  initPasswordStrength();
  initDashboard();
});

/* ============================================================
   AUTH TABS
   ============================================================ */
function initTabs() {
  document.querySelectorAll('.auth-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-tab');
      document.querySelectorAll('.auth-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tab') === tab);
        b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab ? 'true' : 'false');
      });
      document.getElementById('panel-login').classList.toggle('hidden', tab !== 'login');
      document.getElementById('panel-register').classList.toggle('hidden', tab !== 'register');
    });
  });

  // In-form switch buttons
  document.querySelectorAll('.form-switch-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var to = btn.getAttribute('data-to');
      document.querySelectorAll('.auth-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tab') === to);
      });
      document.getElementById('panel-login').classList.toggle('hidden', to !== 'login');
      document.getElementById('panel-register').classList.toggle('hidden', to !== 'register');
    });
  });
}

/* ============================================================
   FORMS — Login & Register
   ============================================================ */
function initForms() {
  // Login
  document.getElementById('form-login').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = document.getElementById('login-email').value.trim();
    var password = document.getElementById('login-password').value;
    if (!email || !password) { shakeForm(this); return; }

    var btn = document.getElementById('login-submit');
    btn.querySelector('span').textContent = 'Signing in\u2026';
    btn.disabled = true;

    setTimeout(function () {
      // Extract name from email
      var name = email.split('@')[0];
      name = name.charAt(0).toUpperCase() + name.slice(1);
      loginUser({ name: name, email: email });
    }, 1200);
  });

  // Register
  document.getElementById('form-register').addEventListener('submit', function (e) {
    e.preventDefault();
    var first = document.getElementById('reg-first').value.trim();
    var last  = document.getElementById('reg-last').value.trim();
    var email = document.getElementById('reg-email').value.trim();
    var terms = document.getElementById('reg-terms').checked;

    if (!first || !email || !terms) { shakeForm(this); return; }

    var btn = document.getElementById('register-submit');
    btn.querySelector('span').textContent = 'Creating\u2026';
    btn.disabled = true;

    setTimeout(function () {
      loginUser({ name: first + ' ' + last, email: email });
    }, 1400);
  });
}

function shakeForm(form) {
  form.style.animation = 'shake 0.4s ease';
  setTimeout(function () { form.style.animation = ''; }, 400);
}

// Inject shake keyframe once
(function () {
  var s = document.createElement('style');
  s.textContent = '@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}';
  document.head.appendChild(s);
})();

function loginUser(user) {
  state.user = user;
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('dash-screen').classList.remove('hidden');

  // Set user info
  var initial = user.name.charAt(0).toUpperCase();
  document.querySelectorAll('.dash-avatar').forEach(function (el) { el.textContent = initial; });
  document.getElementById('dash-user-name').textContent = user.name;

  renderQueues('all');
  renderHistory();
}

/* ============================================================
   PASSWORD
   ============================================================ */
function initPasswordToggles() {
  document.querySelectorAll('.form-eye').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var inp = document.getElementById(btn.getAttribute('data-input'));
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  });
}

function initPasswordStrength() {
  var inp = document.getElementById('reg-password');
  if (!inp) return;
  inp.addEventListener('input', function () {
    var v = inp.value;
    var score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v)) score++;
    if (/[0-9]/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;

    var bars = document.querySelectorAll('.pw-bar');
    var colors = ['#ff5f57','#ffbd2e','#e58a35','#286653'];
    var labels = ['Weak','Fair','Good','Strong'];
    bars.forEach(function (b, i) {
      b.style.background = i < score ? colors[score - 1] : 'rgba(213,207,190,0.1)';
    });
    var label = document.getElementById('pw-label');
    if (label) label.textContent = score > 0 ? labels[score - 1] : '';
  });
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function initDashboard() {
  // Nav
  document.querySelectorAll('.dash-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var view = btn.getAttribute('data-view');
      switchView(view);
      document.querySelectorAll('.dash-nav-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-view') === view);
      });
      // Close mobile sidebar
      document.getElementById('dash-sidebar').classList.remove('mobile-open');
    });
  });

  // Logout
  document.getElementById('dash-logout').addEventListener('click', function () {
    state.user = null;
    state.activeToken = null;
    clearInterval(state.counterInterval);
    document.getElementById('dash-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('form-login').reset();
    document.getElementById('login-submit').querySelector('span').textContent = 'Sign In';
    document.getElementById('login-submit').disabled = false;
  });

  // Mobile hamburger
  document.getElementById('dash-hamburger').addEventListener('click', function () {
    document.getElementById('dash-sidebar').classList.toggle('mobile-open');
  });

  // Category filters
  document.querySelectorAll('.cat-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.cat-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.currentCat = btn.getAttribute('data-cat');
      renderQueues(state.currentCat);
    });
  });

  // Queue search
  document.getElementById('queue-search').addEventListener('input', function () {
    var q = this.value.toLowerCase();
    var filtered = QUEUES.filter(function (queue) {
      return queue.name.toLowerCase().includes(q) || queue.sub.toLowerCase().includes(q);
    });
    if (state.currentCat !== 'all') {
      filtered = filtered.filter(function (q) { return q.cat === state.currentCat; });
    }
    renderQueueList(filtered);
  });

  // Empty state -> browse
  document.getElementById('empty-go-browse').addEventListener('click', function () {
    switchView('queues');
    document.querySelectorAll('.dash-nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === 'queues');
    });
  });

  // Leave queue modal
  document.getElementById('leave-btn').addEventListener('click', function () {
    document.getElementById('leave-modal').classList.remove('hidden');
  });
  document.getElementById('leave-cancel').addEventListener('click', closeLeaveModal);
  document.getElementById('leave-backdrop').addEventListener('click', closeLeaveModal);
  document.getElementById('leave-confirm').addEventListener('click', function () {
    closeLeaveModal();
    leaveQueue();
  });
}

function switchView(viewName) {
  document.querySelectorAll('.dash-view').forEach(function (v) { v.classList.add('hidden'); });
  document.getElementById('view-' + viewName).classList.remove('hidden');
}

/* ============================================================
   RENDER QUEUES
   ============================================================ */
function renderQueues(cat) {
  var list = cat === 'all' ? QUEUES : QUEUES.filter(function (q) { return q.cat === cat; });
  renderQueueList(list);
}

function renderQueueList(list) {
  var grid = document.getElementById('queue-grid');
  if (!list.length) {
    grid.innerHTML = '<p style="color:rgba(213,207,190,0.35);font-size:0.9rem;grid-column:1/-1;">No queues found.</p>';
    return;
  }
  grid.innerHTML = list.map(function (q) {
    var isJoined = state.activeToken && state.activeToken.queueId === q.id;
    var isClosed = q.status === 'closed';
    var btnLabel = isJoined ? 'Joined ✓' : 'Join Queue';
    var btnDisabled = (isJoined || isClosed) ? 'disabled' : '';
    var statusClass = q.status === 'open' ? 'open' : q.status === 'busy' ? 'busy' : 'closed';
    var statusLabel = q.status === 'open' ? 'Open' : q.status === 'busy' ? 'Busy' : 'Closed';
    return '<div class="queue-card">' +
      '<div class="queue-card-top">' +
        '<div style="display:flex;align-items:center;gap:0.75rem;">' +
          '<div class="queue-card-icon" style="background:' + q.iconBg + ';font-size:1.25rem;">' + q.icon + '</div>' +
          '<div><div class="queue-card-name">' + q.name + '</div><div class="queue-card-sub">' + q.sub + '</div></div>' +
        '</div>' +
        '<span class="queue-status-pill ' + statusClass + '">' + statusLabel + '</span>' +
      '</div>' +
      '<div class="queue-card-stats">' +
        '<div class="qc-stat"><div class="qc-stat-val">' + (isClosed ? '—' : q.waiting) + '</div><div class="qc-stat-label">Waiting</div></div>' +
        '<div class="qc-stat"><div class="qc-stat-val">' + (isClosed ? '—' : q.wait + ' min') + '</div><div class="qc-stat-label">Est. Wait</div></div>' +
        '<div class="qc-stat"><div class="qc-stat-val">' + (isClosed ? '—' : q.counter) + '</div><div class="qc-stat-label">Counters</div></div>' +
      '</div>' +
      '<button class="queue-card-join" data-qid="' + q.id + '" ' + btnDisabled + '>' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
        btnLabel +
      '</button>' +
    '</div>';
  }).join('');

  // Bind join buttons
  grid.querySelectorAll('.queue-card-join:not([disabled])').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var qid = parseInt(btn.getAttribute('data-qid'));
      joinQueue(qid);
    });
  });
}

function joinQueue(qid) {
  var queue = QUEUES.find(function (q) { return q.id === qid; });
  if (!queue) return;

  var tokenNum = 'G-0' + (Math.floor(Math.random() * 89) + 10);
  var aheadCount = queue.waiting;
  state.activeToken = {
    queueId: qid,
    token: tokenNum,
    service: queue.name + ' \u2014 ' + queue.sub,
    ahead: aheadCount,
    wait: queue.wait,
    counter: '0' + queue.counter
  };
  state.ahead = aheadCount;

  // Update token UI
  document.getElementById('t-number').textContent = tokenNum;
  document.getElementById('t-service').textContent = queue.name + ' \u2014 ' + queue.sub;
  document.getElementById('t-ahead').textContent = aheadCount;
  document.getElementById('t-wait').textContent = '~' + queue.wait;
  document.getElementById('t-counter').textContent = '0' + queue.counter;
  document.getElementById('t-notif-body').textContent = aheadCount + ' people ahead \u2014 start heading over soon.';

  // Progress bar (simulated)
  var total = aheadCount + Math.floor(Math.random() * 20) + 10;
  var served = total - aheadCount;
  var pct = Math.round((served / total) * 100);
  document.getElementById('t-progress-text').textContent = served + ' of ' + total + ' served';
  document.getElementById('t-pct').textContent = pct + '%';
  document.getElementById('t-fill').style.width = pct + '%';

  // Show active token
  document.getElementById('empty-token').classList.add('hidden');
  document.getElementById('active-token').classList.remove('hidden');
  document.getElementById('token-badge').classList.remove('hidden');

  // Start countdown
  clearInterval(state.counterInterval);
  state.counterInterval = setInterval(function () {
    if (state.ahead <= 1) { clearInterval(state.counterInterval); return; }
    state.ahead--;
    document.getElementById('t-ahead').textContent = state.ahead;
    document.getElementById('t-notif-body').textContent = state.ahead + ' people ahead \u2014 start heading over soon.';
    var newWait = Math.round(state.ahead * (queue.wait / queue.waiting));
    document.getElementById('t-wait').textContent = '~' + newWait;
  }, 5000);

  // Switch to token view
  switchView('token');
  document.querySelectorAll('.dash-nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-view') === 'token');
  });

  // Re-render queues
  renderQueues(state.currentCat);
}

function leaveQueue() {
  if (state.activeToken) {
    // Add to history
    var now = new Date();
    HISTORY.unshift({
      token: state.activeToken.token,
      name: state.activeToken.service,
      date: now.toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) + ', ' + now.toLocaleTimeString('en-GB', {hour:'2-digit',minute:'2-digit'}),
      status: 'left'
    });
  }
  clearInterval(state.counterInterval);
  state.activeToken = null;
  document.getElementById('empty-token').classList.remove('hidden');
  document.getElementById('active-token').classList.add('hidden');
  document.getElementById('token-badge').classList.add('hidden');
  renderQueues(state.currentCat);
  renderHistory();
}

function closeLeaveModal() {
  document.getElementById('leave-modal').classList.add('hidden');
}

/* ============================================================
   RENDER HISTORY
   ============================================================ */
function renderHistory() {
  var list = document.getElementById('history-list');
  list.innerHTML = HISTORY.map(function (h) {
    return '<div class="history-item">' +
      '<div class="history-token">' + h.token + '</div>' +
      '<div class="history-info">' +
        '<div class="history-name">' + h.name + '</div>' +
        '<div class="history-meta">' + h.date + '</div>' +
      '</div>' +
      '<span class="history-badge ' + h.status + '">' + (h.status === 'done' ? 'Served' : 'Left') + '</span>' +
    '</div>';
  }).join('');
}