const phone = window.matchMedia('(max-width: 640px)');
const site = document.querySelector('[data-site]');
const toggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#site-menu');
const bar = document.querySelector('.mobile-bar');
const header = document.querySelector('.header-content');

function setMenu(open) {
  site.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.style.overflow = open ? 'hidden' : '';
  for (const element of site.children) if (element !== header) element.inert = open;
}

function bindMenu() {
  toggle.hidden = false;
  menu.querySelector('.menu-extra').hidden = false;
  site.classList.add('has-menu');
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !site.classList.contains('menu-open')) return;
    setMenu(false);
    toggle.focus();
  });
  phone.addEventListener('change', () => setMenu(false));
}

// The bar shows only while neither the opening buttons nor the form are on screen.
function bindRegisterBar() {
  if (!('IntersectionObserver' in window)) return;
  bar.hidden = false;
  const onScreen = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) onScreen[isIntersecting ? 'add' : 'delete'](target);
    bar.classList.toggle('is-visible', onScreen.size === 0);
  });
  document.querySelectorAll('.hero-content-2, #register, .footer-grid').forEach((element) => observer.observe(element));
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

bindMenu();
bindRegisterBar();
document.querySelectorAll('.objectives-grid-2, .gallery-grid-2, .sponsor-grid-2').forEach(bindSwipeProgress);
