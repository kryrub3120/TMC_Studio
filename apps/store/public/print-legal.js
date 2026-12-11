const printButton = document.querySelector('[data-print-legal]');
if (printButton) {
  printButton.addEventListener('click', () => window.print());
  printButton.hidden = false;
}
