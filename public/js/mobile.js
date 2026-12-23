const dock = document.querySelector('.dock');
const strip = dock.querySelector('.dock-links');
const marker = strip.querySelector('.dock-marker');
const links = [...strip.querySelectorAll('a')];

// Slides the marker to the section's link and keeps that link in view.
// A section without a link leaves the last one marked.
function markSection(id) {
  if (!links.some((link) => link.hash === `#${id}`)) return;
  for (const link of links) {
    const current = link.hash === `#${id}`;
    if (current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
    if (!current) continue;
    marker.style.setProperty('--left', `${link.offsetLeft}px`);
    marker.style.setProperty('--width', `${link.offsetWidth}px`);
    strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
  }
  marker.classList.add('is-on');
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
  // The dock arrives once the opening buttons, which already offer Register, have scrolled away.
  watch('.hero-content-2 .hero-link', {}, (visible) => dock.classList.toggle('is-opening', visible.size > 0));
  // The dock leaves while the form or footer is on screen, so it never covers a field.
  watch('#register, .footer-grid', { rootMargin: '0px 0px -25% 0px' }, (visible) => dock.classList.toggle('is-away', visible.size > 0));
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
