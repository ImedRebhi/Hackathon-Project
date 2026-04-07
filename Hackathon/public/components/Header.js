import { h } from '../ui.js';

export function Header({ onLogout }) {
  return h(
    'header',
    { className: 'brand-header' },
    h(
      'div',
      { className: 'brand-copy compact' },
      h('p', { className: 'eyebrow' }, 'Smart municipality dashboard'),
      h('h1', null, 'Municipality of Sfax')
    ),
    onLogout ? h('button', { className: 'ghost header-logout', type: 'button', onClick: onLogout }, 'Logout') : null
  );
}
