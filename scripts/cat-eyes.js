// The homepage cat's eyes follow the cursor.
// Only the white highlights move (they're clipped to the dark eye), so the
// eyes themselves stay put and it reads as the cat glancing around.

const svg = document.querySelector('[data-scratch-cat] [data-cat-svg]');
const glints = [...(svg?.querySelectorAll('.eye-glint') ?? [])];

if (svg && glints.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const EYE_CX = 120; // midpoint between the two eyes, in SVG units
  const EYE_CY = 100;
  const MAX_X = 4.5; // how far the highlights can travel inside the eye
  const MAX_Y = 5;

  let pointer = null;
  const cur = { x: 0, y: 0 };
  let raf = 0;
  let last = 0;

  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let tx = 0;
    let ty = 0;
    const ctm = svg.getScreenCTM();
    if (pointer && ctm) {
      const p = new DOMPoint(pointer.x, pointer.y).matrixTransform(ctm.inverse());
      const dx = p.x - EYE_CX;
      const dy = p.y - EYE_CY;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160); // looks straight ahead when you're right on it
      tx = (dx / d) * k * MAX_X;
      ty = (dy / d) * k * MAX_Y;
    }
    cur.x += (tx - cur.x) * Math.min(1, dt * 14);
    cur.y += (ty - cur.y) * Math.min(1, dt * 14);
    const t = `translate(${cur.x.toFixed(2)} ${cur.y.toFixed(2)})`;
    glints.forEach((g) => g.setAttribute('transform', t));
    raf = Math.abs(tx - cur.x) < 0.02 && Math.abs(ty - cur.y) < 0.02 ? 0 : requestAnimationFrame(frame);
  };

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const onPointer = (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  };

  addEventListener('pointermove', onPointer, { passive: true });
  addEventListener('pointerdown', onPointer, { passive: true });
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) {
      pointer = null; // cursor left the window: look back at the visitor
      wake();
    }
  });
  addEventListener('blur', () => {
    pointer = null;
    wake();
  });
}
