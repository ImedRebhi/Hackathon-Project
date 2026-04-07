import { h, formatNumber } from '../ui.js';

const NAV_ITEMS = [
  { key: 'overview', label: 'Apercu', icon: 'O' },
  { key: 'baskets', label: 'Bacs', icon: 'B' },
  { key: 'companies', label: 'Entreprises', icon: 'E' },
  { key: 'ramasseurs', label: 'Ramasseurs', icon: 'R' },
  { key: 'reclamations', label: 'Reclamations', icon: 'R' },
  { key: 'income', label: 'Revenus', icon: 'I' },
  { key: 'trucks', label: 'Camions', icon: 'C' },
  { key: 'workers', label: 'Agents', icon: 'A' },
  { key: 'optimization', label: 'Optimisation', icon: 'Z' },
  { key: 'alerts', label: 'Alertes', icon: 'L' },
];

export function AdminSidebar({ state, activeSection, onChangeSection }) {
  return h(
    'aside',
    { className: 'admin-sidebar panel' },
    h(
      'div',
      { className: 'sidebar-brand-block' },
      h('p', { className: 'eyebrow small' }, 'Municipalite de Sfax'),
      h('h2', null, 'Navigation administrateur'),
      h('p', null, 'Choisissez une seule fonctionnalite a la fois pour garder un espace de travail clair et academique.')
    ),
    h(
      'nav',
      { className: 'sidebar-nav', 'aria-label': 'Sections administrateur' },
      NAV_ITEMS.map((item) =>
        h(
          'button',
          {
            key: item.key,
            type: 'button',
            className: `sidebar-link ${activeSection === item.key ? 'active' : ''}`,
            onClick: () => onChangeSection(item.key),
          },
          h('span', { className: 'sidebar-icon' }, item.icon),
          h('span', { className: 'sidebar-label' }, item.label)
        )
      )
    ),
    h(
      'div',
      { className: 'sidebar-stats' },
      stat('Bacs', formatNumber(state.metrics.baskets)),
      stat('Alertes pleines', formatNumber(state.metrics.fullSignals)),
      stat('Ramasseurs', formatNumber(state.metrics.ramasseurs || 0)),
      stat('Revenus', `${formatNumber(state.summary.income)} TND`)
    )
  );
}

function stat(label, value) {
  return h('div', { className: 'sidebar-stat' }, h('span', null, label), h('strong', null, value));
}
