import React from 'https://esm.sh/react@19.2.4';
import { h } from '../ui.js';

const { useEffect, useRef, useState } = React;

const SFAX_CENTER = { lat: 34.7318138, lng: 10.7649431 };
const SFAX_BOUNDS = [
  [34.7265, 10.7585],
  [34.7375, 10.7708],
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function materialLabel(basket) {
  const materials = Array.isArray(basket.materials) && basket.materials.length ? basket.materials.join(', ') : 'n/a';
  return `${basket.id} | Type ${basket.type} | ${materials}`;
}

function markerIconHtml({ type, full, label, role }) {
  if (role === 'truck') {
    return `
      <span class="sfax-marker sfax-marker-truck">
        <span class="sfax-marker-ring"></span>
        <span class="sfax-marker-core">&#128666;</span>
        <span class="sfax-marker-label">${escapeHtml(label || 'Camion')}</span>
      </span>
    `;
  }

  const classes = ['sfax-marker'];
  if (['A', 'B', 'C'].includes(type)) {
    classes.push(`sfax-marker-${type}`);
  }
  if (role) {
    classes.push(`sfax-marker-${role}`);
  }
  if (full) classes.push('full', 'danger-pulse');
  return `
    <span class="${classes.join(' ')}">
      ${full ? '<span class="sfax-marker-ring"></span>' : ''}
      <span class="sfax-marker-core">${escapeHtml(type)}</span>
      <span class="sfax-marker-label">${escapeHtml(label)}</span>
    </span>
  `;
}

function createDivIcon({ type, full, label, role }) {
  const L = window.L;
  const size = role === 'truck' ? [66, 74] : [54, 62];
  const anchor = role === 'truck' ? [33, 68] : [27, 58];
  const popup = role === 'truck' ? [0, -60] : [0, -48];
  return L.divIcon({
    className: 'sfax-divicon',
    html: markerIconHtml({ type, full, label, role }),
    iconSize: size,
    iconAnchor: anchor,
    popupAnchor: popup,
  });
}

function buildTooltip(basket) {
  const materials = Array.isArray(basket.materials) && basket.materials.length ? basket.materials.join(', ') : 'n/a';
  return `${basket.id} | Type ${basket.type} | ${materials}`;
}

function liveMap({ depot, baskets, alerts, editable = false, draftLocation, dirtyBaskets = [], truckAnimation = null, onPickLocation, onMoveBasket, onSavePosition }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);
  const [draftPoint, setDraftPoint] = useState(draftLocation || SFAX_CENTER);

  useEffect(() => {
    setDraftPoint(draftLocation || SFAX_CENTER);
  }, [draftLocation]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current || !window.L) {
      return;
    }

    const L = window.L;
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      minZoom: 15,
      maxZoom: 19,
      maxBounds: SFAX_BOUNDS,
      maxBoundsViscosity: 1.0,
    });

    mapInstanceRef.current = map;
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    map.fitBounds(SFAX_BOUNDS, { padding: [18, 18] });
    markerLayerRef.current = L.layerGroup().addTo(map);

    const resize = () => map.invalidateSize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(resize);

    return () => {
      window.removeEventListener('resize', resize);
      map.remove();
      mapInstanceRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markerLayerRef.current;
    const L = window.L;
    if (!map || !layer || !L) {
      return;
    }

    layer.clearLayers();

    const depotMarker = L.marker([depot.lat, depot.lng], {
      icon: createDivIcon({ type: 'D', full: false, label: 'Depot', role: 'depot' }),
      interactive: false,
    });
    depotMarker.addTo(layer);

    baskets.forEach((basket) => {
      const marker = L.marker([basket.lat, basket.lng], {
        draggable: editable,
        icon: createDivIcon({ type: basket.type, full: basket.full, label: basket.id, role: 'basket' }),
        title: buildTooltip(basket),
      });

      marker.bindTooltip(buildTooltip(basket), {
        direction: 'top',
        sticky: true,
        opacity: 0.95,
      });

      if (editable && typeof onMoveBasket === 'function') {
        marker.on('dragend', () => {
          const point = marker.getLatLng();
          onMoveBasket(basket.id, { lat: point.lat, lng: point.lng });
        });
      }

      marker.addTo(layer);
    });

    if (truckAnimation && truckAnimation.active && truckAnimation.position) {
      const truckMarker = L.marker([truckAnimation.position.lat, truckAnimation.position.lng], {
        interactive: false,
        riseOnHover: false,
        zIndexOffset: 5000,
        opacity: 1,
        icon: createDivIcon({ type: '\u{1F69A}', full: false, label: truckAnimation.currentBasketId || 'Camion', role: 'truck' }),
        title: truckAnimation.companyName ? 'Camion ' + truckAnimation.companyName : 'Camion de collecte',
      });
      truckMarker.addTo(layer);
    }

    if (editable && draftLocation) {
      const draftMarker = L.marker([draftPoint.lat, draftPoint.lng], {
        draggable: true,
        icon: createDivIcon({ type: '+', full: false, label: 'Nouveau bac', role: 'draft' }),
        title: 'Nouveau bac',
      });

      draftMarker.bindTooltip('Nouveau bac', {
        direction: 'top',
        sticky: true,
        opacity: 0.95,
      });

      draftMarker.on('dragend', () => {
        const point = draftMarker.getLatLng();
        setDraftPoint({ lat: point.lat, lng: point.lng });
        if (typeof onPickLocation === 'function') {
          onPickLocation({ lat: point.lat, lng: point.lng });
        }
      });

      draftMarker.addTo(layer);
    }

    map.off('click');
    if (editable && typeof onPickLocation === 'function') {
      map.on('click', (event) => {
        onPickLocation({ lat: event.latlng.lat, lng: event.latlng.lng });
      });
    }
  }, [depot, baskets, editable, draftLocation, draftPoint, truckAnimation, onMoveBasket, onPickLocation]);

  const saveBar = editable && dirtyBaskets.length
    ? h(
        'div',
        { className: 'map-save-bar' },
        h('span', { className: 'map-save-label' }, `${dirtyBaskets.length} bac${dirtyBaskets.length === 1 ? '' : 's'} deplace${dirtyBaskets.length === 1 ? '' : 's'} a enregistrer`),
        dirtyBaskets.map((basket) =>
          h(
            'button',
            {
              key: basket.id,
              type: 'button',
              className: 'primary map-save-button',
              disabled: typeof onSavePosition !== 'function',
              onClick: () => onSavePosition(basket.id),
            },
            `Enregistrer ${basket.id}`
          )
        )
      )
    : null;

  return h(
    'article',
    { className: 'map-panel real-map-panel' },
    h(
      'div',
      { className: 'map-panel-top' },
      h('div', null, h('p', { className: 'eyebrow small' }, 'Municipalite de Sfax'), h('h2', null, 'Municipality of Sfax live map')),
      h('div', { className: 'map-location' }, 'OpenStreetMap / Sfax')
    ),
    h(
      'div',
      { className: 'map-shell' },
      saveBar,
      truckAnimation && truckAnimation.active
        ? h(
            'div',
            { className: 'truck-live-banner' },
            h('span', { className: 'truck-live-label' }, 'Camion en mouvement'),
            h('strong', null, truckAnimation.companyName || 'Municipalite de Sfax'),
            h('small', null, truckAnimation.currentBasketId ? `Bac ${truckAnimation.currentBasketId}` : `Tour ${truckAnimation.tourId || ''}`)
          )
        : null,
      h('div', { className: 'map-alert top' }, alerts[0] ? `Alerte : ${alerts[0].message}` : 'Aucune alerte pour le moment'),
      h('div', { className: 'map-alert bottom' }, alerts[1] ? `Remarque : ${alerts[1].message}` : 'Tous les bacs sont dans la municipalite de Sfax'),
      h('div', {
        ref: mapContainerRef,
        className: 'leaflet-map sfax-map local-sfax-map',
        role: 'img',
        'aria-label': 'Carte interactive de la municipalite de Sfax',
      })
    ),
    h(
      'div',
      { className: 'map-legend' },
      h('span', { className: 'legend-chip a' }, 'Type A'),
      h('span', { className: 'legend-chip b' }, 'Type B'),
      h('span', { className: 'legend-chip c' }, 'Type C'),
      h('span', { className: 'legend-chip depot' }, 'Depot')
    )
  );
}

export const MunicipalityMap = liveMap;








