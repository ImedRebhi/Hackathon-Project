import React from 'https://esm.sh/react@19.2.4';
import { h } from '../ui.js';

const { useState } = React;

export function RamasseursPanel({ ramasseurs, busy, onCreateRamasseur }) {
  const [name, setName] = useState('');
  const [cin, setCin] = useState('');
  const [location, setLocation] = useState('Sfax');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  return h(
    'article',
    { className: 'panel workspace-panel' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Gestion des ramasseurs'), h('span', null, 'Comptes crees par le dashboard admin')),
    h(
      'div',
      { className: 'single-column-form' },
      h(
        'form',
        {
          className: 'mini-form narrow-form',
          onSubmit: (event) => {
            event.preventDefault();
            onCreateRamasseur({
              name,
              cin,
              location,
              username,
              password,
            });
            setName('');
            setCin('');
            setLocation('Sfax');
            setUsername('');
            setPassword('');
          },
        },
        field('Nom complet', name, setName, 'Ramasseur'),
        field('CIN', cin, setCin, '00000000'),
        field('Location', location, setLocation, 'Sfax'),
        field("Nom d'utilisateur", username, setUsername, 'ramasseur01'),
        field('Mot de passe', password, setPassword, 'ramasseur123', 'password'),
        h('button', { className: 'primary', type: 'submit', disabled: busy }, 'Creer le ramasseur')
      ),
      h(
        'div',
        { className: 'entity-list' },
        ramasseurs.length
          ? ramasseurs.map((ramasseur) =>
              h(
                'div',
                { className: 'entity-row', key: ramasseur.id },
                h('div', null, h('strong', null, `${ramasseur.id} - ${ramasseur.name}`), h('p', null, `${ramasseur.cin} | ${ramasseur.location}`)),
                h('div', { className: 'entity-actions' }, h('span', { className: `badge ${ramasseur.active ? 'success' : 'warning'}` }, ramasseur.active ? 'Actif' : 'Inactif'))
              )
            )
          : h('p', { className: 'empty' }, 'Aucun ramasseur cree pour le moment.')
      )
    )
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
      onChange: (event) => onChange(event.target.value),
    })
  );
}
