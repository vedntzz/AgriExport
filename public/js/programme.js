// Beside the session list there is always one open session, so its panel is never empty.
const sideBySide = window.matchMedia('(min-width: 901px)');

document.querySelectorAll('.session > summary').forEach((summary) => summary.addEventListener('click', (event) => {
  if (sideBySide.matches && summary.parentElement.open) event.preventDefault();
}));
