const DAY = 24 * 60 * 60 * 1000;

// Counts calendar days in India, where the event takes place.
function daysUntil(eventDay, now) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  return Math.round((Date.parse(eventDay) - Date.parse(today)) / DAY);
}

const countdown = document.querySelector('.footer-countdown');
const days = daysUntil(countdown.dataset.eventDay, new Date());
if (days > 0) {
  countdown.textContent = days === 1 ? '1 day to go' : `${days} days to go`;
  countdown.hidden = false;
}
