const vault = document.querySelector('.vault');
const collection = vault.querySelector('.collection');
const choices = [...vault.querySelectorAll('.choices button')];
const mediaCards = [...vault.querySelectorAll('.slides li')];
const slides = vault.querySelector('.slides');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;

function choose(index) {
  const next = (index + choices.length) % choices.length;
  if (next === active) return;
  const direction = index > active ? 1 : -1;
  active = next;
  choices.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === active));
    mediaCards[i].hidden = i !== active;
  });
  if (!reduced.matches) mediaCards[active].animate?.([
    {opacity:.25, transform:'translateX(' + direction * 24 + 'px)'},
    {opacity:1, transform:'translateX(0)'}
  ], {duration:320, easing:'ease-out'});
}
choices.forEach((button, i) => {
  button.onclick = () => choose(i);
  button.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    choose(i + (e.key === 'ArrowRight' ? 1 : -1));
    choices[active].focus();
  };
});
let start;
slides.ontouchstart = e => {start = e.touches.length === 1 ? e.touches[0] : null};
slides.ontouchcancel = () => {start = null};
slides.addEventListener('touchend', e => {
  if (!start) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.4) {
    if (e.cancelable) e.preventDefault();
    choose(active + (dx < 0 ? 1 : -1));
  }
}, {passive:false});

const keypad = vault.querySelector('.keypad');
const secure = vault.querySelector('.secure');
const feedback = vault.querySelector('.feedback');
const dots = [...keypad.querySelectorAll('i')];
const english = document.documentElement.lang === 'en';
function resetTilt() {
  vault.style.removeProperty('--rx');
  vault.style.removeProperty('--ry');
}
vault.onpointermove = e => {
  if (e.pointerType !== 'mouse' || reduced.matches || collection.hidden) return;
  const rect = vault.getBoundingClientRect();
  vault.style.setProperty('--rx', (0.5-(e.clientY-rect.top)/rect.height)*5+'deg');
  vault.style.setProperty('--ry', ((e.clientX-rect.left)/rect.width-0.5)*6+'deg');
};
vault.onpointerleave = resetTilt;
const matches = [];
function paintDots() {dots.forEach((dot,i)=>dot.classList.toggle('on', i<matches.length))}
secure.onclick = () => {
  resetTilt();
  collection.hidden = true;
  keypad.hidden = false;
  matches.length = 0;
  feedback.textContent = '';
  paintDots();
  keypad.querySelector('button').focus({preventScroll:true});
};
function enterKey(key) {
  if (keypad.hidden || keypad.classList.contains('success')) return;
  feedback.textContent = '';
  if (key === 'C') matches.length = 0;
  else if (key === '⌫') matches.pop();
  else if (/^[0-9]$/.test(key)) matches.push(key === '1234'[matches.length]);
  paintDots();
  if (matches.length !== 4) return;
  const valid = matches.every(Boolean);
  matches.length = 0;
  if (!valid) {
    paintDots();
    feedback.textContent = english ? 'Try the demo PIN 1234.' : 'Coba lagi dengan PIN demo 1234.';
    return;
  }
  keypad.classList.add('success');
  feedback.textContent = english ? 'Vault unlocked' : 'Brankas terbuka';
  setTimeout(() => {
    const focused = keypad.contains(document.activeElement);
    keypad.hidden = true;
    keypad.classList.remove('success');
    collection.hidden = false;
    if (!reduced.matches) collection.animate?.([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:340});
    if (focused) choices[active].focus({preventScroll:true});
  }, reduced.matches ? 0 : 450);
}
keypad.querySelectorAll('button').forEach(button => {
  button.onclick = () => enterKey(button.textContent);
});
keypad.onkeydown = e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Delete') {
    e.preventDefault();
    enterKey(e.key === 'Backspace' ? '⌫' : e.key === 'Delete' ? 'C' : e.key);
  }
};
const viewer = document.querySelector('.media-viewer');
const viewerContent = viewer.querySelector('.viewer-content');
const viewerTitle = viewer.querySelector('h2');
const comicPages = document.querySelector('#comic-pages');

for (const card of mediaCards) {
  card.querySelector('button').addEventListener('click', () => {
    const kind = card.dataset.media;
    viewerTitle.textContent = card.querySelector('span').textContent;
    viewerContent.classList.toggle('comic-strip', kind === 'komik');

    if (kind === 'komik') {
      viewerContent.replaceChildren(comicPages.content.cloneNode(true));
      viewer.showModal();
      viewerContent.scrollTop = 0;
      return;
    }

    const media = document.createElement(kind === 'video' ? 'video' : 'img');
    if (kind === 'video') {
      media.src = 'bunga.mp4';
      media.controls = true;
      media.poster = "bunga.webp";
      media.setAttribute("aria-label", document.documentElement.lang === 'en' ? 'Flower in bloom without audio' : 'Bunga mekar tanpa suara');
      media.playsInline = true;
    } else {
      media.src = 'bima-sakti.webp';
      media.alt = (document.documentElement.lang === 'en' ? 'Gas clouds and stars in the center of the Milky Way' : 'Awan gas dan bintang di pusat Bima Sakti');
    }
    viewerContent.replaceChildren(media);
    viewer.showModal();
    if (kind === "video") media.play().catch(() => {});
  });
}
viewer.addEventListener('close', () => viewerContent.replaceChildren());
