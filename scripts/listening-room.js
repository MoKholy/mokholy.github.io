// The Listening Room drawer: opening/closing, Spotify embeds, and the
// "recommend me a song" form.

// Where recommendations go, in order of preference:
//  1. SHEET_URL: the web app URL of the Apps Script in your Google Sheet
//     (https://script.google.com/macros/s/…/exec). Each recommendation
//     becomes a new row in the sheet.
//  2. The form's data-endpoint attribute (e.g. a Formspree endpoint).
//  3. Otherwise the visitor's email app opens with the recommendation filled in.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzaFQXUIK2hXOsG51peovIzWqqINVDAbfxisTiellEc2cPPWu3zon20Tf57j-0UehzCfg/exec';

const EMAIL = 'mohammed.elkholy@mbzuai.ac.ae';

const room = document.querySelector('[data-listening-room]');

if (room) {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let opener = null;
  let built = false;

  // Build the Spotify iframes only once the drawer is actually visible.
  // Spotify picks its layout from the iframe's size when it boots; if it boots
  // while the dialog is still closed (display: none), some browsers (Safari in
  // particular) get the compact one-line player with empty space below it.
  const buildEmbeds = () => {
    if (built) return;
    built = true;
    room.querySelectorAll('[data-embed-src]').forEach((holder) => {
      const h = parseInt(holder.dataset.embedHeight || '152', 10);
      const f = document.createElement('iframe');
      f.src = holder.dataset.embedSrc;
      f.width = '100%';
      f.height = String(h);
      f.style.height = h + 'px';
      f.title = holder.dataset.embedTitle || 'Spotify embed';
      f.setAttribute('frameborder', '0');
      f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      holder.replaceChildren(f);
    });
  };

  const open = (btn) => {
    opener = btn ?? null;
    room.showModal();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        room.classList.add('is-open');
        if (reduced()) buildEmbeds();
        else setTimeout(buildEmbeds, 430); // after the slide-in transition
      }),
    );
  };

  const close = () => {
    if (!room.open) return;
    room.classList.remove('is-open');
    setTimeout(() => {
      room.close();
      opener?.focus();
    }, reduced() ? 0 : 380);
  };

  document.querySelectorAll('[data-listening-open]').forEach((b) => b.addEventListener('click', () => open(b)));
  room.querySelector('[data-listening-close]')?.addEventListener('click', close);
  room.querySelector('.lr-more a')?.addEventListener('click', close);
  room.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  room.addEventListener('click', (e) => {
    if (e.target === room) close();
  });

  // ---------- recommendation form ----------
  const form = room.querySelector('[data-rec-form]');
  const song = form?.querySelector('#rec-song');
  const songErr = form?.querySelector('#rec-song-error');
  const err = form?.querySelector('[data-rec-error]');
  const submit = form?.querySelector('[data-rec-submit]');
  const success = room.querySelector('[data-rec-success]');

  const validate = () => {
    const ok = !!(song && song.value.trim().length > 0);
    song?.setAttribute('aria-invalid', String(!ok));
    if (songErr) songErr.hidden = ok;
    return ok;
  };

  song?.addEventListener('input', () => {
    if (song.getAttribute('aria-invalid') === 'true') validate();
  });

  if (form) form.noValidate = true;

  const done = (message) => {
    form.reset();
    form.hidden = true;
    if (success) {
      if (message) success.textContent = message;
      success.hidden = false;
      success.focus();
    }
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (err) err.hidden = true;
    if (!validate()) return song?.focus();

    const data = new FormData(form);
    if (String(data.get('_gotcha') || '').trim()) return done(); // bot

    const sheet = SHEET_URL.trim();
    const endpoint = (form.dataset.endpoint || '').trim();

    if (!sheet && !endpoint) {
      const name = String(data.get('name') || '').trim();
      const why = String(data.get('why') || '').trim();
      const body = [
        `Song: ${String(data.get('song')).trim()}`,
        why && `\nWhy: ${why}`,
        name && `\nFrom: ${name}`,
      ]
        .filter(Boolean)
        .join('\n');
      const subject = 'Song recommendation for the Listening Room';
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return done('Your email app should open with the song filled in. Just hit send. Thank you! ♡');
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Sending…';
    }
    try {
      if (sheet) {
        // Apps Script doesn't hand its reply back to other websites, so the
        // request is sent "no-cors": if it goes out without a network error,
        // it counts as sent.
        const body = new URLSearchParams();
        for (const k of ['song', 'why', 'name', '_gotcha']) body.append(k, String(data.get(k) || '').trim());
        await fetch(sheet, { method: 'POST', mode: 'no-cors', body });
      } else {
        const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
        if (!res.ok) throw new Error(String(res.status));
      }
      done();
    } catch {
      if (err) err.hidden = false;
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Send it over';
      }
    }
  });
}
