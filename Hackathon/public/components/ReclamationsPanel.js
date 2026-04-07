import { h, formatDate } from '../ui.js';

export function ReclamationsPanel({ reclamations, busy, onComplete }) {
  return h(
    'article',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Reclamations'), h('span', null, 'Envoyees et en attente')),
    h(
      'div',
      { className: 'list' },
      reclamations.map((reclamation) =>
        h(
          'div',
          { className: `list-item ${reclamation.status}`, key: reclamation.id },
          h(
            'div',
            null,
            h('strong', null, reclamation.id),
            h('p', null, `Bac ${reclamation.basketId || 'Depot'} e ${reclamation.basketName || 'Inconnu'} e ${reclamation.basketType || reclamation.sourceType || '...'}`),
            h('small', null, `Demandee le : ${formatDate(reclamation.requestedAt)}`),
            reclamation.tourId ? h('small', null, `Tour : ${reclamation.tourId}`) : null,
            reclamation.companyName ? h('small', { className: 'reclamation-company' }, `Attribuee e : ${reclamation.companyName} (${reclamation.companyUsername})`) : null,
            h('small', null, `Poids requis : ${reclamation.requiredWeightKg || 0} Kg`),
            h('small', null, `Rest depot : ${reclamation.leftoverKg || 0} Kg`)
          ),
          h(
            'div',
            { className: 'list-actions' },
            h('span', { className: `badge ${reclamation.status}` }, reclamation.status),
            h(
              'button',
              {
                className: 'ghost',
                disabled: busy || reclamation.status === 'completed',
                onClick: () => onComplete(reclamation.id),
              },
              'Terminer'
            )
          )
        )
      )
    )
  );
}
