const dock = document.querySelector('.dock');
const toggle = dock.querySelector('.dock-current');
const links = [...dock.querySelectorAll('.dock-links a')];

// Names the section being read. A section without a link keeps the last name.
function markSection(id) {
  const current = links.find((link) => link.hash === `#${id}`);
  if (!current || current.hasAttribute('aria-current')) return;
  links.forEach((link) => link.removeAttribute('aria-current'));
  current.setAttribute('aria-current', 'true');
  const name = document.createElement('span');
  name.className = 'dock-name';
  name.textContent = current.textContent;
  toggle.replaceChildren(name);
}

function setOpen(open) {
  dock.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

function bindPanel() {
  toggle.addEventListener('click', () => setOpen(!dock.classList.contains('is-open')));
  dock.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('pointerdown', (event) => { if (!dock.contains(event.target)) setOpen(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !dock.classList.contains('is-open')) return;
    setOpen(false);
    toggle.focus();
  });
}

// Calls back with the watched elements that are on screen, whenever that changes.
function watch(selector, options, callback) {
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) visible[isIntersecting ? 'add' : 'delete'](target);
    callback(visible);
  }, options);
  document.querySelectorAll(selector).forEach((element) => observer.observe(element));
}

function bindDock() {
  if (!('IntersectionObserver' in window)) return;
  dock.hidden = false;
  bindPanel();
  // The dock arrives once the opening text and its buttons, which already offer Register, have scrolled away.
  watch('.hero-content', {}, (visible) => dock.classList.toggle('is-opening', visible.size > 0));
  // The dock leaves while the form or footer is on screen, so it never covers a field.
  watch('#register, .footer-grid', { rootMargin: '0px 0px -25% 0px' }, (visible) => {
    dock.classList.toggle('is-away', visible.size > 0);
    if (visible.size > 0) setOpen(false);
  });
  // The section crossing the middle of the screen is the current one.
  watch('[data-site] > section[id]', { rootMargin: '-45% 0px -55% 0px' }, (visible) => markSection([...visible].at(-1)?.id));
}

function bindSwipeProgress(row) {
  const track = document.createElement('div');
  track.className = 'swipe-progress';
  track.setAttribute('aria-hidden', 'true');
  track.append(document.createElement('span'));
  row.after(track);
  const draw = () => {
    const share = row.clientWidth / row.scrollWidth;
    const distance = row.scrollWidth - row.clientWidth;
    track.style.setProperty('--size', `${share * 100}%`);
    track.style.setProperty('--size-n', share);
    track.style.setProperty('--at', distance > 0 ? Math.min(1, Math.max(0, row.scrollLeft / distance)) : 0);
  };
  row.addEventListener('scroll', draw, { passive: true });
  window.addEventListener('resize', draw);
  draw();
}

bindDock();
document.querySelectorAll('.objectives-grid-2, .gallery-grid-2, .sponsor-grid-2').forEach(bindSwipeProgress);
