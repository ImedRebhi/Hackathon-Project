import { h, formatDate, formatNumber } from '../ui.js';

export function CompanyDashboard({ dashboard, onLogout }) {
  const company = dashboard.company;
  return h(
    'div',
    { className: 'company-shell' },
    h(
      'header',
      { className: 'company-header' },
      h('div', null,
        h('p', { className: 'eyebrow' }, 'Portail entreprise'),
        h('h1', null, company.name),
        h('p', null, 'Ce tableau de bord affiche votre tour, vos bacs attribues et les recommandations envoyees par la municipalite.')
      ),
      h('div', { className: 'company-header-actions' },
        h('div', { className: 'company-turn' }, `Tour ${dashboard.turn}`),
        h('button', { className: 'ghost', type: 'button', onClick: onLogout }, 'Deconnexion')
      )
    ),
    h(
      'section',
      { className: 'company-metrics' },
      metric('Bacs attribues', dashboard.metrics.receivedCount, 'Bacs reeus de leadministrateur'),
      metric('Envoyes', dashboard.metrics.sentCount, 'Deje transmis e votre entreprise'),
      metric('En attente', dashboard.metrics.pendingCount, 'En file dans votre tour'),
      metric('Resultat', `${formatNumber(dashboard.metrics.completedValue)} TND`, 'Valeur estimee des collectes terminees')
    ),
    h(
      'section',
      { className: 'panel company-panel' },
      h('div', { className: 'panel-head' }, h('h2', null, 'Vos attributions'), h('span', null, dashboard.nextAction)),
      h('div', { className: 'status-banner company-status-banner' }, h('strong', null, 'etat de la reclamation'), h('p', null, dashboard.statusLine)),
      h(
        'div',
        { className: 'list' },
        dashboard.assignments.length
          ? dashboard.assignments.map((item) => {
              const pillKind = item.status === 'completed' ? 'success' : item.status === 'pending' ? 'warning' : 'info';
              const pillText = item.status === 'completed' ? 'Collecte terminee' : item.status === 'pending' ? 'Reclamation en attente' : 'Reclamation envoyee';
              const subtitle = item.status === 'completed'
                ? `Traite par ${company.name}`
                : item.status === 'pending'
                  ? `En attente de ${company.name}`
                  : `Envoyee e ${company.name}${company.username ? ` (${company.username})` : ''}`;
              return h(
                'div',
                { className: `list-item ${item.status}`, key: item.id },
                h('div', null,
                  h('strong', null, `${item.basketId} e ${item.basketName}`),
                  h('p', null, `Type ${item.basketType} e ${item.status}`),
                  h('small', null, `Demandee le : ${formatDate(item.requestedAt)}`),
                  h('div', { className: `status-pill ${pillKind}` }, pillText),
                  h('div', { className: 'status-subtitle' }, subtitle)
                ),
                h('div', { className: 'list-actions company-reco' },
                  h('span', { className: `badge ${item.status}` }, item.status),
                  h('span', { className: 'company-value' }, `${formatNumber(item.value)} TND`)
                ),
                h('div', { className: 'company-recommendation' },
                  h('strong', null, 'Recommandation'),
                  h('p', null, item.recommendation)
                )
              );
            })
          : h('p', { className: 'empty' }, 'Aucun bac ne vous a encore ete attribue.')
      )
    ),
    h(
      'section',
      { className: 'dual-grid company-dual' },
      h(
        'article',
        { className: 'panel' },
        h('div', { className: 'panel-head' }, h('h2', null, 'Synthese des resultats'), h('span', null, dashboard.status)),
        h('div', { className: 'cards' },
          h('div', { className: 'card' }, h('strong', null, dashboard.outcome.completedCount), h('p', null, 'Collectes terminees')),
          h('div', { className: 'card' }, h('strong', null, dashboard.outcome.sentCount), h('p', null, 'Envoyees par leadministrateur')),
          h('div', { className: 'card' }, h('strong', null, dashboard.outcome.pendingCount), h('p', null, 'Encore en attente'))
        )
      ),
      h(
        'article',
        { className: 'panel' },
        h('div', { className: 'panel-head' }, h('h2', null, 'Profil de leentreprise'), h('span', null, `Nom deutilisateur : ${company.username}`)),
        h('div', { className: 'cards' },
          h('div', { className: 'card' }, h('strong', null, `Tour ${company.turn}`), h('p', null, `Types acceptes : ${company.acceptedTypes.join(', ')}`)),
          h('div', { className: 'card' }, h('strong', null, company.active ? 'Active' : 'Inactive'), h('p', null, `Materiaux : ${company.acceptedMaterials.join(', ') || 'tout materiau pris en charge'}`))
        )
      )
    ),
    h(
      'section',
      { className: 'panel company-panel' },
      h('div', { className: 'panel-head' }, h('h2', null, 'Recommandations'), h('span', null, 'Messages de la municipalite')),
      h(
        'div',
        { className: 'list' },
        dashboard.recommendations.length
          ? dashboard.recommendations.map((item) =>
              h(
                'div',
                { className: 'list-item recommendation', key: item.id },
                h('div', null, h('strong', null, item.basketId), h('p', null, item.message)),
                h('span', { className: 'badge warning' }, item.status)
              )
            )
          : h('p', { className: 'empty' }, 'Aucune recommandation pour le moment.')
      )
    )
  );
}

function metric(title, value, subtitle) {
  return h('article', { className: 'metric' }, h('p', null, title), h('strong', null, value), h('span', null, subtitle));
}
