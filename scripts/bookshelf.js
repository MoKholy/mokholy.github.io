// Rabbit Holes: turns the Reading list into an animated bookshelf.
//
// The book list in the HTML stays the source of truth (and is what visitors
// see without JavaScript). Each <li> can set its spine with data attributes:
//   data-spine="#4a3326"      spine colour
//   data-spine-ink="#e8c77a"  title colour on the spine
//   data-spine-h="168"        spine height in px (optional, default 160)
//   data-spine-w="42"         spine width in px (optional, default 40)
// Clicking a spine pulls the book out and shows its list entry (cover,
// author, note, link) under the shelf. Styles: /static/bookshelf.css

const list = document.querySelector('[data-bookshelf]');

if (list) {
  const items = [...list.querySelectorAll(':scope > li')];

  const shelf = document.createElement('div');
  shelf.className = 'bs';
  const row = document.createElement('div');
  row.className = 'bs-row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Bookshelf. Choose a book to see what it is about.');
  const plank = document.createElement('div');
  plank.className = 'bs-plank';
  plank.setAttribute('aria-hidden', 'true');
  shelf.append(row, plank);

  const books = items.map((li, i) => {
    const title = (li.querySelector('.rh-title a')?.firstChild?.textContent || li.textContent).trim();
    if (!li.id) li.id = `book-${i + 1}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bs-book';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-controls', li.id);
    b.style.setProperty('--i', String(i));
    if (li.dataset.spine) b.style.setProperty('--spine', li.dataset.spine);
    if (li.dataset.spineInk) b.style.setProperty('--spine-ink', li.dataset.spineInk);
    if (li.dataset.spineH) b.style.setProperty('--spine-h', `${parseInt(li.dataset.spineH, 10)}px`);
    if (li.dataset.spineW) b.style.setProperty('--spine-w', `${parseInt(li.dataset.spineW, 10)}px`);
    const label = document.createElement('span');
    label.className = 'bs-spine-title';
    label.textContent = title;
    b.append(label);
    b.addEventListener('click', () => select(b.getAttribute('aria-pressed') === 'true' ? -1 : i));
    row.append(b);
    return b;
  });

  // shelf decorations: a bookend, the site's robot cat, and a little plant
  row.insertAdjacentHTML(
    'beforeend',
    `<span class="bs-bookend" aria-hidden="true"></span>
     <span class="bs-gap" aria-hidden="true"></span>
     <svg class="bs-cat" viewBox="0 0 90 100" aria-hidden="true" focusable="false">
       <g class="bs-cat-tail"><path d="M60 90 C 84 88, 86 62, 74 52"/></g>
       <path class="bs-cat-body" d="M27 93 C 21 71, 30 53, 45 53 C 60 53, 69 71, 63 93 Z"/>
       <path class="bs-cat-seam" d="M45 62 V 88"/>
       <ellipse class="bs-cat-paw" cx="37" cy="93" rx="7" ry="4"/>
       <ellipse class="bs-cat-paw" cx="53" cy="93" rx="7" ry="4"/>
       <g class="bs-cat-head">
         <path class="bs-cat-antenna" d="M45 18 V 9"/>
         <circle class="bs-cat-bulb" cx="45" cy="7" r="3.2"/>
         <path class="bs-cat-ear" d="M24 36 L 21 12 L 39 25 Z"/>
         <path class="bs-cat-ear" d="M66 36 L 69 12 L 51 25 Z"/>
         <ellipse class="bs-cat-face" cx="45" cy="37" rx="25" ry="19"/>
         <rect class="bs-cat-visor" x="29" y="30" width="32" height="13" rx="6.5"/>
         <g class="bs-cat-eyes"><circle cx="38" cy="36.5" r="2.7"/><circle cx="52" cy="36.5" r="2.7"/></g>
       </g>
     </svg>
     <span class="bs-plant" aria-hidden="true"><span class="bs-leaf bs-leaf-1"></span><span class="bs-leaf bs-leaf-2"></span><span class="bs-leaf bs-leaf-3"></span><span class="bs-pot"></span></span>`,
  );

  const hint = document.createElement('li');
  hint.className = 'bs-hint';
  hint.textContent = 'Pull a book off the shelf to see what it’s about.';

  list.classList.add('bs-detail');
  list.before(shelf);
  list.prepend(hint);
  items.forEach((li) => (li.hidden = true));

  function select(i) {
    books.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    items.forEach((li, j) => {
      li.hidden = j !== i;
      li.classList.toggle('bs-open', j === i);
    });
    hint.hidden = i >= 0;
  }
}
