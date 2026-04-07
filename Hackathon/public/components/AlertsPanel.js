import { h } from '../ui.js';

export function AlertsPanel({ alerts }) {
  return h(
    'article',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Alertes'), h('span', null, 'Bacs pleins et travaux en attente')),
    h(
      'div',
      { className: 'list' },
      alerts.length
        ? alerts.map((alert, index) =>
            h(
              'div',
              { className: 'list-item alert', key: `${alert.basketId}-${index}` },
              h('div', null, h('strong', null, alert.basketId), h('p', null, alert.message), h('small', null, alert.municipality)),
              h('span', { className: 'badge warning' }, 'attention')
            )
          )
        : h('p', { className: 'empty' }, 'Aucune alerte pour le moment.')
    )
  );
}
