import { h } from '../ui.js';

export function StatsGrid({ items }) {
  return h('section', { className: 'stats-grid' }, items.map((item) => h('article', { className: 'metric', key: item.title }, h('p', null, item.title), h('strong', null, item.value), h('span', null, item.subtitle))));
}
