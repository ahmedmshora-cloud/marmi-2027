// <marmi-edition n="18"></marmi-edition>: the edition of the festival as something reached. One golden feather lights for every edition while the number climbs, and the last one opens the celebration. A tap plays it again.
// The same file serves marmi.live and its control page. It needs nothing else: put it in a square place, and it fills it with the page's own font.
const START = 450, CLIMB = 3000, END = START + CLIMB, calmly = matchMedia('(prefers-reduced-motion: reduce)');
let began = null; // Pages are drawn anew while it plays, and a new drawing goes on from the same moment.
const css = `:host{display:block;container-type:inline-size;width:100%;aspect-ratio:1;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:50%}:host(:focus-visible){outline:3px solid #ffdf9c;outline-offset:2px}
svg{display:block;width:100%;height:100%;overflow:visible;font-family:inherit}text{text-anchor:middle;direction:rtl}.halo,.ring,.spark,.pop{transform-box:view-box;transform-origin:200px 200px}
.dim{fill:#ffdf9c;opacity:.16}.lit{animation:lit .55s cubic-bezier(.2,1.7,.4,1) calc(var(--d) + var(--at)) backwards}.tip{transform-origin:0 0}
.wave{fill:#fff;opacity:0;animation:wave 6s linear calc(var(--w) + var(--at)) 3}
.halo{animation:halo .9s ease-out calc(${END}ms + var(--at)) backwards}.ring{fill:none;stroke:#ffdf9c;stroke-width:5;opacity:0;animation:ring 1.3s ease-out calc(${END}ms + var(--at))}.ring+.ring{animation-delay:calc(${END + 220}ms + var(--at))}
.spark{fill:#ffdf9c;opacity:0;animation:spark 1.5s cubic-bezier(.1,.7,.3,1) calc(${END}ms + var(--d) + var(--at))}
.no{font-weight:900;font-size:150px;letter-spacing:-4px;fill:url(#num);direction:ltr}.pop{animation:pop .8s cubic-bezier(.2,1.8,.4,1) calc(${END}ms + var(--at))}.word{font-weight:700;font-size:33px;fill:#ffdf9c}.last{font-weight:700;font-size:19px;fill:#f6dfb4;animation:rise .7s ease-out calc(${END + 350}ms + var(--at)) backwards}
@keyframes lit{from{opacity:0;transform:scale(.2)}}@keyframes wave{0%{opacity:0}3%{opacity:.75}12%,100%{opacity:0}}@keyframes halo{0%{opacity:0;transform:scale(.6)}40%{opacity:1;transform:scale(1.12)}}@keyframes ring{0%{opacity:.95;transform:scale(.7)}100%{opacity:0;transform:scale(1.55)}}@keyframes pop{0%{transform:scale(.7)}45%{transform:scale(1.28)}}@keyframes rise{from{opacity:0}}@keyframes spark{0%{opacity:1;transform:rotate(var(--r)) translateY(0)}70%{opacity:1}100%{opacity:0;transform:rotate(var(--r)) translateY(var(--y))}}
@container(max-width:210px){.last{display:none}.no{font-size:164px;transform:translateY(12px)}.word{font-size:38px}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
const FEATHER = 'M0 6C-5 0-13-9-14-22L-10-20C-14-29-13-37-9-43C-5-50 2-55 9-58C14-49 16-40 14-30L10-29L13-25C12-13 7-4 0 6Z';
class Edition extends HTMLElement {
  connectedCallback() {
    began ??= performance.now(); this.n = +this.getAttribute('n') || 18; this.tabIndex = 0; this.setAttribute('role', 'button'); this.setAttribute('aria-label', `النسخة ${this.n}، إعادة العرض`);
    if (!this.shadowRoot) { this.attachShadow({ mode: 'open' }); const again = () => { began = performance.now() - START; this.draw(); }; this.addEventListener('click', again); this.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); again(); } }); }
    this.draw();
  }
  disconnectedCallback() { cancelAnimationFrame(this.frame); }
  // The first ones come quickly and the last ones slowly, so the eye waits for the last.
  when(i) { return START + CLIMB * (i / this.n) ** 1.6; }
  draw() {
    const { n } = this, turn = 360 / n, each = f => Array.from({ length: n }, (_, i) => f(i)).join(''), quill = (i, inner) => `<g transform="rotate(${i * turn} 200 200) translate(200 60)">${inner}</g>`;
    this.style.setProperty('--at', `${Math.round(began - performance.now())}ms`);
    this.shadowRoot.innerHTML = `<style>${css}</style><svg viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="sun" cx=".5" cy=".3" r=".75"><stop stop-color="#c13a63"/><stop offset=".62" stop-color="#8a1538"/><stop offset="1" stop-color="#6d1030"/></radialGradient><radialGradient id="glow"><stop offset=".62" stop-color="#ffd97a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></radialGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0c4"/><stop offset=".45" stop-color="#e9bd62"/><stop offset="1" stop-color="#a87420"/></linearGradient><linearGradient id="num" x1="0" y1="0" x2="0" y2="1"><stop offset=".28" stop-color="#fff"/><stop offset=".6" stop-color="#ffe6b0"/><stop offset="1" stop-color="#d9ac55"/></linearGradient></defs>
      <circle class="halo" cx="200" cy="200" r="200" fill="url(#glow)"/><circle class="ring" cx="200" cy="200" r="150"/><circle class="ring" cx="200" cy="200" r="150"/>
      ${each(i => quill(i, `<path class="tip dim" d="${FEATHER}"/><g class="tip lit" style="--d:${Math.round(this.when(i + 1))}ms"><path d="${FEATHER}" fill="url(#gold)"/><path d="M0 10C-3-10-1-32 6-51" fill="none" stroke="#7a4d10" stroke-width="1.8" stroke-linecap="round"/><path d="M-2-12L-10-18M-2-22L-10-30M0-33L-7-41M-1-16L9-21M0-26L10-33M2-37L10-44" fill="none" stroke="#7a4d10" stroke-opacity=".55" stroke-width="1.1"/></g><path class="tip wave" style="--w:${END + 1600 + i * 70}ms" d="${FEATHER}"/>`))}
      <circle cx="200" cy="200" r="141" fill="url(#sun)" stroke="#d9ac55" stroke-width="4"/><circle cx="200" cy="200" r="132" fill="none" stroke="#d9ac55" stroke-opacity=".4" stroke-width="1.5"/>
      ${each(i => `<circle class="spark" cx="200" cy="66" r="${4 + i % 3 * 1.6}" style="--r:${i * turn + turn / 2}deg;--y:-${70 + i % 4 * 26}px;--d:${i % 5 * 45}ms"/>`)}
      <text class="word" x="200" y="128">النسخة</text><g class="pop"><text class="no" x="196" y="251">${n}</text></g><text class="last" x="200" y="293">${n} ريشة، ${n} نسخة</text></svg>`;
    const no = this.shadowRoot.querySelector('.no'), step = () => { const t = performance.now() - began; let k = 0; while (k < n && t >= this.when(k + 1)) k++; const s = String(calmly.matches ? n : Math.max(1, k)); if (no.textContent !== s) no.textContent = s; if (+s < n) this.frame = requestAnimationFrame(step); };
    cancelAnimationFrame(this.frame); step();
  }
}
customElements.define('marmi-edition', Edition);
