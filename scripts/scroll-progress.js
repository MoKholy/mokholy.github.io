// A thin bar along the top of the window that fills up as you scroll toward
// the end of the page. Styled in /static/extras.css (.scroll-progress).
// It stays hidden on pages too short to scroll.

const bar = document.createElement('div');
bar.className = 'scroll-progress';
bar.setAttribute('aria-hidden', 'true');
bar.innerHTML = '<span></span>';
document.body.append(bar);
const fill = bar.firstElementChild;

let queued = false;
const update = () => {
  queued = false;
  const root = document.documentElement;
  const max = root.scrollHeight - innerHeight;
  bar.hidden = max < 40;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  fill.style.transform = `scaleX(${p})`;
};
const queue = () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(update);
  }
};

addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue, { passive: true });
// the page can grow after load (fonts, images, embeds)
if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
update();
