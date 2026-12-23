const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const STAGGER_MS = 55;
const MAX_STAGGER_STEPS = 4;

const EFFECTS = {
  title: {
    selector: '.organisers-heading, .objectives-heading, .sessions-heading, .speakers-heading, .who-heading, .gallery-heading, .sponsor-heading, .register-heading',
    duration: 850,
    frames: [
      { clipPath: 'inset(0 -2% 100% -2%)', translate: '0 0.35em' },
      { clipPath: 'inset(-10% -2% -20% -2%)', translate: '0 0' },
    ],
  },
  photo: {
    selector: '#gallery figure',
    duration: 900,
    frames: [{ clipPath: 'inset(100% 0 0 0 round 14px)' }, { clipPath: 'inset(0 0 0 0 round 14px)' }],
  },
  rise: {
    selector: '.hero-section-2, .hero-grid-3 > div, .hero-content-20, .hero-grid-6 > div, .about-lead, .about-photo, .about-block, .objectives-text, .objectives-card, .objectives-text-2, .sessions-text, [data-agenda] > div, .speaker-announcement, .speakers-text, .who-label, .hero-content-31, .sponsor-grid-2 > div, .organisers-grid > div, .faq-column > *, .register-text, .registration-guidance, .register-form',
    duration: 700,
    frames: [{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }],
  },
};

const COUNTERS = '.hero-content-24, .hero-content-29';

function countUp(element, delay) {
  const node = element.firstChild;
  const final = node.data;
  const digits = final.match(/\d+/)?.[0];
  if (!digits) return;
  const duration = 1400;
  const start = performance.now() + delay;
  const draw = (now) => {
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const value = Math.round(Number(digits) * (1 - (1 - progress) ** 4));
    node.data = progress === 1 ? final : final.replace(digits, String(value).padStart(digits.length, '0'));
    if (progress < 1) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

function reveal(element, effect, step) {
  const delay = Math.min(step, MAX_STAGGER_STEPS) * STAGGER_MS;
  element.classList.remove('motion-wait');
  element.animate(effect.frames, { duration: effect.duration, delay, easing: EASE, fill: 'backwards' });
  const counter = element.querySelector(COUNTERS);
  if (counter) countUp(counter, delay);
}

function collectTargets() {
  const targets = new Map();
  const fold = window.innerHeight;
  for (const effect of Object.values(EFFECTS)) {
    for (const element of document.querySelectorAll(effect.selector)) {
      // Cards in a swipe row arrive together, so none is blank when swiped to.
      const row = element.parentElement;
      const swipes = window.getComputedStyle(row).overflowX === 'auto';
      const target = swipes ? row : element;
      const box = target.getBoundingClientRect();
      if (box.height > 0 && box.top >= fold) targets.set(target, swipes ? EFFECTS.rise : effect);
    }
  }
  return targets;
}

function startMotion() {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = collectTargets();
  // The large top margin also reveals anything the visitor jumped past.
  const observer = new IntersectionObserver((entries) => {
    const steps = new Map();
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      const step = steps.get(target.parentElement) ?? 0;
      steps.set(target.parentElement, step + 1);
      observer.unobserve(target);
      reveal(target, targets.get(target), step);
    }
  }, { rootMargin: '1000000px 0px -3% 0px' });
  for (const element of targets.keys()) {
    element.classList.add('motion-wait');
    observer.observe(element);
  }
}

startMotion();
