// One address for everybody: names kept on a phone belong to the address they were kept under.
if (location.hostname === 'www.marmi.live') location.replace('https://marmi.live' + location.pathname + location.search);
// Opened from its icon on a phone: the mark of the festival for a moment, over the page that is already loading. Once for each opening.
(() => {
  if (!(navigator.standalone || matchMedia('(display-mode: standalone)').matches) || sessionStorage.getItem('opened') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('readystatechange', () => {
    if (!document.body || document.querySelector('.splash')) return; sessionStorage.setItem('opened', '1');
    const s = document.createElement('div'); s.className = 'splash'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><img src="/shield.png" alt="">'; document.body.append(s); setTimeout(() => s.remove(), 1500);
  });
})();
