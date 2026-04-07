import React from 'https://esm.sh/react@19.2.4';
import { createRoot } from 'https://esm.sh/react-dom@19.2.4/client';
import { api, h } from './ui.js';
import { MunicipalityMap } from './components/MapPanel.js';
import { StatusSimulator } from './components/StatusSimulator.js';
import { BasketTable } from './components/BasketTable.js';
import { CompaniesPanel } from './components/CompaniesPanel.js';
import { CompanyCreateForm } from './components/CompanyCreateForm.js';
import { RamasseursPanel } from './components/RamasseursPanel.js';
import { ManagementPanel } from './components/ManagementPanel.js';
import { CompanyDashboard } from './components/CompanyDashboard.js';
import { LoginPage } from './components/LoginPage.js';
import { ReclamationsPanel } from './components/ReclamationsPanel.js';
import { OptimizationPanel } from './components/OptimizationPanel.js';
import { AlertsPanel } from './components/AlertsPanel.js';

const { useEffect, useRef, useState } = React;

function Header({ onLogout }) {
  return h(
    'header',
    { className: 'brand-header' },
    h(
      'div',
      { className: 'brand-copy compact' },
      h('p', { className: 'eyebrow' }, 'Smart municipality dashboard'),
      h('h1', null, 'Municipality of Sfax')
    ),
    onLogout ? h('button', { className: 'ghost header-logout', type: 'button', onClick: onLogout }, 'Logout') : null
  );
}

const NAV_ITEMS = [
  { key: 'overview', label: 'Apercu', icon: '⌂' },
  { key: 'baskets', label: 'Bacs', icon: '🗑' },
  { key: 'companies', label: 'Companies', icon: '🏢' },
  { key: 'ramasseurs', label: 'Ramasseurs', icon: '🚚' },
  { key: 'reclamations', label: 'Rec', icon: '✉' },
  { key: 'income', label: 'Income', icon: '€' },
  { key: 'trucks', label: 'Trucks', icon: '🚚' },
  { key: 'workers', label: 'Workers', icon: '👥' },
  { key: 'optimization', label: 'Route', icon: '⇄' },
  { key: 'alerts', label: 'Alerts', icon: '!' },
];

function RightRail({ activeSection, onChangeSection }) {
  return h(
    'aside',
    { className: 'right-rail admin-rail' },
    h(
      'nav',
      { className: 'section-nav compact', 'aria-label': 'Sections administrateur' },
      NAV_ITEMS.map((item) =>
        h(
          'button',
          {
            key: item.key,
            type: 'button',
            className: `section-nav-item compact ${activeSection === item.key ? 'active' : ''}`,
            onClick: () => onChangeSection(item.key),
            title: item.label,
            'aria-label': item.label,
          },
          h('span', { className: 'section-nav-icon' }, item.icon)
        )
      )
    )
  );

}

function renderAdminWorkspace({ section, state, busy, onCreateCompany, onUpdateCompany, onCreateRamasseur, onCreateTruck, onUpdateTruck, onDeleteTruck, onCreateWorker, onUpdateWorker, onDeleteWorker, onComplete, onDispatch }) {
  switch (section) {
    case 'overview':
      return h(
        'div',
        { className: 'workspace-stack' },
        h(
          'section',
          { className: 'panel workspace-panel' },
          h('div', { className: 'panel-head' }, h('h2', null, 'Apercu'), h('span', null, 'Municipalite de Sfax')),
          h(
            'div',
            { className: 'list' },
            h('div', { className: 'list-item' }, h('div', null, h('strong', null, 'Bacs surveilles'), h('p', null, String(state.metrics.baskets))), h('span', { className: 'badge info' }, 'Sfax only')),
            h('div', { className: 'list-item' }, h('div', null, h('strong', null, 'Alertes pleines'), h('p', null, String(state.metrics.fullSignals))), h('span', { className: 'badge warning' }, 'A et B')),
            h('div', { className: 'list-item' }, h('div', null, h('strong', null, 'Reclamations'), h('p', null, String(state.metrics.reclamations))), h('span', { className: 'badge info' }, 'file')),
            h('div', { className: 'list-item' }, h('div', null, h('strong', null, 'Revenus'), h('p', null, `${state.summary.income} TND`)), h('span', { className: 'badge success' }, 'A et B'))
          )
        ),
        h(
          'section',
          { className: 'panel workspace-panel' },
          h('div', { className: 'panel-head' }, h('h2', null, 'Instructions'), h('span', null, 'Flux municipal')),
          h('p', { className: 'empty' }, 'Use the navigation on the right to manage baskets, companies, reclamations, income, trucks, workers, optimization, and alerts.'),
          h('p', { className: 'overview-note' }, 'The Sfax map in the center stays synchronized with basket moves and new placements from the simulator.')
        )
      );
    case 'baskets':
      return h(BasketTable, { baskets: state.baskets });
    case 'companies':
      return h(
        'div',
        { className: 'workspace-stack' },
        h(CompanyCreateForm, { busy, onCreate: onCreateCompany }),
        h(CompaniesPanel, { companies: state.companies, onUpdateCompany })
      );
    case 'ramasseurs':
      return h(RamasseursPanel, { ramasseurs: state.ramasseurs || [], busy, onCreateRamasseur });
    case 'reclamations':
      return h(
        'div',
        { className: 'workspace-stack' },
        h(
          'section',
          { className: 'panel workspace-panel' },
          h('div', { className: 'panel-head' }, h('h2', null, 'Reclamations'), h('span', null, 'Envoyer les dossiers en attente')),
          h(
            'button',
            { className: 'primary', type: 'button', onClick: onDispatch, disabled: busy },
            'Dispatch reclamations en attente'
          )
        ),
        h(ReclamationsPanel, { reclamations: state.reclamations, busy, onComplete })
      );
    case 'income':
      return h(ManagementPanel, { view: 'income', income: state.incomeBreakdown, busy });
    case 'trucks':
      return h(ManagementPanel, { view: 'trucks', trucks: state.trucks, busy, onCreateTruck, onUpdateTruck, onDeleteTruck });
    case 'workers':
      return h(ManagementPanel, { view: 'workers', workers: state.workers, busy, onCreateWorker, onUpdateWorker, onDeleteWorker });
    case 'optimization':
      return h(OptimizationPanel, { optimization: state.optimization });
    case 'alerts':
      return h(AlertsPanel, { alerts: state.alerts });
    default:
      return h('section', { className: 'panel workspace-panel' }, h('div', { className: 'panel-head' }, h('h2', null, 'Selectionnez une section'), h('span', null, 'Barre de navigation a droite')), h('p', { className: 'empty' }, 'Choisissez une section pour afficher son contenu.'));
  }
}

function AdminDashboard({ state, busy, activeSection, onChangeSection, onCreateCompany, onUpdateCompany, onCreateRamasseur, onCreateTruck, onUpdateTruck, onDeleteTruck, onCreateWorker, onUpdateWorker, onDeleteWorker, onComplete, onDispatch, onLogout, truckAnimation }) {
  return h(
    'div',
    { className: 'shell app-frame' },
    h(Header, { state, onLogout }),
    h(
      'section',
      { className: 'dashboard-top admin-dashboard' },
      h(
        'div',
        { className: 'admin-content-column' },
        h(MunicipalityMap, { depot: state.depot, baskets: state.baskets, alerts: state.alerts, truckAnimation }),
        h(
          'section',
          { className: 'panel workspace-panel admin-workspace-panel' },
          renderAdminWorkspace({
            section: activeSection,
            state,
            busy,
            onCreateCompany,
            onCreateRamasseur,
            onCreateTruck,
            onUpdateTruck,
            onDeleteTruck,
            onCreateWorker,
            onUpdateWorker,
            onDeleteWorker,
            onComplete,
            onDispatch,
          })
        )
      ),
      h(RightRail, {
        activeSection,
        onChangeSection,
      })
    )
  );
}

function SimulatorPage({ state, busy, message, onSetFill, onToggleFull, onCreateBasket, onUpdateBasket, onMoveBasket, onSavePosition, onLogout }) {
  return h(
    'div',
    { className: 'shell app-frame' },
    h(Header, { state, onLogout }),
    h(
      'section',
      { className: 'simulator-page' },
      h(StatusSimulator, {
        baskets: state.baskets,
        state,
        busy,
        onSetFill,
        onToggleFull,
        onCreateBasket,
        onUpdateBasket,
        onMoveBasket,
        onSavePosition,
      }),
      h(
        'div',
        { className: 'simulator-help panel' },
        h('div', { className: 'panel-head' }, h('h2', null, 'Simulateur uniquement'), h('span', null, 'Creer et placer des bacs dans Sfax')),
        h('p', { className: 'empty' }, 'Use the form to create a basket, then click the map to choose its exact position inside Sfax.'),
        h('p', { className: 'overview-note' }, message)
      )
    )
  );
}

function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [auth, setAuth] = useState({ ready: false, role: null, user: null });
  const [dashboard, setDashboard] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Simulateur pret.');
  const [loginRole, setLoginRole] = useState(pathname === '/company' ? 'company' : 'admin');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeSection, setActiveSection] = useState('overview');
  const syncChannelRef = useRef(null);
  const animationTimerRef = useRef(null);
  const [truckAnimation, setTruckAnimation] = useState(null);

  const navigate = (next, replace = false) => {
    if (replace) {
      window.history.replaceState({}, '', next);
    } else {
      window.history.pushState({}, '', next);
    }
    setPathname(next);
  };

  const loadDashboard = async (role = auth.role) => {
    if (role === 'admin') {
      const next = await api('/api/state');
      setDashboard(next);
      return next;
    }
    if (role === 'company') {
      const next = await api('/api/company/dashboard');
      setDashboard(next);
      return next;
    }
    return null;
  };

  const publishSync = (payload) => {
    if (syncChannelRef.current) {
      syncChannelRef.current.postMessage(payload);
      return;
    }
    try {
      localStorage.setItem('sfax-dashboard-sync', JSON.stringify({ ...payload, stamp: Date.now() }));
      localStorage.removeItem('sfax-dashboard-sync');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);

    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('sfax-dashboard-sync') : null;
    syncChannelRef.current = channel;

    const handleSync = (payload) => {
      if (payload.type === 'basket-moved' && payload.basketId && payload.coords) {
        setDashboard((current) =>
          current
            ? {
                ...current,
                baskets: current.baskets.map((basket) =>
                  basket.id === payload.basketId ? { ...basket, lat: payload.coords.lat, lng: payload.coords.lng } : basket
                ),
              }
            : current
        );
      }
      if (payload.type === 'refresh') {
        refreshDashboard().catch(() => {});
      }
    };

    const onStorage = (event) => {
      if (event.key !== 'sfax-dashboard-sync' || !event.newValue) return;
      try {
        handleSync(JSON.parse(event.newValue));
      } catch {
        // ignore
      }
    };

    window.addEventListener('storage', onStorage);
    if (channel) channel.onmessage = (event) => handleSync(event.data || {});

    api('/api/me')
      .then((data) => {
        if (data.authenticated) {
          setAuth({ ready: true, role: data.role, user: data.user });
          setLoginRole(data.role);
          const target = data.role === 'company' ? '/company' : '/admin';
          if (window.location.pathname !== target && window.location.pathname !== '/simulator') {
            navigate(target, true);
          }
        } else {
          localStorage.removeItem('authToken');
          setAuth({ ready: true, role: null, user: null });
        }
      })
      .catch(() => {
        localStorage.removeItem('authToken');
        setAuth({ ready: true, role: null, user: null });
      });

    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, []);

  useEffect(() => {
    if (!auth.ready || !auth.role) {
      setDashboard(null);
      return;
    }
    if (auth.role === 'admin' && pathname === '/company') {
      navigate('/admin', true);
      return;
    }
    if (auth.role === 'company' && (pathname === '/admin' || pathname === '/simulator')) {
      navigate('/company', true);
      return;
    }
    loadDashboard(auth.role).catch((error) => setMessage(error.message));
  }, [auth.ready, auth.role]);

  useEffect(() => {
    if (!auth.ready || !auth.role || auth.role !== 'admin') {
      return undefined;
    }
    const timer = window.setInterval(() => {
      refreshDashboard().catch(() => {});
    }, 1000);
    return () => window.clearInterval(timer);
  }, [auth.ready, auth.role, pathname]);

  useEffect(() => {
    if (auth.role === 'admin' && pathname === '/') navigate('/admin', true);
    if (auth.role === 'company' && pathname === '/') navigate('/company', true);
    if (auth.role && pathname === '/login') navigate(auth.role === 'company' ? '/company' : '/admin', true);
  }, [pathname, auth.role]);

  const login = async () => {
    setBusy(true);
    setLoginError('');
    try {
      const result = await api('/api/auth/login', 'POST', {
        role: loginRole,
        username: loginUsername,
        password: loginPassword,
      });
      localStorage.setItem('authToken', result.token);
      setAuth({ ready: true, role: result.role, user: result.user });
      const target = result.role === 'company' ? '/company' : '/admin';
      navigate(target, true);
      await loadDashboard(result.role);
      setMessage(`${result.role === 'admin' ? 'Administrateur' : 'Entreprise'} connexion reussie.`);
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await api('/api/auth/logout', 'POST');
    } catch {
      // ignore
    }
    localStorage.removeItem('authToken');
    setAuth({ ready: true, role: null, user: null });
    setDashboard(null);
    setLoginUsername('');
    setLoginPassword('');
    navigate('/login', true);
  };

  const moveBasketLocally = (basketId, coords) => {
    setDashboard((current) =>
      current
        ? {
            ...current,
            baskets: current.baskets.map((basket) =>
              basket.id === basketId ? { ...basket, lat: coords.lat, lng: coords.lng } : basket
            ),
          }
        : current
    );
    publishSync({ type: 'basket-moved', basketId, coords });
  };

  const refreshDashboard = async () => {
    const next = await loadDashboard();
    setDashboard(next);
  };

  const run = async (fn, okMessage) => {
    setBusy(true);
    try {
      const result = await fn();
      if (result?.state) {
        setDashboard(result.state);
      } else {
        await refreshDashboard();
      }
      publishSync({ type: 'refresh' });
      setMessage(okMessage);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const isSimulator = pathname === '/simulator';
  const shouldShowLogin = !auth.role || pathname === '/' || (pathname === '/company' && auth.role !== 'company') || (pathname === '/admin' && auth.role !== 'admin') || (pathname === '/simulator' && auth.role !== 'admin');

  if (!auth.ready) {
    return h('div', { className: 'shell loading' }, h('p', null, 'Chargement...'));
  }

  if (shouldShowLogin) {
    return h(LoginPage, {
      role: loginRole,
      username: loginUsername,
      password: loginPassword,
      busy,
      error: loginError,
      onChangeRole: setLoginRole,
      onChangeUsername: setLoginUsername,
      onChangePassword: setLoginPassword,
      onSubmit: login,
    });
  }

  if (!dashboard) {
    return h('div', { className: 'shell loading' }, h('p', null, 'Chargement du tableau de bord...'));
  }

  if (auth.role === 'company') {
    return h(CompanyDashboard, { dashboard, onLogout: logout });
  }

  
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const lerp = (from, to, ratio) => from + ((to - from) * ratio);

  const animateTruckTravel = async (from, to, meta, durationMs = 1200) => {
    const frames = Math.max(8, Math.round(durationMs / 50));
    const wait = Math.max(16, Math.round(durationMs / frames));
    for (let frame = 1; frame <= frames; frame += 1) {
      const ratio = frame / frames;
      setTruckAnimation({
        active: true,
        tourId: meta.tourId,
        type: meta.type,
        companyName: meta.companyName,
        position: {
          lat: lerp(from.lat, to.lat, ratio),
          lng: lerp(from.lng, to.lng, ratio),
        },
        currentBasketId: meta.currentBasketId,
      });
      await sleep(wait);
    }
  };

  const dispatchRecommendations = async () => {
    setBusy(true);
    try {
      const result = await api('/api/reclamations/dispatch', 'POST');
      if (result?.state) {
        setDashboard(result.state);
      }
      const tours = Array.isArray(result?.animation) ? result.animation : [];
      if (!tours.length) {
        setMessage('Aucune reclamation active a dispatcher.');
        return;
      }
      const mapDepot = dashboard?.depot || result?.state?.depot || { lat: 34.7318138, lng: 10.7639602 };
      for (const tour of tours) {
        const steps = Array.isArray(tour.steps) ? tour.steps : [];
        if (!steps.length) {
          setTruckAnimation({
            active: true,
            tourId: tour.tourId,
            type: tour.type,
            companyName: tour.companyName,
            position: { lat: mapDepot.lat, lng: mapDepot.lng },
            currentBasketId: 'Depot',
          });
          await sleep(500);
          continue;
        }

        let previous = null;
        for (let index = 0; index < steps.length; index += 1) {
          const step = steps[index];
          const currentPosition = { lat: step.lat, lng: step.lng };

          if (index === 0) {
            setTruckAnimation({
              active: true,
              tourId: tour.tourId,
              type: tour.type,
              companyName: tour.companyName,
              position: currentPosition,
              currentBasketId: step.basketId,
            });
            await sleep(400);
          } else {
            await animateTruckTravel(previous, currentPosition, {
              tourId: tour.tourId,
              type: tour.type,
              companyName: tour.companyName,
              currentBasketId: step.basketId,
            });
          }

          setTruckAnimation({
            active: true,
            tourId: tour.tourId,
            type: tour.type,
            companyName: tour.companyName,
            position: currentPosition,
            currentBasketId: step.basketId,
          });
          await sleep(step.waitMs || 2000);
          if (tour.reclamationIds && tour.reclamationIds[index]) {
            const completion = await api(`/api/reclamations/${tour.reclamationIds[index]}/complete`, 'POST');
            if (completion?.state) {
              setDashboard(completion.state);
            }
            publishSync({ type: 'refresh' });
          }
          previous = currentPosition;
        }
      }
      setTruckAnimation(null);
      await refreshDashboard();
      setMessage('Reclamations envoyees et bacs collectes.');
      publishSync({ type: 'refresh' });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setTruckAnimation(null);
      setBusy(false);
    }
  };
  if (isSimulator) {
    return h(SimulatorPage, {
      state: dashboard,
      busy,
      message,
      onSetFill: (basketId, fillLevel) => run(() => api(`/api/baskets/${basketId}/set-fill`, 'POST', { fillLevel }), `Bac ${basketId} regle a ${fillLevel} %.`),
      onToggleFull: (basketId, full) => run(() => api(`/api/baskets/${basketId}/toggle-full`, 'POST', { full }), `Bac ${basketId} statut modifie.`),
      onCreateBasket: (payload) => run(async () => { const result = await api('/api/baskets', 'POST', payload); publishSync({ type: 'refresh' }); return result; }, 'Bac cree et place sur la carte.'),
      onUpdateBasket: (basketId, payload) => run(() => api(`/api/baskets/${basketId}`, 'PATCH', payload), 'Bac mis a jour.'),
      onMoveBasket: moveBasketLocally,
      onSavePosition: (basketId, coords) => run(() => api(`/api/baskets/${basketId}`, 'PATCH', coords), 'Position du bac enregistree.'),
      onLogout: logout,
      truckAnimation,
    });
  }

  return h(AdminDashboard, {
    state: dashboard,
    busy,
    activeSection,
    onChangeSection: setActiveSection,
    onCreateCompany: (payload) => run(async () => { const result = await api('/api/companies', 'POST', payload); publishSync({ type: 'refresh' }); return result; }, 'Compte entreprise cree.'),
    onUpdateCompany: (companyId, payload) => run(async () => { const result = await api('/api/companies/' + companyId, 'PATCH', payload); publishSync({ type: 'refresh' }); return result; }, 'Compte entreprise mis a jour.'),
    onCreateRamasseur: (payload) => run(async () => { const result = await api('/api/ramasseurs', 'POST', payload); publishSync({ type: 'refresh' }); return result; }, 'Compte ramasseur cree.'),
    truckAnimation,
    onCreateTruck: (payload) => run(() => api('/api/trucks', 'POST', payload), 'Camion ajoute.'),
    onUpdateTruck: (truckId, payload) => run(() => api(`/api/trucks/${truckId}`, 'PATCH', payload), 'Camion mis a jour.'),
    onDeleteTruck: (truckId) => run(() => api(`/api/trucks/${truckId}`, 'DELETE'), 'Camion supprime.'),
    onCreateWorker: (payload) => run(() => api('/api/workers', 'POST', payload), 'Agent ajoute.'),
    onUpdateWorker: (workerId, payload) => run(() => api(`/api/workers/${workerId}`, 'PATCH', payload), 'Agent mis a jour.'),
    onDeleteWorker: (workerId) => run(() => api(`/api/workers/${workerId}`, 'DELETE'), 'Agent supprime.'),
    onComplete: (reclamationId) => run(() => api(`/api/reclamations/${reclamationId}/complete`, 'POST'), `Reclamation ${reclamationId} cloturee.`),
    onDispatch: dispatchRecommendations,
    onLogout: logout,
    truckAnimation,
  });
}

createRoot(document.getElementById('root')).render(h(App));




















