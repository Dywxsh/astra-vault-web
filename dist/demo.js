const options = document.querySelectorAll('[data-order]');
const pages = document.getElementById('pages');
const example = document.getElementById('sort-code');

for (const option of options) {
  option.addEventListener('click', () => {
    const numeric = option.dataset.order === 'number';
    const collator = new Intl.Collator('id', { numeric });
    const sorted = [...pages.children].sort((a, b) => collator.compare(a.textContent, b.textContent));
    pages.replaceChildren(...sorted);
    example.textContent = "new Intl.Collator('id', { numeric: " + numeric + " })";
    for (const button of options) {
      button.setAttribute('aria-pressed', String(button === option));
    }
  });
}
