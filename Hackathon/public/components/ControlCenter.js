import { h } from '../ui.js';

export function ControlCenter({ baskets, busy, onToggle, onForceFull }) {
  return h(
    'article',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Centre de contrele'), h('span', null, 'Simulation et operations')),
    h(
      'div',
      { className: 'control-list' },
      baskets.map((basket) =>
        h(
          'div',
          { className: `control-item ${basket.full ? 'hot' : ''}`, key: basket.id },
          h('div', null, h('strong', null, `${basket.id} ${basket.type}`), h('p', null, `${basket.name} | ${basket.municipality} | ${basket.fillLevel}% rempli`)),
          h(
            'div',
            { className: 'control-actions' },
            h(
              'button',
              {
                className: basket.full ? 'secondary' : 'ghost',
                disabled: busy,
                onClick: () => onToggle(basket.id),
              },
              basket.full ? 'Marquer non plein' : 'Marquer plein'
            ),
            h(
              'button',
              {
                className: 'ghost',
                disabled: busy || basket.type === 'C' || !basket.full,
                onClick: () => onForceFull(basket.id),
              },
              basket.type === 'C' ? 'Itineraire uniquement' : 'Forcer plein'
            )
          )
        )
      )
    )
  );
}
