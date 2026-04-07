import { h, formatNumber, trendPath } from '../ui.js';

function StatCard({ title, value, subtitle, accent, series, icon }) {
  const path = trendPath(series, 260, 88, 10);
  return h(
    'article',
    { className: 'kpi-card' },
    h('div', { className: 'kpi-head' },
      h('div', { className: 'kpi-copy' }, h('p', null, title), h('strong', null, value), h('span', null, subtitle)),
      h('div', { className: 'kpi-icon', style: { borderColor: accent, color: accent } }, icon)
    ),
    h(
      'svg',
      { viewBox: '0 0 260 88', className: 'kpi-chart', preserveAspectRatio: 'none' },
      h('path', { d: path, fill: 'none', stroke: accent, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('path', { d: `${path} L 250 78 L 10 78 Z`, fill: accent, opacity: 0.08 })
    )
  );
}

export function InsightsColumn({ state, layout = 'column' }) {
  const fillLevels = state.baskets.map((basket) => basket.fillLevel);
  const fullCount = state.baskets.filter((basket) => basket.full).length;
  const typeARevenue = state.baskets.filter((basket) => basket.type === 'A').reduce((sum, basket) => sum + basket.priceEstimate, 0);
  const typeBRevenue = state.baskets.filter((basket) => basket.type === 'B').reduce((sum, basket) => sum + basket.priceEstimate, 0);

  return h(
    'div',
    { className: `insights-column ${layout === 'row' ? 'insights-row' : 'insights-stack'}` },
    h(StatCard, {
      title: 'Basket total',
      value: formatNumber(state.metrics.baskets),
      subtitle: 'All monitored baskets in Sfax',
      accent: '#26a05d',
      series: fillLevels,
      icon: '🗑️',
    }),
    h(StatCard, {
      title: 'Full baskets',
      value: formatNumber(fullCount),
      subtitle: 'Containers waiting for action',
      accent: '#e4b62a',
      series: fillLevels.map((value) => (value > 80 ? value : value / 2)),
      icon: '⚠️',
    }),
    h(StatCard, {
      title: 'Income',
      value: `${formatNumber(typeARevenue + typeBRevenue)} TND`,
      subtitle: 'Estimated from A and B',
      accent: '#1f6cf0',
      series: fillLevels.map((value) => 100 - value),
      icon: '💶',
    })
  );
}
