// ── Settings page. The values themselves live in boot.js (Nomad.settings).
'use strict';

const { Nomad } = window;
Nomad.ready = true;
document.documentElement.classList.remove('fail');

const groups = [...document.querySelectorAll('[data-setting]')];
const status = document.getElementById('settings-status');

// Marks the active option of every group.
function render() {
  groups.forEach((group) => {
    const current = Nomad.settings.get(group.dataset.setting);

    group.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-checked', String(button.dataset.value === current));
    });
  });
}

groups.forEach((group) => {
  group.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (!button) return;

    Nomad.settings.set(group.dataset.setting, button.dataset.value);
    render();
    status.textContent = 'Saved.';
  });
});

document.getElementById('refresh-data').addEventListener('click', () => {
  Nomad.cache.clear();
  status.textContent = 'GitHub data cleared. Fresh data loads next time you open the home page.';
});

document.getElementById('reset-settings').addEventListener('click', () => {
  Nomad.settings.reset();
  render();
  status.textContent = 'Back to the defaults.';
});

render();
