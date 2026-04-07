import { h } from '../ui.js';

const NAV_ITEMS = [
  { key: 'overview', label: 'Apercu', icon: '⌂' },
  { key: 'baskets', label: 'Bacs', icon: '🗑' },
  { key: 'companies', label: 'Companies', icon: '🏢' },
  { key: 'ramasseurs', label: 'Ramasseurs', icon: '🚚' },
  { key: 'reclamations', label: 'Rec', icon: '✉' },
  { key: 'income', label: 'Income', icon: '€' },
  { key: 'trucks', label: 'Trucks', icon: '🚚' },
  { key: 'workers', label: 'Workers', icon: '👥' },
  { key: 'optimization', label: 'Route', icon: '⇄' },
  { key: 'alerts', label: 'Alerts', icon: '!' },
];

export function RightRail({ activeSection, onChangeSection }) {
  return h(
    'aside',
    { className: 'right-rail admin-rail' },
    h(
      'nav',
      { className: 'section-nav compact', 'aria-label': 'Sections administrateur' },
      NAV_ITEMS.map((item) =>
        h(
          'button',
          {
            key: item.key,
            type: 'button',
            className: `section-nav-item compact ${activeSection === item.key ? 'active' : ''}`,
            onClick: () => onChangeSection(item.key),
            title: item.label,
            'aria-label': item.label,
          },
          h('span', { className: 'section-nav-icon' }, item.icon)
        )
      )
    )
  );
}
