import React from 'https://esm.sh/react@19.2.4';
import { h } from '../ui.js';
import { MunicipalityMap } from './MapPanel.js';

const { useEffect, useState } = React;
const SFAX_HOME = { lat: 34.7318138, lng: 10.7649431 };
const A_SUBTYPES = ['plastic', 'aluminium', 'paper', 'sponge', 'glass', 'organic'];
const B_SUBTYPES = ['mixed'];
const C_SUBTYPES = ['normal'];

function subtypesForType(type) {
  if (type === 'A') return A_SUBTYPES;
  if (type === 'B') return B_SUBTYPES;
  return C_SUBTYPES;
}

function defaultSubtype(type) {
  return subtypesForType(type)[0];
}

function defaultMaterials(type, subtype) {
  if (type === 'A') return [subtype || 'plastic'];
  if (type === 'B') return ['mixed'];
  return ['normal'];
}

function materialLabel(material) {
  return material.charAt(0).toUpperCase() + material.slice(1);
}

function basketToDraft(basket) {
  const type = basket.type || 'A';
  const subtype = basket.subtype || defaultSubtype(type);
  return {
    name: basket.name,
    type,
    subtype,
    price: Number.isFinite(Number(basket.price)) ? String(Number(basket.price)) : '',
    weightKg: Number.isFinite(Number(basket.weightKg)) ? String(Number(basket.weightKg)) : '',
    fillLevel: basket.fillLevel,
    full: basket.full,
    materials: Array.isArray(basket.materials) && basket.materials.length ? basket.materials : defaultMaterials(type, subtype),
  };
}

function BasketRow({ basket, busy, active, moved, onSelect, onSetFill, onToggleFull, onSavePosition }) {
  const priceLabel = Number.isFinite(Number(basket.price)) && Number(basket.price) > 0 ? `${Number(basket.price)} TND` : `${basket.priceEstimate || 0} TND`;
  const weightLabel = Number.isFinite(Number(basket.weightKg)) ? `${Number(basket.weightKg)} kg` : 'N/A';
  return h(
    'article',
    { className: 'sim-card ' + (basket.full ? 'full ' : '') + (active ? 'active ' : '') + (moved ? 'moved' : '') },
    h('div', { className: 'sim-top' }, h('strong', null, basket.id), h('span', null, `Type ${basket.type} · ${basket.subtype || 'n/a'}`)),
    h('p', null, basket.name),
    h(
      'div',
      { className: 'sim-chips' },
      h('span', null, priceLabel),
      h('span', null, weightLabel),
      h('span', null, basket.full ? 'Plein' : 'Pas plein')
    ),
    moved ? h('div', { className: 'position-note' }, 'La position a change. Enregistrez la position pour la conserver.') : null,
    h('div', { className: 'sim-row-actions' },
      h('button', { className: active ? 'secondary' : 'ghost', type: 'button', disabled: busy, onClick: () => onSelect(basket) }, active ? 'En cours edition' : 'Modifier'),
      h('button', {
        className: basket.full ? 'secondary' : 'ghost',
        type: 'button',
        disabled: busy,
        onClick: () => onToggleFull(basket.id, !basket.full),
      }, basket.full ? 'Marquer non plein' : 'Marquer plein'),
      moved ? h('button', {
        className: 'primary save-position',
        type: 'button',
        disabled: busy,
        onClick: () => onSavePosition(basket.id),
      }, 'Enregistrer la position') : null
    ),
    h('input', {
      type: 'range',
      min: 0,
      max: 100,
      value: basket.fillLevel,
      disabled: busy,
      onChange: (event) => onSetFill(basket.id, Number(event.target.value)),
    })
  );
}

export function StatusSimulator({ baskets, state, busy, onSetFill, onToggleFull, onCreateBasket, onUpdateBasket, onSavePosition, onMoveBasket }) {
  const [editingId, setEditingId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState(() => ({
    name: 'Nouveau bac de Sfax',
    type: 'A',
    subtype: defaultSubtype('A'),
    price: '',
    weightKg: '',
    fillLevel: 0,
    full: false,
    materials: defaultMaterials('A', defaultSubtype('A')),
  }));
  const [location, setLocation] = useState(() => ({ ...SFAX_HOME }));
  const [pendingMoves, setPendingMoves] = useState({});

  useEffect(() => {
    if (editingId) {
      const basket = baskets.find((item) => item.id === editingId);
      if (basket) {
        setDraft(basketToDraft(basket));
        setLocation({ lat: basket.lat, lng: basket.lng });
      }
    }
  }, [editingId, baskets]);

  const selectBasket = (basket) => {
    setEditingId(basket.id);
    setCreateOpen(true);
    setDraft(basketToDraft(basket));
    setLocation({ lat: basket.lat, lng: basket.lng });
  };

  const openCreateMenu = () => {
    const initialSubtype = defaultSubtype('A');
    setEditingId(null);
    setCreateOpen(true);
    setDraft({
      name: 'Nouveau bac de Sfax',
      type: 'A',
      subtype: initialSubtype,
      price: '',
      weightKg: '',
      fillLevel: 0,
      full: false,
      materials: defaultMaterials('A', initialSubtype),
    });
    setLocation({ ...SFAX_HOME });
  };

  const closeCreateMenu = () => {
    if (!editingId) {
      setCreateOpen(false);
    }
  };

  const resetDraft = () => {
    const initialSubtype = defaultSubtype('A');
    setEditingId(null);
    setDraft({
      name: 'Nouveau bac de Sfax',
      type: 'A',
      subtype: initialSubtype,
      price: '',
      weightKg: '',
      fillLevel: 0,
      full: false,
      materials: defaultMaterials('A', initialSubtype),
    });
    setLocation({ ...SFAX_HOME });
  };

  const moveBasket = (basketId, coords) => {
    setPendingMoves((current) => ({ ...current, [basketId]: coords }));
    if (editingId === basketId) {
      setLocation(coords);
    }
    if (typeof onMoveBasket === 'function') {
      onMoveBasket(basketId, coords);
    }
  };

  const savePosition = async (basketId) => {
    const coords = pendingMoves[basketId];
    if (!coords || typeof onSavePosition !== 'function') {
      return;
    }
    setPendingMoves((current) => {
      const next = { ...current };
      delete next[basketId];
      return next;
    });
    if (editingId === basketId) {
      setLocation(coords);
    }
    await onSavePosition(basketId, coords);
  };

  const submit = (event) => {
    event.preventDefault();
    const payload = {
      name: draft.name,
      type: draft.type,
      subtype: draft.subtype,
      price: draft.price === '' ? null : Number(draft.price),
      weightKg: draft.weightKg === '' ? null : Number(draft.weightKg),
      fillLevel: Number(draft.fillLevel) || 0,
      full: draft.full,
      lat: location.lat,
      lng: location.lng,
      materials: defaultMaterials(draft.type, draft.subtype),
      municipality: 'Sfax',
    };
    if (editingId && typeof onUpdateBasket === 'function') {
      onUpdateBasket(editingId, payload);
      return;
    }
    if (typeof onCreateBasket === 'function') {
      onCreateBasket(payload);
      setCreateOpen(false);
    }
  };

  const showCreateForm = createOpen || editingId !== null;

  return h(
    'div',
    { className: 'simulator-layout' },
    h(
      'div',
      { className: 'simulator-column' },
      h(
        'section',
        { className: 'panel simulator-panel' },
        h('div', { className: 'panel-head' },
          h('h2', null, editingId ? 'Modifier le bac' : 'Ajouter un bac'),
          editingId ? h('span', null, 'Choisissez le type et deplacez la position') : h('button', { className: 'ghost', type: 'button', onClick: createOpen ? closeCreateMenu : openCreateMenu }, createOpen ? 'Fermer le menu' : 'Ouvrir le menu')
        ),
        showCreateForm
          ? h(
              'form',
              { className: 'create-form', onSubmit: submit },
              h('label', null, h('span', null, 'Nom du bac'), h('input', {
                type: 'text',
                value: draft.name,
                disabled: busy,
                onChange: (event) => setDraft((current) => ({ ...current, name: event.target.value })),
              })),
              h('label', null, h('span', null, 'Type du bac'), h('select', {
                value: draft.type,
                disabled: busy,
                onChange: (event) => {
                  const nextType = event.target.value;
                  const nextSubtype = defaultSubtype(nextType);
                  setDraft((current) => ({
                    ...current,
                    type: nextType,
                    subtype: nextSubtype,
                    materials: defaultMaterials(nextType, nextSubtype),
                  }));
                },
              },
                h('option', { value: 'A' }, 'Type A'),
                h('option', { value: 'B' }, 'Type B'),
                h('option', { value: 'C' }, 'Type C')
              )),
              h('label', null, h('span', null, 'Sous-type'), h('select', {
                value: draft.subtype,
                disabled: busy,
                onChange: (event) => {
                  const nextSubtype = event.target.value;
                  setDraft((current) => ({
                    ...current,
                    subtype: nextSubtype,
                    materials: defaultMaterials(current.type, nextSubtype),
                  }));
                },
              },
                subtypesForType(draft.type).map((subtype) => h('option', { key: subtype, value: subtype }, materialLabel(subtype)))
              )),
              h('label', null, h('span', null, 'Prix'), h('input', {
                type: 'number',
                min: 0,
                step: '1',
                value: draft.price,
                disabled: busy,
                onChange: (event) => setDraft((current) => ({ ...current, price: event.target.value })),
              })),
              h('label', null, h('span', null, 'Poids (Kg)'), h('input', {
                type: 'number',
                min: 0,
                step: '0.1',
                value: draft.weightKg,
                disabled: busy,
                onChange: (event) => setDraft((current) => ({ ...current, weightKg: event.target.value })),
              })),
              h('label', null, h('span', null, 'Niveau de remplissage'), h('input', {
                type: 'range',
                min: 0,
                max: 100,
                value: draft.fillLevel,
                disabled: busy,
                onChange: (event) => setDraft((current) => ({ ...current, fillLevel: Number(event.target.value) })),
              })),
              h('div', { className: 'sim-mini' }, h('span', null, 'Niveau de simulation'), h('strong', null, draft.fillLevel + '%')),
              h(
                'div',
                { className: 'location-box' },
                h('span', null, 'Position selectionnee'),
                h('strong', null, location.lat.toFixed(5) + ', ' + location.lng.toFixed(5)),
                h('small', null, 'Deplacez le marqueur du bac ou cliquez sur la carte de Sfax pour changer la position.')
              ),
              editingId && pendingMoves[editingId]
                ? h(
                    'button',
                    {
                      className: 'primary save-position form-save-position',
                      type: 'button',
                      disabled: busy,
                      onClick: () => savePosition(editingId),
                    },
                    'Enregistrer la position'
                  )
                : null,
              h('div', { className: 'sim-row-actions' },
                h('button', { className: 'primary', type: 'submit', disabled: busy }, editingId ? 'Enregistrer les modifications' : 'Ajouter le bac'),
                h('button', { className: 'ghost', type: 'button', disabled: busy, onClick: resetDraft }, 'Nouveau bac')
              )
            )
          : h('div', { className: 'collapsed-menu' }, 'Ouvrez le menu pour ajouter un nouveau bac. Vous pouvez toujours modifier les bacs existants ci-dessous.')
      ),
      h(
        'section',
        { className: 'panel simulator-panel list-panel' },
        h('div', { className: 'panel-head' }, h('h2', null, 'editeur de bacs'), h('span', null, 'Selectionnez un bac e remplacer')),
        h(
          'div',
          { className: 'sim-list' },
          baskets.map((basket) =>
            h(BasketRow, {
              key: basket.id,
              basket,
              busy,
              active: editingId === basket.id,
              moved: Boolean(pendingMoves[basket.id]),
              onSelect: selectBasket,
              onSetFill,
              onToggleFull,
              onSavePosition: savePosition,
            })
          )
        )
      )
    ),
    h(
      'section',
      { className: 'simulator-map-column' },
      h(MunicipalityMap, {
        depot: state.depot,
        baskets,
        alerts: state.alerts,
        editable: true,
        draftLocation: location,
        dirtyBaskets: baskets.filter((basket) => Boolean(pendingMoves[basket.id])),
        onPickLocation: setLocation,
        onMoveBasket,
        onSavePosition: savePosition,
      })
    )
  );
}
