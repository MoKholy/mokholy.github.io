// Rabbit Holes: turns the Reading list into an animated bookshelf.
//
// The book list in the HTML stays the source of truth (and is what visitors
// see without JavaScript). Each <li> can set its spine with data attributes:
//   data-spine="#4a3326"      spine colour
//   data-spine-ink="#e8c77a"  title colour on the spine
//   data-spine-h="168"        spine height in px (optional, default 160)
//   data-spine-w="42"         spine width in px (optional, default 40)
// Clicking a spine pulls the book out and shows its list entry (cover,
// author, note, link) under the shelf. The "+" after the bookend opens a
// form for suggesting a book, which goes to the same Google Sheet as the
// Listening Room (see ./sheet.js). Styles: /static/bookshelf.css

import { SHEET_URL, EMAIL, sendToSheet } from './sheet.js';

const list = document.querySelector('[data-bookshelf]');

if (list) {
  const items = [...list.querySelectorAll(':scope > li')];

  const shelf = document.createElement('div');
  shelf.className = 'bs';
  const row = document.createElement('div');
  row.className = 'bs-row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Bookshelf. Choose a book to see what it is about, or suggest one.');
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
    row.append(b);
    return b;
  });

  // the bookend, then the "+" for suggesting a book
  row.insertAdjacentHTML('beforeend', '<span class="bs-bookend" aria-hidden="true"></span>');
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'bs-add';
  add.setAttribute('aria-pressed', 'false');
  add.setAttribute('aria-controls', 'bs-suggest');
  add.setAttribute('aria-label', 'Suggest a book');
  add.title = 'Suggest a book';
  add.style.setProperty('--i', String(books.length));
  add.innerHTML = '<span aria-hidden="true">+</span>';
  row.append(add);

  // shelf decorations: the site's robot cat and a little plant
  row.insertAdjacentHTML(
    'beforeend',
    `<span class="bs-gap" aria-hidden="true"></span>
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
  hint.textContent = 'Pull a book off the shelf to see what it’s about, or press + to suggest one.';

  // The suggestion form reuses the Listening Room's form styles, which are
  // scoped with this attribute.
  const Q = 'data-astro-cid-qdnhqgrl';
  const suggest = document.createElement('li');
  suggest.className = 'bs-suggest';
  suggest.id = 'bs-suggest';
  suggest.hidden = true;
  suggest.innerHTML = `
    <h3 class="lr-rec-title" ${Q}>Know a book I’d love?</h3>
    <p class="lr-rec-sub" ${Q}>Books, manga, or manhwa all welcome. It only reaches me; nothing gets posted publicly.</p>
    <form class="bs-form" novalidate>
      <p class="lr-hp" aria-hidden="true" ${Q}><label ${Q}>Leave this empty: <input name="_gotcha" tabindex="-1" autocomplete="off" ${Q}></label></p>
      <div class="field" ${Q}>
        <label for="bs-title" ${Q}>Title <span class="req" aria-hidden="true" ${Q}>*</span></label>
        <input id="bs-title" name="title" type="text" required maxlength="300" autocomplete="off" aria-describedby="bs-title-error" placeholder="e.g. The Book Thief" ${Q}>
        <p class="field-error" id="bs-title-error" role="alert" hidden ${Q}>Tell me which book first. A title is enough.</p>
      </div>
      <div class="field" ${Q}>
        <label for="bs-author" ${Q}>Author <span class="opt" ${Q}>(optional)</span></label>
        <input id="bs-author" name="author" type="text" maxlength="200" autocomplete="off" ${Q}>
      </div>
      <div class="field" ${Q}>
        <label for="bs-why" ${Q}>Why should I read it? <span class="opt" ${Q}>(optional)</span></label>
        <textarea id="bs-why" name="why" rows="3" maxlength="1000" placeholder="What hooked you, who it’s for…" ${Q}></textarea>
      </div>
      <div class="field" ${Q}>
        <label for="bs-name" ${Q}>Name <span class="opt" ${Q}>(optional)</span></label>
        <input id="bs-name" name="name" type="text" maxlength="100" autocomplete="name" ${Q}>
      </div>
      <button class="btn" type="submit">Send it over</button>
      <p class="form-status" role="alert" hidden ${Q}>Hmm, that didn’t go through. Please try again in a moment.</p>
    </form>
    <p class="lr-success" role="status" hidden tabindex="-1" ${Q}>Added to my reading list. Thank you! ♡</p>`;

  list.classList.add('bs-detail');
  list.before(shelf);
  list.prepend(hint);
  list.append(suggest);
  items.forEach((li) => (li.hidden = true));

  // which panel is open: a book index, 'suggest', or null
  let open = null;
  const select = (which) => {
    open = which;
    books.forEach((b, j) => b.setAttribute('aria-pressed', String(j === which)));
    add.setAttribute('aria-pressed', String(which === 'suggest'));
    items.forEach((li, j) => {
      li.hidden = j !== which;
      li.classList.toggle('bs-open', j === which);
    });
    suggest.hidden = which !== 'suggest';
    suggest.classList.toggle('bs-open', which === 'suggest');
    hint.hidden = which !== null;
  };
  books.forEach((b, i) => b.addEventListener('click', () => select(open === i ? null : i)));
  add.addEventListener('click', () => {
    select(open === 'suggest' ? null : 'suggest');
    if (open === 'suggest' && !form.hidden) title.focus({ preventScroll: true });
  });

  // ---------- the suggestion form ----------
  const form = suggest.querySelector('form');
  const title = form.querySelector('#bs-title');
  const titleErr = form.querySelector('#bs-title-error');
  const err = form.querySelector('.form-status');
  const submit = form.querySelector('[type=submit]');
  const success = suggest.querySelector('.lr-success');

  const validate = () => {
    const ok = title.value.trim().length > 0;
    title.setAttribute('aria-invalid', String(!ok));
    titleErr.hidden = ok;
    return ok;
  };
  title.addEventListener('input', () => {
    if (title.getAttribute('aria-invalid') === 'true') validate();
  });

  const done = (message) => {
    form.reset();
    form.hidden = true;
    if (message) success.textContent = message;
    success.hidden = false;
    success.focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    if (!validate()) return title.focus();

    const data = new FormData(form);
    const val = (k) => String(data.get(k) || '').trim();
    if (val('_gotcha')) return done(); // bot

    const book = val('title');
    const author = val('author');

    if (!SHEET_URL.trim()) {
      const body = [`Book: ${book}`, author && `Author: ${author}`, val('why') && `\nWhy: ${val('why')}`, val('name') && `\nFrom: ${val('name')}`]
        .filter(Boolean)
        .join('\n');
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Book suggestion for the Rabbit Holes shelf')}&body=${encodeURIComponent(body)}`;
      return done('Your email app should open with the book filled in. Just hit send. Thank you! ♡');
    }

    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      await sendToSheet({
        kind: 'book',
        title: book,
        author,
        why: val('why'),
        name: val('name'),
        _gotcha: '',
        // read by older versions of the sheet script, which only know songs
        song: `[Book] ${book}${author ? ` by ${author}` : ''}`,
      });
      done();
    } catch {
      err.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = 'Send it over';
    }
  });
}
