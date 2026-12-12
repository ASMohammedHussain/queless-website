/* ============================================================
   QUEUELESS — INDEX PAGE JAVASCRIPT
   Scroll animations, queue token animation, UI interactions
   ============================================================ */

'use strict';

// ——— DOM Ready ———
document.addEventListener('DOMContentLoaded', function () {
  initScrollProgress();
  initHeroAnimations();
  initRevealObserver();
  initQueueTokenAnimation();
  initStepHighlight();
  initNavScrollEffect();
  initDemoCounterAnimation();
});

/* ============================================================
   1. SCROLL PROGRESS BAR
   ============================================================ */
function initScrollProgress() {
  var bar = document.getElementById('scroll-progress');
  if (!bar) return;

  function updateProgress() {
    var scrollTop  = window.pageYOffset || document.documentElement.scrollTop;
    var docHeight  = document.documentElement.scrollHeight - window.innerHeight;
    var progress   = docHeight > 0 ? scrollTop / docHeight : 0;
    bar.style.transform = 'scaleX(' + progress + ')';
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
}

/* ============================================================
   2. HERO ENTRY ANIMATIONS
   ============================================================ */
function initHeroAnimations() {
  // Stagger the hero words and elements
  var items = [
    { id: 'hero-word-1',      delay: 100 },
    { id: 'hero-word-2',      delay: 200 },
    { id: 'hero-desc',        delay: 380 },
    { id: 'hero-ctas',        delay: 520 },
    { id: 'hero-scroll-hint', delay: 700 },
  ];

  items.forEach(function (item) {
    var el = document.getElementById(item.id);
    if (!el) return;

    // Ensure initial hidden state
    el.style.opacity     = '0';
    el.style.transform   = 'translateY(28px)';
    el.style.transition  = 'opacity 0.8s cubic-bezier(0.16,1,0.3,1), transform 0.8s cubic-bezier(0.16,1,0.3,1)';

    setTimeout(function () {
      el.style.opacity   = '1';
      el.style.transform = 'translateY(0)';
    }, item.delay);
  });
}

/* ============================================================
   3. INTERSECTION OBSERVER â€” REVEAL ON SCROLL
   ============================================================ */
function initRevealObserver() {
  // Respect reduced motion
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced) {
    // Make everything visible immediately
    document.querySelectorAll('.reveal-up, .reveal-scale, .reveal-word').forEach(function (el) {
      el.style.opacity   = '1';
      el.style.transform = 'none';
    });
    return;
  }

  var options = {
    root:       null,
    rootMargin: '0px 0px -80px 0px',
    threshold:  0.1
  };

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        // For word-by-word elements inside a parent
        entry.target.querySelectorAll('.reveal-word').forEach(function (word, i) {
          setTimeout(function () {
            word.classList.add('visible');
          }, i * 55);
        });
        // Un-observe after reveal (one-time reveal)
        observer.unobserve(entry.target);
      }
    });
  }, options);

  // Observe all reveal elements
  document.querySelectorAll('.reveal-up, .reveal-scale').forEach(function (el) {
    observer.observe(el);
  });

  // Also observe containers that hold .reveal-word children
  document.querySelectorAll('.intro-title, .cta-title').forEach(function (el) {
    observer.observe(el);
  });
}

/* ============================================================
   4. QUEUE TOKEN ANIMATION â€” FOLLOWS REAL SVG PATH
   ============================================================ */
function initQueueTokenAnimation() {
  var svg       = document.getElementById('queue-vis-svg');
  var path      = document.getElementById('queue-path-line');
  var tokenG    = document.getElementById('queue-token');
  var wrap      = document.getElementById('queue-vis-wrap');

  if (!svg || !path || !tokenG || !wrap) return;

  var totalLength = path.getTotalLength();

  // Token starts at roughly the position of #038 (YOUR position)
  // #038 is about 60% along the path (toward the start of the path means near the service counter)
  // Path goes from top (near serving) to bottom (end of queue)
  // So higher t = further from being served
  // Starting at 55% means you're about 55% of the way from service to back of queue

  var startT = 0.55;  // YOUR starting position along path (0=being served, 1=back of queue)
  var currentT = startT;

  // We'll scroll-drive the token: as user scrolls through this section,
  // the token moves from back (high t) toward front (low t)

  var section = document.getElementById('queue-vis');

  function getTokenPosition(t) {
    // Clamp t between 0 and 1
    t = Math.max(0, Math.min(1, t));
    var len  = t * totalLength;
    var pt   = path.getPointAtLength(len);
    return pt;
  }

  function placeToken(t) {
    var pt = getTokenPosition(t);
    // Move the token group using transform
    tokenG.setAttribute('transform', 'translate(' + pt.x + ',' + pt.y + ')');
  }

  // Initial placement
  placeToken(currentT);

  // Scroll-driven animation
  function onScroll() {
    if (!section) return;
    var rect        = section.getBoundingClientRect();
    var viewH       = window.innerHeight;
    var sectionH    = section.offsetHeight;

    // How far into the section are we? 0 = just entering, 1 = just leaving
    var progress    = 1 - (rect.bottom / (viewH + sectionH));
    progress        = Math.max(0, Math.min(1, progress));

    // Token moves from startT (your pos, ~55%) toward 0.05 (near service counter)
    // as you scroll through the section
    var t = startT - (progress * startT * 0.9);
    currentT = Math.max(0.05, t);

    placeToken(currentT);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // initial call

  // Pulsing glow animation on the token
  var glow    = document.getElementById('token-glow');
  if (glow) {
    var glowT = 0;
    (function animateGlow() {
      glowT += 0.025;
      var scale   = 1 + 0.2 * Math.sin(glowT);
      var opacity = 0.12 + 0.08 * Math.sin(glowT);
      glow.setAttribute('r', (28 * scale).toFixed(1));
      glow.setAttribute('opacity', opacity.toFixed(3));
      requestAnimationFrame(animateGlow);
    })();
  }
}

/* ============================================================
   5. STEP HIGHLIGHT ON SCROLL
   ============================================================ */
function initStepHighlight() {
  var steps = document.querySelectorAll('.step-row');
  if (!steps.length) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
      } else {
        entry.target.classList.remove('active');
      }
    });
  }, {
    root:       null,
    rootMargin: '-30% 0px -30% 0px',
    threshold:  0
  });

  steps.forEach(function (step) {
    observer.observe(step);
  });
}

/* ============================================================
   6. NAVIGATION SCROLL EFFECT â€” hide on scroll-down, show on scroll-up
   ============================================================ */
function initNavScrollEffect() {
  var nav     = document.querySelector('.nav');
  var navInner = document.querySelector('.nav-inner');
  if (!nav) return;

  var lastY     = window.pageYOffset;
  var hideThreshold = 80; // px scrolled before hiding

  function onScroll() {
    var currentY = window.pageYOffset;
    var delta    = currentY - lastY;

    // Darken background when scrolled
    if (navInner) {
      navInner.style.backgroundColor = currentY > 60
        ? 'rgba(5,13,10,0.97)'
        : 'rgba(5,13,10,0.88)';
    }

    if (currentY < hideThreshold) {
      // Near top â€” always show
      nav.classList.remove('nav--hidden');
    } else if (delta > 6) {
      // Scrolling DOWN â€” hide
      nav.classList.add('nav--hidden');
    } else if (delta < -4) {
      // Scrolling UP â€” show
      nav.classList.remove('nav--hidden');
    }

    lastY = currentY;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ============================================================
   7. DEMO COUNTER ANIMATION
   Animates the "people ahead" counter in the solution section
   ============================================================ */
function initDemoCounterAnimation() {
  var aheadEl   = document.getElementById('demo-ahead');
  var waitEl    = document.getElementById('demo-wait');
  var counterEl = document.getElementById('demo-counter');
  var tokenWrap = document.getElementById('token-demo-wrap');

  if (!aheadEl || !tokenWrap) return;

  var count  = 11;
  var active = false;

  var obsOpts = {
    root:       null,
    rootMargin: '0px',
    threshold:  0.3
  };

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting && !active) {
        active = true;
        startCounter();
      }
    });
  }, obsOpts);

  observer.observe(tokenWrap);

  function startCounter() {
    // Slowly count down from 11 to 3, simulating queue progress
    var interval = setInterval(function () {
      if (count <= 3) {
        clearInterval(interval);
        return;
      }
      count--;
      aheadEl.textContent  = count;
      // Update wait time proportionally
      var wait = Math.round(count * 1.1 + 1);
      if (waitEl) waitEl.textContent = wait;
    }, 2500);
  }
}

/* ============================================================
   8. SMOOTH SCROLL FOR ANCHOR LINKS
   ============================================================ */
document.querySelectorAll('a[href^="#"]').forEach(function (link) {
  link.addEventListener('click', function (e) {
    var href     = link.getAttribute('href');
    var targetId = href.substring(1);
    var target   = document.getElementById(targetId);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* ============================================================
   9. ADMIN DASHBOARD MOCKUP â€” BUTTON DEMO EFFECTS
   ============================================================ */
(function () {
  var btnNext     = document.getElementById('admin-btn-next');
  var btnComplete = document.getElementById('admin-btn-complete');
  var btnSkip     = document.getElementById('admin-btn-skip');

  if (!btnNext) return;

  function flash(el, color) {
    var original = el.style.backgroundColor;
    el.style.backgroundColor = color;
    el.style.transition      = 'background-color 0.15s';
    setTimeout(function () {
      el.style.backgroundColor = original;
    }, 300);
  }

  btnNext.addEventListener('click', function () {
    flash(btnNext, 'rgba(40,102,83,0.5)');
  });

  btnComplete.addEventListener('click', function () {
    flash(btnComplete, 'rgba(40,102,83,0.5)');
  });

  btnSkip.addEventListener('click', function () {
    flash(btnSkip, 'rgba(255,80,80,0.25)');
  });
})();

/* ============================================================
   10. PORTAL LINKS — handled by plain HTML hrefs
       User Login  -> user-login.html
       Admin Login -> admin-login.html
   ============================================================ */