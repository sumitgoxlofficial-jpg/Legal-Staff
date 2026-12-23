// Local filter only. Never put search text into the URL or send it to analytics.
const input = document.getElementById('category-filter');
const cards = [...document.querySelectorAll('[data-entry]')];
const count = document.getElementById('match-count');
function applyFilter() {
  const term = input.value.trim().toLocaleLowerCase('en-IN');
  let matches = 0;
  for (const card of cards) {
    card.hidden = !card.textContent.toLocaleLowerCase('en-IN').includes(term);
    if (!card.hidden) matches++;
  }
  count.textContent = matches + ' of ' + cards.length + ' shown on this page';
}
input.addEventListener('input', applyFilter);
input.parentElement.hidden = false;
applyFilter();
