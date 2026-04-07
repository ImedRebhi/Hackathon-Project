import { h } from '../ui.js';

function reclamationState(basket) {
  if (basket.type === 'C') return { text: 'Itineraire camion', kind: 'info', subtitle: 'Gere par l optimisation' };
  if (!basket.full) return { text: 'Non requis', kind: 'neutral', subtitle: 'Le bac ne est pas plein' };
  if (!basket.reclamationId) return { text: 'En attente d envoi', kind: 'warning', subtitle: 'Aucune entreprise n a encore ete envoyee' };
  if (basket.reclamationStatus === 'pending') {
    return {
      text: 'Reclamation en attente',
      kind: 'warning',
      subtitle: basket.reclamationCompanyName
        ? `En attente de ${basket.reclamationCompanyName}`
        : 'En attente de l attribution a une entreprise',
    };
  }
  return {
    text: 'Reclamation envoyee',
    kind: 'success',
    subtitle: basket.reclamationCompanyName
      ? `Envoyee a ${basket.reclamationCompanyName}${basket.reclamationCompanyUsername ? ` (${basket.reclamationCompanyUsername})` : ''}`
      : 'Envoyee a l entreprise attribuee',
  };
}

function formatPrice(basket) {
  const value = Number(basket.price);
  if (Number.isFinite(value) && value > 0) {
    return `${Math.round(value)} TND`;
  }
  return `${basket.priceEstimate || 0} TND`;
}

function formatWeight(basket) {
  const value = Number(basket.weightKg);
  if (Number.isFinite(value) && value > 0) {
    return `${value} kg`;
  }
  return 'N/A';
}

export function BasketTable({ baskets }) {
  return h(
    'section',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Gestion des bacs'), h('span', null, 'etat, prix et file de reclamation')),
    h(
      'div',
      { className: 'table-wrap' },
      h(
        'table',
        null,
        h('thead', null, h('tr', null, h('th', null, 'Bac'), h('th', null, 'Type'), h('th', null, 'Sous-type'), h('th', null, 'Emplacement'), h('th', null, 'Plein'), h('th', null, 'Materiaux'), h('th', null, 'Poids'), h('th', null, 'Revenu'), h('th', null, 'Reclamation'))),
        h(
          'tbody',
          null,
          baskets.map((basket) => {
            const rowClass = basket.reclamationId
              ? `row-reclamation row-${basket.reclamationStatus || 'sent'}`
              : basket.full
                ? 'row-full'
                : '';
            const state = reclamationState(basket);
            return h(
              'tr',
              { key: basket.id, className: rowClass },
              h('td', null, basket.id),
              h('td', null, basket.type === 'A' ? 'Type A' : basket.type === 'B' ? 'Type B' : 'Type C'),
              h('td', null, basket.subtype || '-'),
              h('td', null, `${basket.municipality} a ${basket.name}`),
              h('td', null, basket.full ? 'Oui' : 'Non'),
              h('td', null, Array.isArray(basket.materials) ? basket.materials.join(', ') : '-'),
              h('td', null, formatWeight(basket)),
              h('td', null, formatPrice(basket)),
              h(
                'td',
                null,
                h('div', { className: `status-pill ${state.kind}` }, state.text),
                h('div', { className: 'status-subtitle' }, state.subtitle),
                basket.reclamationId
                  ? h(
                      'div',
                      { className: 'reclamation-mini' },
                      h('strong', null, basket.reclamationId),
                      h('span', null, basket.reclamationCompanyName || 'Entreprise en attente'),
                      h('small', null, basket.reclamationStatus || 'envoyee')
                    )
                  : null
              )
            );
          })
        )
      )
    )
  );
}
