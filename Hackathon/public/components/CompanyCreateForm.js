import React from 'https://esm.sh/react@19.2.4';
import { h } from '../ui.js';

const { useMemo, useState } = React;

const TYPE_OPTIONS = [
  { value: 'A', label: 'Type A' },
  { value: 'B', label: 'Type B' },
  { value: 'C', label: 'Type C' },
];

const MATERIALS_BY_TYPE = {
  A: [
    { value: 'plastic', label: 'Plastic' },
    { value: 'aluminium', label: 'Aluminium' },
    { value: 'paper', label: 'Paper' },
    { value: 'sponge', label: 'Sponge' },
    { value: 'glass', label: 'Glass' },
    { value: 'organic', label: 'Organic' },
  ],
  B: [{ value: 'mixed', label: 'Mixed waste' }],
  C: [{ value: 'normal', label: 'Normal waste' }],
};

export function CompanyCreateForm({ busy, onCreate }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [turn, setTurn] = useState(1);
  const [requiredWeightKg, setRequiredWeightKg] = useState(120);
  const [acceptedType, setAcceptedType] = useState('A');
  const [acceptedMaterial, setAcceptedMaterial] = useState('plastic');

  const groupedMaterials = useMemo(() => MATERIALS_BY_TYPE[acceptedType] || [], [acceptedType]);
  const showMaterials = acceptedType === 'A' || acceptedType === 'B';

  const submit = (event) => {
    event.preventDefault();
    onCreate({
      name,
      username,
      password,
      turn: Number(turn),
      requiredWeightKg: Number(requiredWeightKg),
      acceptedTypes: [acceptedType],
      acceptedMaterials: showMaterials ? [acceptedMaterial] : ['normal'],
    });
    setName('');
    setUsername('');
    setPassword('');
    setTurn(1);
    setRequiredWeightKg(120);
    setAcceptedType('A');
    setAcceptedMaterial('plastic');
  };

  const onTypeChange = (event) => {
    const nextType = event.target.value;
    setAcceptedType(nextType);
    const fallback = (MATERIALS_BY_TYPE[nextType] || [])[0];
    setAcceptedMaterial(fallback ? fallback.value : 'normal');
  };

  const onMaterialChange = (event) => {
    setAcceptedMaterial(event.target.value);
  };

  return h(
    'section',
    { className: 'panel company-create' },
    h('div', { className: 'panel-head' }, h('h2', null, 'Creer un compte entreprise'), h('span', null, 'Reserve e leadministrateur')),
    h(
      'form',
      { className: 'company-form', onSubmit: submit },
      field('Nom de leentreprise', name, setName, 'Entreprise eco'),
      field('Nom deutilisateur', username, setUsername, 'ecocycle'),
      field('Mot de passe', password, setPassword, 'ecocycle123', 'password'),
      field('Tour', turn, setTurn, '1', 'number'),
      field('Poids requis (Kg)', requiredWeightKg, setRequiredWeightKg, '120', 'number'),
      h(
        'label',
        null,
        'Types acceptes',
        h(
          'select',
          {
            value: acceptedType,
            className: 'rolling-select',
            onChange: onTypeChange,
          },
          TYPE_OPTIONS.map((option) => h('option', { key: option.value, value: option.value }, option.label))
        )
      ),
      showMaterials
        ? h(
            'label',
            null,
            'Materiaux acceptes',
            h(
              'select',
              {
                value: acceptedMaterial,
                className: 'rolling-select',
                onChange: onMaterialChange,
              },
              h(
                'optgroup',
                { label: `Type ${acceptedType}` },
                groupedMaterials.map((item) => h('option', { key: item.value, value: item.value }, item.label))
              )
            ),
            h('small', { className: 'field-helper' }, 'La liste des materiaux change selon le type selectionne.')
          )
        : h('div', { className: 'material-hint' }, 'Materiaux non requis pour ce type.'),
      h('button', { className: 'primary', type: 'submit', disabled: busy }, busy ? 'Enregistrement...' : 'Creer le compte')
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
      onChange: (event) => onChange(type === 'number' ? event.target.value : event.target.value),
    })
  );
}
