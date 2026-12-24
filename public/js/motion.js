const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const MAX_STAGGER_STEPS = 4;

// A phone shows less at once, so its reveals start higher up the screen.
const isPhone = window.matchMedia('(max-width: 640px)').matches;
const PACE = isPhone
  ? { stagger: 60, stretch: 1.2, startLine: '-12%' }
  : { stagger: 55, stretch: 1.1, startLine: '-8%' };

// A mask three times as wide as the logo: solid, then a long fade, then clear.
const SOFT_EDGE = { maskImage: 'linear-gradient(90deg, #000 33.3%, transparent 66.6%)', maskSize: '300% 100%' };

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
    selector: '.hero-section-2, .hero-grid-3 > div, .hero-content-20, .hero-grid-6 > div, .about-lead, .about-photo, .about-point, .objectives-text, .objectives-card, .objectives-text-2, .sessions-text, .speaker-announcement, .speakers-text, .reason-grid > li, .tier, .tier-shared, .partner, .faq-column > *, .register-text, .registration-guidance, .register-form, .footer-lead, .footer-column',
    duration: 700,
    frames: [{ opacity: 0, translate: '0 28px' }, { opacity: 1, translate: '0 0' }],
  },
  // The closing logo appears from left to right behind a soft edge.
  wipe: {
    selector: '.footer-image',
    duration: 2600,
    everywhere: true,
    frames: [{ ...SOFT_EDGE, maskPosition: '100% 0' }, { ...SOFT_EDGE, maskPosition: '0% 0' }],
  },
  // These blocks stay still while their own parts arrive, as listed in DETAILS.
  still: { selector: '.meet-row, .session-picker', everywhere: true },
};

// Smaller movements inside a block, played once when the block appears.
const DETAILS = [
  { block: '.meet-row', parts: '.meet-list li', duration: 700, gap: 130, frames: [{ opacity: 0.16 }, { opacity: 1 }] },
  { block: '.session-picker', parts: '.session > summary', duration: 600, gap: 60, frames: [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }] },
  { block: '.session-picker', parts: '.session[open] > .session-panel', duration: 700, wait: 300, frames: [{ opacity: 0 }, { opacity: 1 }] },
  { block: '.tier', parts: '.tier-list li', duration: 500, gap: 50, wait: 200, frames: [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }] },
  { block: '.tier', parts: '.tier-list li', pseudoElement: '::before', duration: 450, gap: 50, wait: 400, frames: [{ clipPath: 'inset(-2px 100% -2px -2px)' }, { clipPath: 'inset(-2px -2px -2px -2px)' }] },
];

const PHONE_PHOTOS = '.hero-content-3, .hero-section-2, .about-photo';

const COUNTERS = '.hero-content-24, .hero-content-29, .partner-facts strong';

function countUp(element, delay) {
  const node = element.firstChild;
  const final = node.data;
  const digits = final.match(/\d+/)?.[0];
  if (!digits) return;
  const width = digits.startsWith('0') ? digits.length : 0;
  const duration = 1400;
  const start = performance.now() + delay;
  const draw = (now) => {
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    const value = Math.round(Number(digits) * (1 - (1 - progress) ** 4));
    node.data = progress === 1 ? final : final.replace(digits, String(value).padStart(width, '0'));
    if (progress < 1) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

function play(element, frames, duration, delay = 0, pseudoElement = null) {
  element.animate(frames, { duration: duration * PACE.stretch, delay, easing: EASE, fill: 'backwards', pseudoElement });
}

function playDetails(element, delay) {
  for (const { block, parts, frames, duration, gap = 0, wait = 0, pseudoElement } of DETAILS) {
    const counts = new Map();
    for (const part of element.querySelectorAll(`${block} ${parts}`)) {
      const owner = part.closest(block);
      const index = counts.get(owner) ?? 0;
      counts.set(owner, index + 1);
      play(part, frames, duration, delay + wait + index * gap, pseudoElement);
    }
  }
}

// The photo fades in while it settles into its frame.
function revealPhoto(element) {
  element.classList.remove('motion-wait');
  play(element, [{ opacity: 0 }, { opacity: 1 }], 700);
  const image = element.querySelector('img');
  if (image) play(image, [{ scale: 1.06 }, { scale: 1 }], 1200);
}

function reveal(element, effect, step) {
  const delay = Math.min(step, MAX_STAGGER_STEPS) * PACE.stagger;
  element.classList.remove('motion-wait');
  if (effect.frames) play(element, effect.frames, effect.duration, delay);
  playDetails(element, delay);
  if (!isPhone) element.querySelectorAll(COUNTERS).forEach((counter) => countUp(counter, delay));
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
      if (box.height > 0 && box.top >= fold) {
        // Phones use one movement for ordinary blocks.
        const chosen = isPhone && !effect.everywhere ? EFFECTS.rise : effect;
        targets.set(target, (node, step) => reveal(node, chosen, step));
      }
    }
  }
  if (isPhone) {
    for (const element of document.querySelectorAll(PHONE_PHOTOS)) targets.set(element, revealPhoto);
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
      targets.get(target)(target, step);
    }
  }, { rootMargin: `1000000px 0px ${PACE.startLine} 0px` });
  for (const element of targets.keys()) {
    element.classList.add('motion-wait');
    observer.observe(element);
  }
}

startMotion();
