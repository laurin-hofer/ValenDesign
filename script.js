// ─────────────────────────────────────────────────────────────────
//  Valen — main script
// ─────────────────────────────────────────────────────────────────

const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shouldAnimate = !prefersReduced;

// ─── Element refs ───
const nav          = document.getElementById('nav');
const progress     = document.getElementById('scrollProgress');
const orb          = document.getElementById('followOrb');
const marquee      = document.getElementById('marquee');
const heroContent  = document.getElementById('heroContent');
const ctaH2        = document.querySelector('.cta h2');
const visionPin    = document.querySelector('.vision-pin');
const mtnLayers    = document.querySelectorAll('.mountain-layer');
const vmtnLayers   = document.querySelectorAll('.vm-layer');
const horizonCells = document.querySelectorAll('.h-cell[data-horizon]');

// ─── Smooth state ───
let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
let smoothMouseX = mouseX, smoothMouseY = mouseY;
let smoothY = 0;

if (!isTouch) {
  window.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
}

// ─── RAF loop ───
function raf() {
  // Slightly faster lerp on touch so scroll feels responsive
  smoothY += (window.scrollY - smoothY) * (isTouch ? 0.18 : 0.12);
  if (!isTouch) {
    smoothMouseX += (mouseX - smoothMouseX) * 0.06;
    smoothMouseY += (mouseY - smoothMouseY) * 0.06;
  }
  render(smoothY);
  requestAnimationFrame(raf);
}

function render(y) {
  const vh   = window.innerHeight;
  const docH = document.documentElement.scrollHeight - vh || 1;

  // ── Nav blur ──
  if (nav) nav.classList.toggle('scrolled', y > 20);

  // ── Scroll progress bar ──
  if (progress) {
    progress.style.width = Math.max(0, Math.min(1, y / docH)) * 100 + '%';
  }

  // ── Follow-orb (desktop only; hidden via CSS on mobile) ──
  if (orb && !isTouch && shouldAnimate) {
    const ox = (smoothMouseX - window.innerWidth / 2) * 0.08;
    const oy = (smoothMouseY - window.innerHeight / 2) * 0.08 + y * 0.04;
    orb.style.transform = `translate(${ox}px,${oy}px)`;
    orb.classList.toggle('on', y > 30);
  }

  // ── Hero background bubbles ──
  const ba = document.getElementById('bubble-a');
  const bb = document.getElementById('bubble-b');
  if (ba) ba.style.transform = `translateY(${-50 + y * 0.035}%) translateX(${y * -0.025}px)`;
  if (bb) bb.style.transform = `translateY(${y * -0.06}px)`;

  // ── Hero content — single-unit parallax ──
  //    Previously each hero element had a different parallax factor (0.05–0.42)
  //    which caused elements to collide / overlap when scrolling back to top.
  //    Now the entire wrapper moves as one unit at a single gentle factor.
  if (heroContent && shouldAnimate) {
    const factor = isTouch ? 0.04 : 0.07;
    heroContent.style.transform = `translateY(${-y * factor}px)`;
    heroContent.style.opacity   = Math.max(0, 1 - Math.pow(y / (vh * 0.92), 1.6)).toString();
  }

  // ── Mountain layers — scroll + mouse parallax ──
  if (mtnLayers.length && shouldAnimate) {
    const mx = isTouch ? 0 : (smoothMouseX - window.innerWidth / 2) / window.innerWidth;
    mtnLayers.forEach(layer => {
      const scrollF = parseFloat(layer.dataset.mtn   || '0');
      const mouseF  = isTouch ? 0 : parseFloat(layer.dataset.mouse || '0');
      layer.style.transform = `translate3d(${-mx * mouseF}px,${y * scrollF}px,0)`;
    });
  }

  // ── Vision section mountain silhouettes ──
  if (vmtnLayers.length && visionPin && shouldAnimate) {
    const r      = visionPin.getBoundingClientRect();
    const offset = Math.max(-vh, Math.min(vh, -r.top));
    vmtnLayers.forEach(layer => {
      layer.style.transform =
        `translate3d(0,${offset * parseFloat(layer.dataset.vmtn || '0')}px,0)`;
    });
  }

  // ── Marquee (scroll-driven; static on touch to avoid jank) ──
  if (marquee && !isTouch && shouldAnimate) {
    const halfW = marquee.scrollWidth / 2 || 1;
    marquee.style.transform = `translateX(${-(y * 0.18 % halfW)}px)`;
  }

  // ── Product frame tilt (desktop only) ──
  const product = document.getElementById('product');
  if (product && !isTouch && shouldAnimate) {
    const rect = product.getBoundingClientRect();
    const p    = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
    product.style.transform =
      `perspective(2000px) rotateX(${Math.max(0, 8 - p * 14)}deg) translateY(${-20 + p * 40}px)`;
  }

  // ── CTA headline magnetic scale ──
  if (ctaH2 && shouldAnimate) {
    const r    = ctaH2.getBoundingClientRect();
    const dist = Math.abs(r.top + r.height / 2 - vh / 2);
    ctaH2.style.transform = `scale(${0.94 + Math.max(0, Math.min(1, 1 - dist / vh)) * 0.06})`;
  }

  // ── Vision pin — stagger horizon cards as user scrolls through pinned section ──
  if (visionPin && horizonCells.length) {
    const r    = visionPin.getBoundingClientRect();
    const pinH = visionPin.offsetHeight - vh;
    const p    = Math.max(0, Math.min(1, -r.top / pinH));
    horizonCells.forEach((cell, i) => {
      const thresh = 0.06 + i * 0.28;
      cell.classList.toggle('in',     p >= thresh);
      cell.classList.toggle('active', p >= thresh && p < thresh + 0.30);
    });
    if (p >= 0.9) horizonCells[horizonCells.length - 1]?.classList.add('active');
  }
}

requestAnimationFrame(raf);

// ─────────────────────────────────────────────────────────────────
//  Reveal on scroll (IntersectionObserver) + count-up
// ─────────────────────────────────────────────────────────────────
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      if (e.target.dataset.countTriggered !== '1') {
        e.target.querySelectorAll('.count').forEach(startCount);
        e.target.dataset.countTriggered = '1';
      }
      io.unobserve(e.target);
    }
  }
}, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('.reveal, .reveal-scale, .reveal-fade').forEach(el => io.observe(el));

function startCount(el) {
  const to       = parseFloat(el.dataset.to || '0');
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  const suffix   = el.dataset.suffix || '';
  const dur      = 2000;
  const t0       = performance.now();
  (function tick(t) {
    const p     = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 5);
    el.textContent = (to * eased).toFixed(decimals) + suffix;
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = to.toFixed(decimals) + suffix;
  })(performance.now());
}

// ─────────────────────────────────────────────────────────────────
//  Manifest word-reveal
// ─────────────────────────────────────────────────────────────────
document.querySelectorAll('[data-words]').forEach(p => {
  const walk = node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else if (part.length) {
          const s = document.createElement('span');
          s.className = 'reveal-word';
          s.textContent = part;
          frag.appendChild(s);
        }
      }
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === 1) {
      node.classList?.add('reveal-word');
      Array.from(node.childNodes).forEach(walk);
    }
  };
  Array.from(p.childNodes).forEach(walk);
  p.querySelectorAll('.reveal-word').forEach((w, i) => {
    w.style.transitionDelay = (i * 0.06) + 's';
  });
  const mio = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { p.classList.add('in'); mio.unobserve(p); } });
  }, { threshold: 0.35 });
  mio.observe(p);
});

// ─────────────────────────────────────────────────────────────────
//  Partnership phases accordion + ring sync
// ─────────────────────────────────────────────────────────────────
const phases      = document.querySelectorAll('.phase');
const ringNodes   = ['n0', 'n1', 'n2'].map(id => document.getElementById(id));
const phaseTitles = ['Analyse', 'Entwicklung', 'Optimierung'];
const phaseLabels = ['Phase 01', 'Phase 02', 'Phase 03'];
const phaseLabel  = document.getElementById('phase-label');
const phaseTitle  = document.getElementById('phase-title');

function setPhase(i) {
  phases.forEach((p, idx) => p.classList.toggle('active', idx === i));
  ringNodes.forEach((n, idx) => n?.classList.toggle('active', idx === i));
  if (phaseLabel) phaseLabel.textContent = phaseLabels[i];
  if (phaseTitle) phaseTitle.textContent = phaseTitles[i];
}

let autoCycleActive = true;
let autoCycleIdx    = 0;

phases.forEach((p, i) => p.addEventListener('click', () => {
  autoCycleActive = false;
  setPhase(i);
}));

setInterval(() => {
  if (!autoCycleActive) return;
  autoCycleIdx = (autoCycleIdx + 1) % 3;
  setPhase(autoCycleIdx);
}, 4500);

// ─────────────────────────────────────────────────────────────────
//  Modal — open / close / focus trap
// ─────────────────────────────────────────────────────────────────
const overlay    = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const successEl  = document.getElementById('formSuccess');
const formEl     = document.getElementById('projectForm');

function openModal() {
  if (!overlay) return;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => {
    overlay.querySelector('input')?.focus({ preventScroll: true });
  }, 340);
}

function closeModal() {
  if (!overlay) return;
  overlay.classList.remove('open');
  document.body.style.overflow = '';
}

// Expose globally so inline onclick on success button works
window.openModal  = openModal;
window.closeModal = closeModal;

overlay?.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
modalClose?.addEventListener('click', closeModal);
document.getElementById('successClose')?.addEventListener('click', closeModal);

document.addEventListener('keydown', e => {
  if (!overlay?.classList.contains('open')) return;
  if (e.key === 'Escape') { closeModal(); return; }
  if (e.key === 'Tab') {
    const focusable = Array.from(
      overlay.querySelectorAll('input,textarea,button,select,a,[tabindex]:not([tabindex="-1"])')
    ).filter(el => !el.disabled && !el.closest('[style*="display: none"]'));
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first?.focus();
    }
  }
});

document.querySelectorAll('[data-open-modal]').forEach(el => {
  el.addEventListener('click', openModal);
});

// ─────────────────────────────────────────────────────────────────
//  Budget chips
// ─────────────────────────────────────────────────────────────────
const budgetChips = document.querySelectorAll('.bchip');
const budgetInput = document.getElementById('f-budget');

budgetChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const wasActive = chip.classList.contains('active');
    budgetChips.forEach(c => c.classList.remove('active'));
    if (!wasActive) {
      chip.classList.add('active');
      if (budgetInput) budgetInput.value = chip.dataset.v || '';
    } else {
      if (budgetInput) budgetInput.value = '';
    }
  });
});

// ─────────────────────────────────────────────────────────────────
//  Form submission via FormSubmit AJAX
// ─────────────────────────────────────────────────────────────────
if (formEl) {
  formEl.addEventListener('submit', async e => {
    e.preventDefault();

    // Validate required fields
    let valid = true;
    formEl.querySelectorAll('[required]').forEach(field => {
      const parent = field.closest('.form-field');
      if (!field.value.trim()) {
        parent?.classList.add('has-error');
        valid = false;
      } else {
        parent?.classList.remove('has-error');
      }
    });
    if (!valid) {
      formEl.querySelector('.has-error input, .has-error textarea')?.focus();
      return;
    }

    const submitBtn = document.getElementById('formSubmit');
    const origHTML  = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span>&nbsp;Wird gesendet…';

    const payload = {
      name:         document.getElementById('f-name')?.value    || '',
      unternehmen:  document.getElementById('f-company')?.value || '',
      email:        document.getElementById('f-email')?.value   || '',
      telefon:      document.getElementById('f-phone')?.value   || '',
      beschreibung: document.getElementById('f-desc')?.value    || '',
      budget:       budgetInput?.value                          || '',
      _subject:     'Neue Projektanfrage – Valen',
      _captcha:     'false',
    };

    try {
      const res  = await fetch('https://formsubmit.co/ajax/laurin@valen.at', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body:    JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (json.success === 'true' || json.success === true || res.ok) {
        showSuccess();
      } else {
        throw new Error('FormSubmit error');
      }
    } catch {
      // Graceful fallback: pre-filled mailto
      const body = `Name: ${payload.name}\nUnternehmen: ${payload.unternehmen}\nTelefon: ${payload.telefon}\n\nBeschreibung:\n${payload.beschreibung}\n\nBudget: ${payload.budget}`;
      window.location.href =
        `mailto:laurin@valen.at?subject=${encodeURIComponent('Projektanfrage')}&body=${encodeURIComponent(body)}`;
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHTML;
    }
  });

  formEl.querySelectorAll('input, textarea').forEach(field => {
    field.addEventListener('input', () => {
      field.closest('.form-field')?.classList.remove('has-error');
    });
  });
}

function showSuccess() {
  if (formEl)    formEl.style.display = 'none';
  if (successEl) successEl.classList.add('visible');
  overlay?.querySelector('.modal-card')?.scrollTo({ top: 0, behavior: 'smooth' });
}
