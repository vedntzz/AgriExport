// The main photo fades through four photos. The extra three load after the page, so the first view stays fast.
const frame = document.querySelector('.hero-content-3');
const extraPhotos = frame?.querySelector('.hero-more');

const PAUSE_ICON = '<svg class="hero-pause" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z"/></svg>';
const PLAY_ICON = '<svg class="hero-play" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 1l10 6-10 6z"/></svg>';

function buildControls(slides) {
  const controls = document.createElement('div');
  controls.className = 'hero-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Main photo');
  const dots = slides.map((_, index) => `<button type="button" class="hero-dot" aria-label="Show photo ${index + 1} of ${slides.length}"><span class="hero-dot-line"></span></button>`);
  controls.innerHTML = `${dots.join('')}<button type="button" class="hero-toggle" aria-label="Pause photos">${PAUSE_ICON}${PLAY_ICON}</button>`;
  return controls;
}

function startSlideshow() {
  frame.querySelector('.hero-image').after(extraPhotos.content);
  extraPhotos.remove();
  const slides = [...frame.querySelectorAll('.hero-slide')];
  const controls = buildControls(slides);
  const dots = [...controls.querySelectorAll('.hero-dot')];
  const toggle = controls.querySelector('.hero-toggle');
  let current = 0;
  let requested = 0;

  function mark(index) {
    current = index;
    slides.forEach((slide, position) => slide.classList.toggle('is-current', position === index));
    dots.forEach((dot, position) => {
      if (position === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  const after = index => (index + 1) % slides.length;

  // Wait for the photo itself, so a slow connection never fades to an empty frame. A photo that fails is skipped.
  async function show(index) {
    requested = index;
    if (index === current) return;
    const loaded = await slides[index].decode().then(() => true, () => false);
    if (requested !== index) return;
    if (loaded) mark(index);
    else show(after(index));
  }

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => show(index));
    dot.addEventListener('animationend', () => show(after(index)));
  });
  toggle.addEventListener('click', () => {
    const paused = controls.classList.toggle('is-paused');
    toggle.setAttribute('aria-label', paused ? 'Play photos' : 'Pause photos');
  });
  mark(0);
  frame.append(controls);
}

if (extraPhotos) {
  if (document.readyState === 'complete') startSlideshow();
  else window.addEventListener('load', startSlideshow, { once: true });
}
