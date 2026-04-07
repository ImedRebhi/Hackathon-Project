import React from 'https://esm.sh/react@19.2.4';
import { h } from '../ui.js';

const { useEffect, useState } = React;

export function CompaniesPanel({ companies, onUpdateCompany }) {
  const [draftWeights, setDraftWeights] = useState({});

  useEffect(() => {
    setDraftWeights((current) => {
      const next = { ...current };
      companies.forEach((company) => {
        if (next[company.id] === undefined) {
          next[company.id] = String(company.requiredWeightKg ?? 100);
        }
      });
      return next;
    });
  }, [companies]);

  return h(
    'article',
    { className: 'panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Entreprises et tours'), h('span', null, 'Correspondance par type et par materiau')),
    h(
      'div',
      { className: 'cards company-cards' },
      companies.map((company) =>
        h(
          'div',
          { className: 'card company-card', key: company.id },
          h('strong', null, company.name),
          h('p', null, `Tour ${company.turn} e ${company.active ? 'Active' : 'Inactive'}`),
          h('small', null, `Types : ${company.acceptedTypes.join(', ')}`),
          h('small', null, `Materiaux : ${company.acceptedMaterials.join(', ') || 'tout materiau pris en charge'}`),
          h('label', { className: 'company-weight-field' },
            h('span', null, 'Poids requis (Kg)'),
            h('input', {
              type: 'number',
              min: 1,
              step: '1',
              value: draftWeights[company.id] ?? String(company.requiredWeightKg ?? 100),
              onChange: (event) => setDraftWeights((current) => ({ ...current, [company.id]: event.target.value })),
            })
          ),
          h('button', {
            className: 'primary company-save-weight',
            type: 'button',
            onClick: () => onUpdateCompany && onUpdateCompany(company.id, { requiredWeightKg: Number(draftWeights[company.id] || company.requiredWeightKg || 100) }),
          }, 'Enregistrer le poids')
        )
      )
    )
  );
}
