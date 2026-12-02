// The Google Sheet that collects visitor suggestions (Listening Room songs
// and Rabbit Holes book suggestions). SHEET_URL is the web app URL of the
// Apps Script in that sheet (https://script.google.com/macros/s/…/exec).
// Leave it empty to fall back to opening the visitor's email app.
export const SHEET_URL =
  'https://script.google.com/macros/s/AKfycbzaFQXUIK2hXOsG51peovIzWqqINVDAbfxisTiellEc2cPPWu3zon20Tf57j-0UehzCfg/exec';

export const EMAIL = 'mohammed.elkholy@mbzuai.ac.ae';

// Apps Script doesn't hand its reply back to other websites, so the request
// is sent "no-cors": if it goes out without a network error, it counts as sent.
export async function sendToSheet(fields) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) body.append(key, String(value ?? '').trim());
  await fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', body });
}
