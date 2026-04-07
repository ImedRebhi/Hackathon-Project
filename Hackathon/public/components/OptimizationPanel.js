import { h } from '../ui.js';

export function OptimizationPanel({ optimization }) {
  return h(
    'article',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Optimisation des camions'), h('span', null, 'Plus court chemin pour les bacs de type C')),
    optimization.active
      ? h(
          'div',
          { className: 'route-summary' },
          h('p', null, `Distance estimee : ${optimization.totalDistanceKm} km`),
          h('p', null, `Temps estime : ${optimization.estimatedMinutes} minutes`),
          optimization.routes.map((route) =>
            h(
              'div',
              { className: 'route-card', key: route.truckId },
              h('strong', null, `${route.truckId} e ${route.driver}`),
              h('p', null, `Itineraire : ${route.assignedStops.map((stop) => stop.basketId).join(' -> ')}`),
              h('small', null, `Distance de leitineraire : ${route.routeDistanceKm} km`)
            )
          )
        )
      : h('p', { className: 'empty' }, 'Aucun bac de type C neest plein pour le moment.')
  );
}
