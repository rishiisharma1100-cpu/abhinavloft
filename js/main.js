/* Abhinavloft · cropped puffer hero.
   Every variant (name, photo, page colours, ink, swatch, price) lives here.
   Changing the index turns the ring and melts the page into the jacket colour.
*/
const VARIANTS = [
  { name: "Ember", img: "img/ember.webp", a: "#f27a1a", b: "#b8430a", ink: "#fff8f2", sw: "#e8791e", price: 4499, was: 5999 },
  { name: "Graphite", img: "img/graphite.webp", a: "#3b3a3c", b: "#141315", ink: "#fff8f2", sw: "#8a898c", price: 4499, was: 5999 },
  { name: "Glacier", img: "img/glacier.webp", a: "#d9dee4", b: "#98a1ab", ink: "#1d2229", sw: "#c7d2da", price: 4499, was: 5999 },
  { name: "Ruby", img: "img/ruby.webp", a: "#d82a33", b: "#7d0b14", ink: "#fff8f2", sw: "#c4232c", price: 4499, was: 5999 },
  { name: "Rosewood", img: "img/rosewood.webp", a: "#c98b8f", b: "#8b5157", ink: "#fff8f2", sw: "#b07076", price: 4499, was: 5999 }
];

(function () {
  "use strict";

  const N = VARIANTS.length;
  const STEP = 360 / N;           // 72° per jacket on the ring
  const CYCLE = 5000;             // auto-play every 5 s
  const TURN = 1000;              // ring turns in ~1 s
  const BASES = [0, -72, -144, 144, 72]; // front, back left (next), back, back, back right (previous)

  const ROOT = document.documentElement;
  const STAGE = document.getElementById('stage');
  const ORBIT = document.getElementById('orbit');

  const EL = {
    price: document.getElementById('price'),
    was: document.getElementById('was'),
    save: document.getElementById('save'),
    colourName: document.getElementById('colourName'),
    countName: document.getElementById('countName'),
    countNow: document.getElementById('countNow'),
    countAll: document.getElementById('countAll'),
    timebar: document.getElementById('timebar'),
    sizes: document.getElementById('sizes'),
    swatches: document.getElementById('swatches'),
    prev: document.getElementById('prev'),
    nextBtn: document.getElementById('nextBtn')
  };

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LARGE = window.matchMedia('(min-width: 1600px)');

  let current = 0;
  let rot = 0;
  let targetRot = 0;
  let animating = false;
  let animStart = 0;
  let animFrom = 0;
  let cycleStart = performance.now();
  let running = true;
  let hidden = false;
  let rafId = 0;
  let ringRad = 0;
  const ORBS = [];

  function lerp(a, b, t) { return a + (b - a) * t; }

  // cubic-bezier(.22, 1, .36, 1): solve x(t) = x, return y(t)
  function bezier(x, p1x, p1y, p2x, p2y) {
    let t = x;
    for (let i = 0; i < 10; i++) {
      const omt = 1 - t;
      const xt = 3 * omt * omt * t * p1x + 3 * omt * t * t * p2x + t * t * t;
      const dx = 3 * omt * (p1x - t * (2 * p1x - p2x - t)) + 3 * t * t;
      if (Math.abs(dx) < 1e-6) break;
      t -= (xt - x) / dx;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
    }
    const omt = 1 - t;
    return 3 * omt * omt * t * p1y + 3 * omt * t * t * p2y + t * t * t;
  }

  function ease(t) { return bezier(t, 0.22, 1, 0.36, 1); }

  function savePct(price, was) {
    return Math.max(0, Math.round((1 - price / was) * 100));
  }

  function inr(n) { return '₹' + n.toLocaleString('en-IN'); }

  function pad2(n) { return String(n).padStart(2, '0'); }

  // ring radius matches .orb width: min(92% of product column, 480 / 620 px)
  function ringSize() {
    const product = document.querySelector('.product');
    const col = product ? product.clientWidth : 0;
    const maxD = LARGE.matches ? 620 : 480;
    const d = Math.min(Math.max(col * 0.92, 200), maxD);
    ROOT.style.setProperty('--orb-d', d + 'px');
    ringRad = d / 2;
    placeOrbs(rot);
  }

  function buildOrbit() {
    VARIANTS.forEach((v, i) => {
      const orb = document.createElement('div');
      orb.className = 'orb';
      orb.style.setProperty('--base', BASES[i] + 'deg');
      const inner = document.createElement('div');
      inner.className = 'orb-in';
      const img = document.createElement('img');
      img.className = 'jacket';
      img.src = v.img;
      img.alt = v.name;
      img.loading = i === 0 ? 'eager' : 'lazy';
      img.decoding = 'async';
      inner.appendChild(img);
      orb.appendChild(inner);
      ORBIT.appendChild(orb);
      ORBS.push(orb);
    });
  }

  // place every jacket on the turning ring; scale / depth follow the angle
  function placeOrbs(atRot) {
    for (let i = 0; i < N; i++) {
      const orb = ORBS[i];
      const base = BASES[i];
      let net = base + atRot;
      let a = Math.abs(net % 360);
      if (a > 180) a = 360 - a;

      let s, op, br, y;
      if (a <= 72) {
        const t = a / 72;
        s = lerp(1, 0.62, t);
        op = lerp(1, 0.70, t);
        br = lerp(1, 0.78, t);
        y = lerp(0, 14, t);
      } else {
        const t = (a - 72) / 72;
        s = lerp(0.62, 0.35, t);
        op = lerp(0.70, 0.10, t);
        br = lerp(0.78, 0.50, t);
        y = lerp(14, 24, t);
      }

      orb.style.transform = `rotateY(${base}deg) translateZ(${ringRad}px) translateY(${y}px) scale(${s})`;
      orb.style.opacity = op;
      orb.style.zIndex = s > 0.9 ? 10 : s > 0.5 ? 5 : 1;

      const img = orb.querySelector('img');
      img.style.filter = `drop-shadow(0 30px 40px rgba(0,0,0,.28)) brightness(${br})`;
    }
  }

  // melt page colours and update every price / text / swatch
  function applyVariant(v) {
    ROOT.style.setProperty('--bg-a', v.a);
    ROOT.style.setProperty('--bg-b', v.b);
    ROOT.style.setProperty('--ink', v.ink);
    ROOT.style.setProperty('--sw', v.sw);

    EL.price.textContent = inr(v.price);
    EL.was.textContent = inr(v.was);
    EL.save.textContent = 'Save ' + savePct(v.price, v.was) + '%';

    EL.colourName.textContent = v.name;
    EL.countName.textContent = v.name;
    EL.countNow.textContent = pad2(current + 1);
    EL.countAll.textContent = pad2(N);

    refreshSwatches();
  }

  function buildSwatches() {
    const wrap = EL.swatches;
    VARIANTS.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-checked', 'false');
      b.style.setProperty('--sw', v.sw);
      b.setAttribute('aria-label', v.name);
      b.addEventListener('click', () => goTo(i));
      wrap.appendChild(b);
    });
    refreshSwatches();
  }

  function refreshSwatches() {
    for (let i = 0; i < N; i++) {
      EL.swatches.children[i].setAttribute('aria-checked', i === current ? 'true' : 'false');
    }
  }

  function goTo(index) {
    index = ((index % N) + N) % N;
    if (index === current && !animating) return;
    current = index;
    targetRot = current * STEP;
    animFrom = rot;
    animStart = performance.now();
    animating = true;
    cycleStart = performance.now();
    applyVariant(VARIANTS[current]);
    if (REDUCED) {
      rot = targetRot;
      animating = false;
      ORBIT.style.setProperty('--rot', rot + 'deg');
      placeOrbs(rot);
    }
  }

  function nextColour() { goTo(current + 1); }
  function prevColour() { goTo(current - 1); }

  function tick(now) {
    if (animating) {
      let t = (now - animStart) / TURN;
      if (t > 1) t = 1;
      const e = ease(t);
      rot = animFrom + (targetRot - animFrom) * e;
      ORBIT.style.setProperty('--rot', rot + 'deg');
      placeOrbs(rot);
      if (t >= 1) {
        animating = false;
        rot = targetRot;
        placeOrbs(rot);
      }
    }

    const prog = Math.min((now - cycleStart) / CYCLE, 1);
    EL.timebar.style.transform = `scaleX(${prog})`;

    if (prog >= 1 && running && !hidden && !animating) {
      nextColour();
    }

    rafId = requestAnimationFrame(tick);
  }

  function initSizes() {
    EL.sizes.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') {
        for (const b of EL.sizes.children) b.setAttribute('aria-pressed', 'false');
        e.target.setAttribute('aria-pressed', 'true');
      }
    });
  }

  function initNav() {
    EL.prev.addEventListener('click', prevColour);
    EL.nextBtn.addEventListener('click', nextColour);
  }

  function initAutoplay() {
    STAGE.addEventListener('pointerenter', () => { running = false; });
    STAGE.addEventListener('pointerleave', () => { running = true; cycleStart = performance.now(); });
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden;
      if (!hidden) { running = true; cycleStart = performance.now(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); nextColour(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prevColour(); }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildOrbit();
    buildSwatches();
    initSizes();
    initNav();
    initAutoplay();
    ringSize();
    applyVariant(VARIANTS[0]);
    placeOrbs(0);
    ORBIT.style.setProperty('--rot', '0deg');
    rafId = requestAnimationFrame(tick);
  });

  let resizeId;
  window.addEventListener('resize', () => {
    clearTimeout(resizeId);
    resizeId = setTimeout(ringSize, 150);
  });
})();
