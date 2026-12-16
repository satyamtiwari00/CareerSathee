'use strict';
const button = document.querySelector('#feedback-button');
const feedback = document.querySelector('#feedback');
const fixes = {
  event: 'Make the event name larger or give it more space.',
  when: 'Group the date and time on a single clearly visible line.',
  where: 'Give the venue its own line and increase its contrast.'
};

button.hidden = false;
button.addEventListener('click', () => {
  const missed = [...document.querySelectorAll('fieldset input:not(:checked)')];
  feedback.textContent = missed.length
    ? missed.map(input => fixes[input.value]).join(' ') + ' Change one thing and test again.'
    : 'All three details came through. Try a second layout and see if someone can find the same details even faster.';
});
document.querySelector('fieldset').addEventListener('change', () => {
  feedback.textContent = '';
});
function resetChecks() {
  for (const control of document.querySelectorAll('fieldset input')) control.checked = false;
  feedback.textContent = '';
}
window.addEventListener('pageshow', resetChecks);
document.querySelector('#revise-draft').addEventListener('click', () => {
  resetChecks();
  document.querySelector('#brief').focus({preventScroll:true});
});
