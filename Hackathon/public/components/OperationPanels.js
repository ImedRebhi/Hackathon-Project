import { h } from '../ui.js';

export function OperationPanels({ children }) {
  return h('section', { className: 'operation-grid' }, children);
}
