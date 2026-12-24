const header = document.querySelector('.site-header');
const navLinks = [...header.querySelectorAll('nav a[href^="#"]')];
const sections = navLinks.map((link) => document.getElementById(link.hash.slice(1)));
const page = document.documentElement;
if (location.hash === '#hubungi') location.replace((document.documentElement.lang === 'en' ? 'hubungi-en.html' : 'hubungi.html'));

let pendingFrame = 0;
let activeLink;

function updateScrollState() {
  pendingFrame = 0;
  const maxScroll = page.scrollHeight - page.clientHeight;
  const scrollTop = Math.max(0, window.scrollY);
  const progress = maxScroll > 0 ? Math.min(1, scrollTop / maxScroll) : 0;
  header.style.setProperty('--reading-progress', progress * 100 + '%');

  const visibleTop = Math.max(header.getBoundingClientRect().bottom + 24, page.clientHeight * .3);
  let activeIndex = sections.findLastIndex((section) => section.getClientRects().length > 0 && section.getBoundingClientRect().top <= visibleTop);
  if (navLinks[activeIndex]?.hash !== "#pengembang" && document.querySelector("#backup").getBoundingClientRect().top <= visibleTop) activeIndex = -1;
  const nextLink = navLinks[activeIndex];
  if (nextLink === activeLink) return;

  activeLink?.removeAttribute('aria-current');
  nextLink?.setAttribute('aria-current', 'location');
  activeLink = nextLink;
}

function queueScrollUpdate() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateScrollState);
}

window.addEventListener('scroll', queueScrollUpdate, { passive: true });
window.addEventListener('resize', queueScrollUpdate);
window.addEventListener('pageshow', queueScrollUpdate);
updateScrollState();
