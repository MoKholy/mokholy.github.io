// Petting the homepage cat.
// Stroke the top of its head (or its ears) with the mouse, without clicking,
// and it purrs: happy ^ ^ eyes, a little vibration and floating hearts.
// Clicking and dragging is still scratching (handled by the inline script).

const figure = document.querySelector('[data-scratch-cat]');
const stage = figure?.querySelector('[data-cat-stage]');
const svg = figure?.querySelector('[data-cat-svg]');
const label = figure?.querySelector('[data-cat-label]');
const live = figure?.querySelector('[data-cat-live]');
const hearts = figure?.querySelector('[data-tufts]');

if (figure && stage && svg && label) {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isRobot = () => figure.dataset.skin === 'robot';

  // "Top of the head" in SVG units: the upper part of the head + the ears.
  const inPetZone = (x, y) => {
    const head = ((x - 120) / 66) ** 2 + ((y - 102) / 52) ** 2 <= 1 && y < 92;
    const ears = y >= 22 && y < 82 && (x < 112 || x > 128) && Math.abs(x - 120) < 58;
    return head || ears;
  };

  const PET_NEEDED = 130; // SVG units of stroking before it starts purring
  let pet = 0; // accumulated stroking, decays over time
  let lastPt = null;
  let lastT = 0;
  let purring = false;
  let stopTimer = 0;
  let heartTimer = 0;
  let savedLabel = '';

  const toSvg = (cx, cy) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const spawnHeart = () => {
    if (!hearts || reduced()) return;
    const r = stage.getBoundingClientRect();
    const h = document.createElement('span');
    h.className = 'pet-heart';
    h.textContent = '♥';
    // start somewhere above the head, drift up and sideways
    h.style.left = `${r.width * (0.3 + Math.random() * 0.4)}px`;
    h.style.top = `${r.height * 0.12}px`;
    h.style.fontSize = `${14 + Math.random() * 10}px`;
    hearts.appendChild(h);
    const dx = (Math.random() - 0.5) * 60;
    h.animate(
      [
        { transform: 'translate(-50%, 0) scale(.4)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.4}px), -18px) scale(1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${dx}px), -70px) scale(.9)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 400, easing: 'cubic-bezier(.3,.7,.4,1)' },
    ).onfinish = () => h.remove();
  };

  const startPurr = () => {
    if (purring || figure.dataset.state !== 'idle') return;
    purring = true;
    figure.dataset.mood = 'purr';
    savedLabel = label.textContent;
    label.textContent = isRobot() ? 'purr.exe running…' : 'Purrr…';
    if (live) live.textContent = 'The cat purrs happily.';
    spawnHeart();
    heartTimer = window.setInterval(spawnHeart, 320);
  };

  const stopPurr = () => {
    if (!purring) return;
    purring = false;
    clearInterval(heartTimer);
    delete figure.dataset.mood;
    // only restore the label if a scratch hasn't taken it over meanwhile
    if (figure.dataset.state === 'idle') label.textContent = savedLabel || 'Scratch me!';
    pet = 0;
  };

  // keep purring while the petting continues; stop ~1.6s after it ends
  const keepPurring = () => {
    clearTimeout(stopTimer);
    stopTimer = window.setTimeout(stopPurr, 1600);
  };

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons !== 0) {
      lastPt = null;
      return;
    }
    const p = toSvg(e.clientX, e.clientY);
    const now = performance.now();
    if (!p || !inPetZone(p.x, p.y) || figure.dataset.state !== 'idle') {
      lastPt = null;
      return;
    }
    // decay old petting so a single slow pass doesn't count
    pet *= Math.exp(-(now - lastT) / 900);
    if (lastPt) pet += Math.hypot(p.x - lastPt.x, p.y - lastPt.y);
    lastPt = p;
    lastT = now;
    if (pet >= PET_NEEDED) startPurr();
    if (purring) keepPurring();
  });

  stage.addEventListener('pointerleave', () => {
    lastPt = null;
  });

  // scratching (pressing down) interrupts the purring
  stage.addEventListener('pointerdown', () => {
    clearTimeout(stopTimer);
    stopPurr();
  });
}
