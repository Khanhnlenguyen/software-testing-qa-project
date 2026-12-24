import { $, icon } from './dom.js';

const button = $('#theme-toggle');

function render() {
  const dark = document.documentElement.dataset.theme === 'dark';
  button.innerHTML = icon(dark ? 'sun' : 'moon');
  button.setAttribute(
    'aria-label',
    dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối',
  );
}
button.addEventListener('click', () => window.mocTheme.toggle());
document.addEventListener('themechange', render);
render();
