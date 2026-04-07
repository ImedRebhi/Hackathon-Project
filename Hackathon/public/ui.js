import React from 'https://esm.sh/react@19.2.4';

export const h = React.createElement;

export const COLORS = {
  A: '#2b6dff',
  B: '#1bbf6b',
  C: '#e3b622',
};

export const LABELS = {
  A: 'Type A',
  B: 'Type B',
  C: 'Type C',
};

export const api = (path, method = 'GET', body) =>
  fetch(path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(localStorage.getItem('authToken') ? { Authorization: `Bearer ${localStorage.getItem('authToken')}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Request failed.');
    }
    return data;
  });

const formatter = new Intl.NumberFormat('en-US');

export const formatNumber = (value) => formatter.format(value);

export const formatDate = (value) => {
  if (!value) {
    return 'n/a';
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

export const project = (point, width, height) => {
  const pad = 36;
  const minLat = 30.2;
  const maxLat = 37.8;
  const minLng = 7.5;
  const maxLng = 11.8;

  return {
    x: pad + ((point.lng - minLng) / (maxLng - minLng)) * (width - pad * 2),
    y: pad + ((maxLat - point.lat) / (maxLat - minLat)) * (height - pad * 2),
  };
};

export const badge = (text, type) => h('span', { className: `badge type-${type.toLowerCase()}` }, text);

export const trendPath = (values, width = 220, height = 80, padding = 8) => {
  if (!values.length) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  return values
    .map((value, index) => {
      const x = padding + (index / Math.max(values.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - ((value - min) / span) * (height - padding * 2);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
};

