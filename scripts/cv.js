// "Download PDF" on the CV page: opens the browser's print window, where
// "Save as PDF" produces a clean A4 resume (see the print styles in
// /static/cv.css). The page title is swapped while printing so the PDF gets
// a sensible default file name.

const PDF_NAME = 'Mohammed_Elkholy_CV';

document.querySelectorAll('[data-cv-print]').forEach((btn) => {
  btn.addEventListener('click', () => window.print());
});

let savedTitle = '';
addEventListener('beforeprint', () => {
  savedTitle = document.title;
  document.title = PDF_NAME;
});
addEventListener('afterprint', () => {
  if (savedTitle) document.title = savedTitle;
});
