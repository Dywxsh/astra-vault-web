(() => {
 const languages = document.querySelectorAll('.switch a');
 const dock = document.querySelector('.dock');
 const localize = () => languages.forEach(link => {link.hash = location.hash});
 languages.forEach(link => {
   if (link.hasAttribute('aria-current')) link.addEventListener('click', event => {
     if (!event.ctrlKey && !event.metaKey && !event.shiftKey) event.preventDefault();
   });
 });
 localize();
 window.addEventListener('hashchange',localize);
 const features = document.getElementById('fitur');
 const install = document.getElementById('instalasi');
 let last = Math.max(0,scrollY);
 const narrow = matchMedia('(max-width: 600px)');
 let hideTimer;
 function reveal(show) {
   clearTimeout(hideTimer);
   if (show && narrow.matches) {
     hideTimer = setTimeout(() => {
       if (!dock.matches(':hover, :focus-within')) reveal(false);
     }, 1800);
   }
   dock.classList.toggle('show', show);
   dock.inert = !show;
 }
 window.addEventListener('scroll', () => {
   const y = Math.max(0, Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
   const inRange = features && install &&
     features.getBoundingClientRect().top < innerHeight - 84 &&
     install.getBoundingClientRect().bottom > (document.querySelector('.site-header')?.offsetHeight || 0);
   if (y < 32 || !inRange) reveal(false);
   else if (Math.abs(y-last) >= 5) reveal(y > last);
   else return;
   last = y;
 }, {passive:true});
 document.querySelectorAll('.questions details').forEach(row=>{
   row.addEventListener('toggle',()=>{
     if(row.open) document.querySelectorAll('.questions details[open]').forEach(other=>{
       if(other !== row) other.open=false;
     });
   });
 });
})();

// Animate on first entry only. Text remains readable without JavaScript.
(() => {
  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  const observer = new IntersectionObserver(entries => {
    let step = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      if (motion.matches || entry.boundingClientRect.top < 0 ||
          el.matches(':focus-within, :target')) continue;
      const effect = el.animate([
        {opacity: 0, transform: 'translateY(18px)'},
        {opacity: 1, transform: 'translateY(0)'}
      ], {
        duration: 520, delay: Math.min(step++, 3) * 65,
        easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'backwards'
      });
      const finish = () => effect.cancel();
      el.addEventListener('focusin', finish, {once:true});
      effect.finished.then(() => el.removeEventListener('focusin', finish), () => {});
    }
  });
  const items = document.querySelectorAll('#fitur > h2, #fitur .features > article, #instalasi .install-download');
  for (const item of items) {
    if (item.getBoundingClientRect().top >= window.innerHeight) observer.observe(item);
  }
  motion.addEventListener?.('change', () => observer.disconnect(), {once:true});
})();
