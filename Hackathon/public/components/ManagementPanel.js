import React from 'https://esm.sh/react@19.2.4';
import { h, formatNumber } from '../ui.js';

const { useState } = React;

export function ManagementPanel({
  view,
  income,
  trucks,
  workers,
  busy,
  onCreateTruck,
  onUpdateTruck,
  onCreateWorker,
  onUpdateWorker,
}) {
  if (view === 'income') {
    return renderIncome(income);
  }

  if (view === 'trucks') {
    return renderTrucks({ trucks, busy, onCreateTruck, onUpdateTruck });
  }

  if (view === 'workers') {
    return renderWorkers({ workers, busy, onCreateWorker, onUpdateWorker });
  }

  return h('article', { className: 'panel workspace-empty' }, h('div', { className: 'panel-head' }, h('h2', null, 'Selectionnez une section'), h('span', null, 'Utilisez la barre laterale pour ouvrir une seule operation e la fois')), h('p', { className: 'empty' }, 'Choisissez Revenus, Camions ou Agents dans la barre laterale pour gerer chaque operation separement.'));
}

function renderIncome(income) {
  return h(
    'article',
    { className: 'panel workspace-panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Gestion des revenus'), h('span', null, 'Recettes des types A et B')),
    h('div', { className: 'management-single' },
      h('div', { className: 'income-stats' }, incomeChip('Type A', income.typeA, '#2b6dff'), incomeChip('Type B', income.typeB, '#1bbf6b'), incomeChip('Total', income.total, '#f5c518')),
      h('div', { className: 'price-reference' },
        h('p', null, 'Reference des prix des materiaux'),
        h('div', { className: 'price-list' },
          income.materials.map((item) => h('div', { className: 'price-row', key: item.material }, h('strong', null, item.material), h('span', null, `${formatNumber(item.pricePerUnit)} TND`), h('small', null, `${item.activeBaskets} bacs A actifs`)))
        )
      )
    )
  );
}

function renderTrucks({ trucks, busy, onCreateTruck, onUpdateTruck }) {
  const [truckDriver, setTruckDriver] = useState('');
  const [truckCapacity, setTruckCapacity] = useState(8);
  const [truckBase, setTruckBase] = useState('Sfax');
  const [truckAvailable, setTruckAvailable] = useState(true);

  return h(
    'article',
    { className: 'panel workspace-panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Gestion des camions'), h('span', null, 'Contrele de la flotte et disponibilite')),
    h('div', { className: 'single-column-form' },
      h(
        'form',
        {
          className: 'mini-form narrow-form',
          onSubmit: (event) => {
            event.preventDefault();
            onCreateTruck({
              driver: truckDriver,
              capacity: Number(truckCapacity),
              base: truckBase,
              available: truckAvailable,
            });
            setTruckDriver('');
            setTruckCapacity(8);
            setTruckBase('Sfax');
            setTruckAvailable(true);
          },
        },
        field('Chauffeur', truckDriver, setTruckDriver, 'Nouveau chauffeur'),
        field('Capacite', truckCapacity, setTruckCapacity, '8', 'number'),
        field('Base', truckBase, setTruckBase, 'Sfax'),
        checkbox('Disponible', truckAvailable, setTruckAvailable),
        h('button', { className: 'primary', type: 'submit', disabled: busy }, 'Ajouter le camion')
      ),
      h(
        'div',
        { className: 'entity-list' },
        trucks.length
          ? trucks.map((truck) =>
              h(
                'div',
                { className: 'entity-row', key: truck.id },
                h('div', null, h('strong', null, `${truck.id} e ${truck.driver}`), h('p', null, `Capacite ${truck.capacity} e Base ${truck.base}`)),
                h(
                  'div',
                  { className: 'entity-actions' },
                  h('button', { className: truck.available ? 'secondary' : 'ghost', type: 'button', disabled: busy, onClick: () => onUpdateTruck(truck.id, { available: !truck.available }) }, truck.available ? 'Marquer indisponible' : 'Marquer disponible')
                )
              )
            )
          : h('p', { className: 'empty' }, 'Aucun camion cree pour le moment.')
      )
    )
  );
}

function renderWorkers({ workers, busy, onCreateWorker, onUpdateWorker }) {
  const [workerName, setWorkerName] = useState('');
  const [workerRole, setWorkerRole] = useState('Superviseur');
  const [workerActive, setWorkerActive] = useState(true);

  return h(
    'article',
    { className: 'panel workspace-panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Gestion des agents'), h('span', null, 'Contrele du personnel municipal')),
    h('div', { className: 'single-column-form' },
      h(
        'form',
        {
          className: 'mini-form narrow-form',
          onSubmit: (event) => {
            event.preventDefault();
            onCreateWorker({
              name: workerName,
              role: workerRole,
              active: workerActive,
            });
            setWorkerName('');
            setWorkerRole('Superviseur');
            setWorkerActive(true);
          },
        },
        field('Nom de leagent', workerName, setWorkerName, 'Nouvel agent'),
        field('Rele', workerRole, setWorkerRole, 'Dispatcher'),
        checkbox('Actif', workerActive, setWorkerActive),
        h('button', { className: 'primary', type: 'submit', disabled: busy }, 'Ajouter leagent')
      ),
      h(
        'div',
        { className: 'entity-list' },
        workers.length
          ? workers.map((worker) =>
              h(
                'div',
                { className: 'entity-row', key: worker.id },
                h('div', null, h('strong', null, `${worker.id} e ${worker.name}`), h('p', null, worker.role)),
                h(
                  'div',
                  { className: 'entity-actions' },
                  h('button', { className: worker.active ? 'secondary' : 'ghost', type: 'button', disabled: busy, onClick: () => onUpdateWorker(worker.id, { active: !worker.active }) }, worker.active ? 'Desactiver' : 'Activer')
                )
              )
            )
          : h('p', { className: 'empty' }, 'Aucun agent cree pour le moment.')
      )
    )
  );
}

function incomeChip(label, value, color) {
  return h(
    'div',
    { className: 'income-chip', style: { borderColor: color } },
    h('span', null, label),
    h('strong', { style: { color } }, `${formatNumber(value)} TND`)
  );
}

function field(label, value, onChange, placeholder, type = 'text') {
  return h(
    'label',
    null,
    label,
    h('input', {
      value,
      type,
      placeholder,
      onChange: (event) => onChange(type === 'number' ? event.target.value : event.target.value),
    })
  );
}

function checkbox(label, value, onChange) {
  return h(
    'label',
    { className: 'check-row' },
    h('input', {
      type: 'checkbox',
      checked: value,
      onChange: (event) => onChange(event.target.checked),
    }),
    h('span', null, label)
  );
}
