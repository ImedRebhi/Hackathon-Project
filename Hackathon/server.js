const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const STATE_FILE = path.join(ROOT, 'data', 'state.json');

const MATERIAL_PRICES = {
  plastic: 240,
  aluminium: 620,
  paper: 170,
  sponge: 90,
  glass: 130,
  organic: 60,
};

const MATERIAL_POINTS = {
  plastic: 10,
  aluminium: 14,
  paper: 8,
  sponge: 5,
  glass: 9,
  organic: 16,
  mixed: 6,
  normal: 0,
};

const MATERIAL_CODES = {
  plastic: 'P1',
  organic: 'P2',
  paper: 'P3',
  aluminium: 'P4',
  glass: 'P5',
  sponge: 'P6',
  mixed: 'PX',
  normal: 'PN',
};

const TYPE_COLORS = {
  A: '#2b6dff',
  B: '#1bbf6b',
  C: '#f5c518',
};

const THRESHOLD = {
  A: 85,
  B: 80,
  C: 90,
};

const SFAX_BOUNDS = {
  minLat: 34.7265,
  maxLat: 34.7375,
  minLng: 10.7585,
  maxLng: 10.7708,
};

const ADMIN_ACCOUNT = {
  username: 'admin',
  password: 'admin123',
  name: 'Administrateur de la municipalit... de Sfax',
};

const DEFAULT_COMPANY_ACCOUNTS = {
  'cmp-01': { username: 'ecocycle', password: 'ecocycle123' },
  'cmp-02': { username: 'biopack', password: 'biopack123' },
  'cmp-03': { username: 'mixedflow', password: 'mixedflow123' },
};

const sessions = new Map();

function buildInitialState() {
  return {
  depot: { name: 'Sfax Municipality Depot', lat: 34.7318138, lng: 10.7649431 },
  baskets: [
    { id: 'A-01', name: 'Sfax Medina North', municipality: 'Sfax', lat: 34.7332, lng: 10.7631, type: 'A', full: true, fillLevel: 96, materials: ['plastic', 'paper', 'glass'], reclamationId: 'rec-001' },
    { id: 'A-02', name: 'Sfax Medina East', municipality: 'Sfax', lat: 34.7309, lng: 10.7683, type: 'A', full: false, fillLevel: 44, materials: ['plastic', 'aluminium'], reclamationId: null },
    { id: 'B-01', name: 'Sfax Central', municipality: 'Sfax', lat: 34.7318, lng: 10.7649, type: 'B', full: true, fillLevel: 91, materials: ['mixed'], reclamationId: 'rec-002' },
    { id: 'B-02', name: 'Sfax Harbor', municipality: 'Sfax', lat: 34.7297, lng: 10.7668, type: 'B', full: false, fillLevel: 57, materials: ['mixed'], reclamationId: null },
    { id: 'C-01', name: 'Sfax North Road', municipality: 'Sfax', lat: 34.7341, lng: 10.7671, type: 'C', full: true, fillLevel: 94, materials: ['normal'], reclamationId: null },
    { id: 'C-02', name: 'Sfax West District', municipality: 'Sfax', lat: 34.7289, lng: 10.7612, type: 'C', full: false, fillLevel: 38, materials: ['normal'], reclamationId: null },
    { id: 'C-03', name: 'Sfax South District', municipality: 'Sfax', lat: 34.7278, lng: 10.7692, type: 'C', full: false, fillLevel: 22, materials: ['normal'], reclamationId: null },
  ],
  companies: [
    { id: 'cmp-01', name: 'EcoCycle Tunisia', username: 'ecocycle', password: 'ecocycle123', acceptedTypes: ['A'], acceptedMaterials: ['plastic', 'aluminium', 'paper', 'glass'], requiredWeightKg: 120, turn: 1, active: true },
    { id: 'cmp-02', name: 'BioPack Recovery', username: 'biopack', password: 'biopack123', acceptedTypes: ['A'], acceptedMaterials: ['organic', 'sponge', 'paper'], requiredWeightKg: 100, turn: 2, active: true },
    { id: 'cmp-03', name: 'MixedFlow Services', username: 'mixedflow', password: 'mixedflow123', acceptedTypes: ['B'], acceptedMaterials: ['mixed'], requiredWeightKg: 140, turn: 1, active: true },
  ],
  trucks: [
    { id: 'trk-01', driver: 'Amine', capacity: 12, available: true, base: 'Sfax' },
    { id: 'trk-02', driver: 'Nour', capacity: 10, available: true, base: 'Sfax' },
  ],
  workers: [
    { id: 'wrk-01', name: 'Hatem', role: 'Supervisor' },
    { id: 'wrk-02', name: 'Meriem', role: 'R...partiteur' },
    { id: 'wrk-03', name: 'Yassine', role: 'Chauffeur de camion' },
  ],
  reclamations: [
    { id: 'rec-001', basketId: 'A-01', companyId: 'cmp-01', status: 'sent', requestedAt: new Date(Date.now() - 1000 * 60 * 54).toISOString(), sentAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(), note: 'R...clamation de type A avec tri requis.' },
    { id: 'rec-002', basketId: 'B-01', companyId: 'cmp-03', status: 'pending', requestedAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(), sentAt: null, note: 'En attente de la confirmation du tour de l...entreprise.' },
  ],
  users: [],
  ramasseurs: [],
  userReclamations: [],
  sequences: { basketCounter: 4, reclamationCounter: 3, companyCounter: 4, truckCounter: 3, workerCounter: 4, userCounter: 0, ramasseurCounter: 0, userBasketCounter: 0, userReclamationCounter: 0 },
  depotStock: { A: 0, B: 0, C: 0 },
  turnPointer: { A: 0, B: 0 },
  };
}

function normalizeToSfax(nextState) {
  if (!nextState || !Array.isArray(nextState.baskets)) {
    return nextState;
  }

  nextState.depot = nextState.depot || {};
  nextState.depot.name = 'Sfax Municipality Depot';
  nextState.depot.lat = 34.7318138;
  nextState.depot.lng = 10.7649431;
  nextState.baskets = nextState.baskets.map((basket) => {
    const subtype = normalizeBasketSubtype(basket.type, basket.subtype, basket.materials);
    const price = Number(basket.price);
    const weightKg = Number(basket.weightKg);
    return {
      ...basket,
      municipality: 'Sfax',
      subtype,
      price: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
      weightKg: Number.isFinite(weightKg) ? Math.max(0, Math.round(weightKg * 10) / 10) : 0,
      materials: normalizeBasketMaterials(basket.type, [subtype]),
    };
  });
  nextState.companies = Array.isArray(nextState.companies)
    ? nextState.companies.map((company, index) => ({
        ...company,
        username: company.username || DEFAULT_COMPANY_ACCOUNTS[company.id]?.username || `company${index + 1}`,
        password: company.password || DEFAULT_COMPANY_ACCOUNTS[company.id]?.password || `company${index + 1}123`,
        requiredWeightKg: normalizeCompanyRequiredWeight(company.requiredWeightKg),
      }))
    : [];
  nextState.trucks = Array.isArray(nextState.trucks)
    ? nextState.trucks.map((truck) => ({
        ...truck,
        base: truck.base || 'Sfax',
        available: truck.available !== false,
      }))
    : [];
  nextState.workers = Array.isArray(nextState.workers)
    ? nextState.workers.map((worker) => ({
        ...worker,
        active: worker.active !== false,
      }))
    : [];
  nextState.users = Array.isArray(nextState.users) ? nextState.users : [];
  nextState.ramasseurs = Array.isArray(nextState.ramasseurs) ? nextState.ramasseurs : [];
  nextState.userReclamations = Array.isArray(nextState.userReclamations) ? nextState.userReclamations : [];
  nextState.sequences = nextState.sequences || {};
  nextState.depotStock = nextState.depotStock && typeof nextState.depotStock === 'object' ? nextState.depotStock : { A: 0, B: 0, C: 0 };
  nextState.turnPointer = nextState.turnPointer && typeof nextState.turnPointer === 'object' ? nextState.turnPointer : { A: 0, B: 0 };
  if (typeof nextState.sequences.workerCounter !== 'number') {
    nextState.sequences.workerCounter = Array.isArray(nextState.workers) ? nextState.workers.length + 1 : 1;
  }
  if (typeof nextState.sequences.userCounter !== 'number') {
    nextState.sequences.userCounter = Array.isArray(nextState.users) ? nextState.users.length : 0;
  }
  if (typeof nextState.sequences.ramasseurCounter !== 'number') {
    nextState.sequences.ramasseurCounter = Array.isArray(nextState.ramasseurs) ? nextState.ramasseurs.length : 0;
  }
  if (typeof nextState.sequences.userBasketCounter !== 'number') {
    nextState.sequences.userBasketCounter = 0;
  }
  if (typeof nextState.sequences.userReclamationCounter !== 'number') {
    nextState.sequences.userReclamationCounter = 0;
  }

  return nextState;
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8').replace(/^\uFEFF/, '');
      return normalizeToSfax(JSON.parse(raw));
    }
  } catch (error) {
    console.warn('Failed to load saved state, falling back to defaults:', error.message);
  }
  return normalizeToSfax(buildInitialState());
}

function persistState() {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

const state = loadState();

function generateToken() {
  return crypto.randomBytes(24).toString('hex');
}

function getAuthToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return req.headers['x-auth-token'] || '';
}

function getSession(req) {
  const token = getAuthToken(req);
  if (!token) {
    return null;
  }
  return sessions.get(token) || null;
}

function requireAdmin(req, res) {
  const session = getSession(req);
  if (!session || session.role !== 'admin') {
    send(res, 401, { error: 'Connexion administrateur requise.' });
    return null;
  }
  return session;
}

function requireCompany(req, res) {
  const session = getSession(req);
  if (!session || session.role !== 'company') {
    send(res, 401, { error: 'Connexion entreprise requise.' });
    return null;
  }
  const company = state.companies.find((entry) => entry.id === session.companyId);
  if (!company) {
    send(res, 401, { error: 'Compte entreprise introuvable.' });
    return null;
  }
  return { session, company };
}

function requireMerchant(req, res) {
  const session = getSession(req);
  if (!session || session.role !== 'merchant') {
    send(res, 401, { error: 'Connexion marchand requise.' });
    return null;
  }
  const merchant = getMerchantById(session.merchantId);
  if (!merchant) {
    send(res, 401, { error: 'Compte marchand introuvable.' });
    return null;
  }
  return { session, merchant };
}

function requireRamasseur(req, res) {
  const session = getSession(req);
  if (!session || session.role !== 'ramasseur') {
    send(res, 401, { error: 'Connexion ramasseur requise.' });
    return null;
  }
  const ramasseur = getRamasseurById(session.ramasseurId);
  if (!ramasseur) {
    send(res, 401, { error: 'Compte ramasseur introuvable.' });
    return null;
  }
  return { session, ramasseur };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function getBasketPrice(basket) {
  const manualPrice = Number(basket.price);
  if (Number.isFinite(manualPrice) && manualPrice > 0) {
    return Math.round(manualPrice);
  }
  if (basket.type === 'A') {
    const materials = Array.isArray(basket.materials)
      ? basket.materials.filter((item) => item !== 'mixed' && item !== 'normal')
      : [];
    const mixPrice = (materials.length ? materials : ['paper']).reduce((sum, material) => sum + (MATERIAL_PRICES[material] || 0), 0);
    return Math.round((basket.fillLevel / 100) * Math.max(mixPrice, 400));
  }
  if (basket.type === 'B') {
    return Math.round((basket.fillLevel / 100) * 160);
  }
  return 0;
}

function getBasketSignals() {
  return state.baskets
    .filter((basket) => basket.full && (basket.type === 'A' || basket.type === 'B') && !basket.reclamationId)
    .map((basket) => ({
      basketId: basket.id,
      type: basket.type,
      municipality: basket.municipality,
      message: `Le bac ${basket.id} est plein et attend une r...clamation.`,
    }));
}

function getRevenue() {
  return state.baskets.filter((basket) => basket.full && (basket.type === 'A' || basket.type === 'B')).reduce((sum, basket) => sum + getBasketPrice(basket), 0);
}

function getTypeIncome(type) {
  return state.baskets
    .filter((basket) => basket.full && basket.type === type)
    .reduce((sum, basket) => sum + getBasketPrice(basket), 0);
}

function getIncomeBreakdown() {
  return {
    typeA: getTypeIncome('A'),
    typeB: getTypeIncome('B'),
    total: getRevenue(),
    materials: Object.keys(MATERIAL_PRICES).map((material) => ({
      material,
      pricePerUnit: MATERIAL_PRICES[material],
      activeBaskets: state.baskets.filter((basket) => basket.type === 'A' && basket.full && basket.materials.includes(material)).length,
    })),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clampSfaxPoint(lat, lng) {
  return {
    lat: clamp(Number(lat) || 34.7318138, SFAX_BOUNDS.minLat, SFAX_BOUNDS.maxLat),
    lng: clamp(Number(lng) || 10.7649431, SFAX_BOUNDS.minLng, SFAX_BOUNDS.maxLng),
  };
}

function normalizeBasketMaterials(type, materials) {
  if (type === 'A') {
    if (!Array.isArray(materials) || !materials.length) {
      return ['plastic'];
    }
    return materials
      .map((item) => String(item || '').trim().toLowerCase())
      .filter((item) => ['plastic', 'aluminium', 'paper', 'sponge', 'glass', 'organic'].includes(item));
  }
  if (type === 'B') {
    return ['mixed'];
  }
  return ['normal'];
}

function normalizeBasketSubtype(type, subtype, materials) {
  if (type === 'A') {
    const candidate = String(subtype || (Array.isArray(materials) && materials[0]) || 'plastic').trim().toLowerCase();
    return ['plastic', 'aluminium', 'paper', 'sponge', 'glass', 'organic'].includes(candidate) ? candidate : 'plastic';
  }
  if (type === 'B') {
    return 'mixed';
  }
  return 'normal';
}

function normalizeCompanyRequiredWeight(value) {
  const next = Number(value);
  return Number.isFinite(next) && next > 0 ? Math.max(1, Math.round(next)) : 100;
}

function getBasketWeight(basket) {
  const manual = Number(basket.weightKg);
  if (Number.isFinite(manual) && manual > 0) {
    return Math.round(manual * 10) / 10;
  }
  const fill = Number(basket.fillLevel) || 0;
  if (basket.type === 'A') return Math.max(10, Math.round(fill * 1.5));
  if (basket.type === 'B') return Math.max(12, Math.round(fill * 1.2));
  return Math.max(8, Math.round(fill));
}

function getCompanyRequiredWeight(company) {
  return normalizeCompanyRequiredWeight(company.requiredWeightKg);
}

function getEligibleCompaniesForType(type, basket) {
  return state.companies
    .filter((company) => company.active && company.acceptedTypes.includes(type))
    .filter((company) => (type !== 'A' ? true : basket ? basket.materials.some((material) => company.acceptedMaterials.includes(material)) : true))
    .sort((a, b) => a.turn - b.turn || a.name.localeCompare(b.name));
}

function chooseNextCompanyForType(type, basket) {
  const eligible = getEligibleCompaniesForType(type, basket);
  if (!eligible.length) {
    return null;
  }
  const pointerKey = type === 'A' ? 'A' : 'B';
  const pointer = Number(state.turnPointer?.[pointerKey]) || 0;
  const company = eligible[pointer % eligible.length];
  state.turnPointer = state.turnPointer || { A: 0, B: 0 };
  state.turnPointer[pointerKey] = (pointer + 1) % eligible.length;
  return company;
}

function updateBasketFromPayload(basket, body) {
  const nextType = ['A', 'B', 'C'].includes(String(body.type || basket.type || '').toUpperCase()) ? String(body.type || basket.type).toUpperCase() : basket.type;
  const nextName = String(body.name || basket.name || '').trim();
  const location = clampSfaxPoint(body.lat ?? basket.lat, body.lng ?? basket.lng);
  const nextFill = Number(body.fillLevel);
  const nextSubtype = normalizeBasketSubtype(nextType, body.subtype ?? basket.subtype, body.materials || basket.materials);
  const nextPrice = Number(body.price);
  const nextWeightKg = Number(body.weightKg);
  basket.name = nextName || basket.name;
  basket.type = nextType;
  basket.subtype = nextSubtype;
  basket.lat = location.lat;
  basket.lng = location.lng;
  basket.fillLevel = Number.isNaN(nextFill) ? basket.fillLevel : Math.max(0, Math.min(100, Math.round(nextFill)));
  basket.full = typeof body.full === 'boolean' ? body.full : basket.fillLevel >= THRESHOLD[basket.type];
  basket.materials = normalizeBasketMaterials(basket.type, [nextSubtype]);
  basket.municipality = 'Sfax';

  if (Number.isFinite(nextPrice)) {
    basket.price = Math.max(0, Math.round(nextPrice));
  }
  if (Number.isFinite(nextWeightKg)) {
    basket.weightKg = Math.max(0, Math.round(nextWeightKg * 10) / 10);
  }

  if (basket.type === 'A' && (!Array.isArray(basket.materials) || !basket.materials.length)) {
    basket.materials = ['plastic'];
  }
  if (basket.type === 'B') {
    basket.materials = ['mixed'];
  }
  if (basket.type === 'C') {
    basket.materials = ['normal'];
  }

  if (!basket.full || basket.type === 'C') {
    basket.reclamationId = null;
  }
  if (basket.full && (basket.type === 'A' || basket.type === 'B') && !basket.reclamationId) {
    const created = createReclamationForBasket(basket.id);
    if (created.reclamation) {
      basket.reclamationId = created.reclamation.id;
    }
  }
  persistState();
  return basket;
}

function createBasketFromPayload(body) {
  const type = ['A', 'B', 'C'].includes(String(body.type || '').toUpperCase()) ? String(body.type).toUpperCase() : 'A';
  const subtype = normalizeBasketSubtype(type, body.subtype, body.materials);
  const id = `${type}-${String(state.sequences.basketCounter++).padStart(2, '0')}`;
  const name = String(body.name || '').trim() || `Sfax Basket ${id}`;
  const location = clampSfaxPoint(body.lat, body.lng);
  const fillLevel = Math.max(0, Math.min(100, Math.round(Number(body.fillLevel) || 0)));
  const priceValue = Number(body.price);
  const weightValue = Number(body.weightKg);
  const basket = {
    id,
    name,
    municipality: 'Sfax',
    lat: location.lat,
    lng: location.lng,
    type,
    subtype,
    price: Number.isFinite(priceValue) ? Math.max(0, Math.round(priceValue)) : 0,
    weightKg: Number.isFinite(weightValue) ? Math.max(0, Math.round(weightValue * 10) / 10) : 0,
    full: Boolean(body.full) || fillLevel >= THRESHOLD[type],
    fillLevel: fillLevel || (Boolean(body.full) ? THRESHOLD[type] + 5 : 0),
    materials: normalizeBasketMaterials(type, [subtype]),
    reclamationId: null,
  };

  if (basket.full && basket.fillLevel < THRESHOLD[type]) {
    basket.fillLevel = THRESHOLD[type] + 5;
  }

  state.baskets.push(basket);
  if (basket.full && (basket.type === 'A' || basket.type === 'B')) {
    const created = createReclamationForBasket(basket.id);
    if (created.reclamation) {
      basket.reclamationId = created.reclamation.id;
    }
  }
  persistState();
  return basket;
}
function publicCompany(company) {
  return {
    id: company.id,
    name: company.name,
    username: company.username,
    acceptedTypes: company.acceptedTypes,
    acceptedMaterials: company.acceptedMaterials,
    requiredWeightKg: normalizeCompanyRequiredWeight(company.requiredWeightKg),
    turn: company.turn,
    active: company.active,
  };
}

function publicTruck(truck) {
  return {
    id: truck.id,
    driver: truck.driver,
    capacity: truck.capacity,
    available: truck.available !== false,
    base: truck.base || 'Sfax',
  };
}

function publicWorker(worker) {
  return {
    id: worker.id,
    name: worker.name,
    role: worker.role,
    active: worker.active !== false,
  };
}

function normalizeText(value, fallback = '') {
  const next = String(value ?? '').trim();
  return next || fallback;
}

function normalizeMaterial(value) {
  const next = String(value ?? '').trim().toLowerCase();
  if (['plastic', 'aluminium', 'paper', 'sponge', 'glass', 'organic', 'mixed', 'normal'].includes(next)) {
    return next;
  }
  return 'plastic';
}

function getMaterialCode(material) {
  return MATERIAL_CODES[material] || 'P1';
}

function getMaterialPoints(material) {
  return MATERIAL_POINTS[material] || 0;
}

function publicMerchantBasket(basket) {
  return {
    id: basket.id,
    name: basket.name,
    material: basket.material,
    materialCode: getMaterialCode(basket.material),
    full: Boolean(basket.full),
    status: basket.status || (basket.full ? 'full' : 'open'),
    reclamationId: basket.reclamationId || null,
    qrPayload: basket.qrPayload || null,
    points: Number(basket.points) || getMaterialPoints(basket.material),
    createdAt: basket.createdAt || null,
    updatedAt: basket.updatedAt || null,
  };
}

function publicMerchant(user) {
  return {
    id: user.id,
    role: 'merchant',
    name: user.name,
    cin: user.cin,
    location: user.location,
    username: user.username,
    points: Number(user.points) || 0,
    active: user.active !== false,
    baskets: Array.isArray(user.baskets) ? user.baskets.map(publicMerchantBasket) : [],
    history: Array.isArray(user.history) ? user.history.slice(0, 50) : [],
  };
}

function publicRamasseur(user) {
  return {
    id: user.id,
    role: 'ramasseur',
    name: user.name,
    cin: user.cin,
    location: user.location,
    username: user.username,
    active: user.active !== false,
  };
}

function getMerchantById(userId) {
  return state.users.find((user) => user.id === userId) || null;
}

function getRamasseurById(ramasseurId) {
  return state.ramasseurs.find((user) => user.id === ramasseurId) || null;
}

function getMerchantByCredentials(username, password) {
  return state.users.find((user) => user.username === username && user.password === password && user.active !== false) || null;
}

function getRamasseurByCredentials(username, password) {
  return state.ramasseurs.find((user) => user.username === username && user.password === password && user.active !== false) || null;
}

function createMerchantFromPayload(body) {
  const username = normalizeText(body.username);
  const password = normalizeText(body.password);
  if (!username || !password) {
    return { error: 'Le nom d utilisateur et le mot de passe sont obligatoires.' };
  }
  if (state.users.some((user) => user.username === username)) {
    return { error: 'Ce nom d utilisateur existe deja.' };
  }
  const merchant = {
    id: `usr-${String(state.sequences.userCounter++).padStart(3, '0')}`,
    role: 'merchant',
    name: normalizeText(body.name, 'Merchant'),
    cin: normalizeText(body.cin, '00000000'),
    location: normalizeText(body.location, 'Sfax'),
    username,
    password,
    points: 0,
    active: body.active !== false,
    baskets: [],
    history: [],
    createdAt: new Date().toISOString(),
  };
  state.users.push(merchant);
  persistState();
  return { merchant };
}

function createRamasseurFromPayload(body) {
  const username = normalizeText(body.username);
  const password = normalizeText(body.password);
  if (!username || !password) {
    return { error: 'Le nom d utilisateur et le mot de passe sont obligatoires.' };
  }
  if (state.ramasseurs.some((user) => user.username === username)) {
    return { error: 'Ce compte ramasseur existe deja.' };
  }
  const ramasseur = {
    id: `rms-${String(state.sequences.ramasseurCounter++).padStart(3, '0')}`,
    role: 'ramasseur',
    name: normalizeText(body.name, 'Ramasseur'),
    cin: normalizeText(body.cin, '00000000'),
    location: normalizeText(body.location, 'Sfax'),
    username,
    password,
    active: body.active !== false,
    createdAt: new Date().toISOString(),
  };
  state.ramasseurs.push(ramasseur);
  persistState();
  return { ramasseur };
}

function createMerchantBasket(merchant, body) {
  const basketId = `mbk-${String(state.sequences.userBasketCounter++).padStart(3, '0')}`;
  const basket = {
    id: basketId,
    name: normalizeText(body.name, `Basket ${basketId}`),
    material: normalizeMaterial(body.material),
    full: Boolean(body.full),
    status: Boolean(body.full) ? 'full' : 'open',
    points: getMaterialPoints(normalizeMaterial(body.material)),
    reclamationId: null,
    qrPayload: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  merchant.baskets = Array.isArray(merchant.baskets) ? merchant.baskets : [];
  merchant.baskets.push(basket);
  merchant.history = Array.isArray(merchant.history) ? merchant.history : [];
  merchant.history.unshift({
    id: `hist-${Date.now()}-${basketId}`,
    type: 'basket-created',
    basketId,
    basketName: basket.name,
    material: basket.material,
    points: basket.points,
    createdAt: basket.createdAt,
  });
  persistState();
  return basket;
}

function updateMerchantBasket(merchant, basketId, body) {
  const basket = (merchant.baskets || []).find((entry) => entry.id === basketId);
  if (!basket) {
    return { error: 'Basket introuvable.' };
  }
  if (typeof body.name === 'string' && body.name.trim()) {
    basket.name = body.name.trim();
  }
  if (typeof body.material === 'string' && body.material.trim()) {
    basket.material = normalizeMaterial(body.material);
    basket.points = getMaterialPoints(basket.material);
  }
  if (typeof body.full === 'boolean') {
    basket.full = body.full;
    basket.status = body.full ? 'full' : 'open';
    if (!body.full) {
      basket.reclamationId = null;
      basket.qrPayload = null;
    }
  }
  basket.updatedAt = new Date().toISOString();
  persistState();
  return { basket };
}

function createMerchantReclamation(merchant, body) {
  const requestedBasketIds = Array.isArray(body.basketIds)
    ? body.basketIds.map((item) => String(item)).filter(Boolean)
    : [];
  const baskets = (merchant.baskets || []).filter((basket) => requestedBasketIds.includes(basket.id) && basket.full);
  if (!baskets.length) {
    return { error: 'Aucune basket pleine n a ete selectionnee.' };
  }

  const points = baskets.reduce((sum, basket) => sum + getMaterialPoints(basket.material), 0);
  const reclamationId = `mrec-${String(state.sequences.userReclamationCounter++).padStart(3, '0')}`;
  const qrToken = generateToken();
  const qrPayload = `MOBILE:${reclamationId}:${merchant.id}:${qrToken}`;
  const reclamation = {
    id: reclamationId,
    basketId: baskets[0].id,
    basketIds: baskets.map((basket) => basket.id),
    basketName: baskets.map((basket) => basket.name).join(', '),
    basketType: baskets.map((basket) => getMaterialCode(basket.material)).join(', '),
    merchantId: merchant.id,
    merchantName: merchant.name,
    merchantUsername: merchant.username,
    status: 'pending',
    source: 'merchant',
    requestedAt: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    qrToken,
    qrPayload,
    points,
    note: `Reclamation mobile de ${merchant.name}.`,
  };

  merchant.baskets = merchant.baskets.map((basket) =>
    requestedBasketIds.includes(basket.id) && basket.full
      ? {
          ...basket,
          status: 'awaiting_pickup',
          reclamationId,
          qrPayload,
          points: getMaterialPoints(basket.material),
          updatedAt: new Date().toISOString(),
        }
      : basket
  );
  merchant.history = Array.isArray(merchant.history) ? merchant.history : [];
  merchant.history.unshift({
    id: `hist-${Date.now()}-${reclamationId}`,
    type: 'reclamation-created',
    reclamationId,
    basketIds: reclamation.basketIds,
    points,
    qrPayload,
    createdAt: reclamation.requestedAt,
  });

  state.reclamations.unshift(reclamation);
  persistState();
  return { reclamation };
}

function completeMerchantReclamation(reclamation, ramasseur) {
  const merchant = getMerchantById(reclamation.merchantId);
  if (!merchant) {
    return { error: 'Compte utilisateur introuvable.' };
  }
  if (reclamation.status === 'completed') {
    return { reclamation, merchant, alreadyCompleted: true };
  }

  reclamation.status = 'completed';
  reclamation.completedAt = new Date().toISOString();
  reclamation.ramasseurId = ramasseur ? ramasseur.id : null;
  reclamation.ramasseurName = ramasseur ? ramasseur.name : null;
  merchant.points = Number(merchant.points) + Number(reclamation.points || 0);
  merchant.baskets = (merchant.baskets || []).map((basket) =>
    reclamation.basketIds.includes(basket.id)
      ? {
          ...basket,
          full: false,
          status: 'collected',
          reclamationId: null,
          qrPayload: null,
          updatedAt: new Date().toISOString(),
        }
      : basket
  );
  merchant.history = Array.isArray(merchant.history) ? merchant.history : [];
  merchant.history.unshift({
    id: `hist-${Date.now()}-${reclamation.id}`,
    type: 'reclamation-completed',
    reclamationId: reclamation.id,
    ramasseurName: ramasseur ? ramasseur.name : null,
    points: reclamation.points || 0,
    completedAt: reclamation.completedAt,
  });
  persistState();
  return { reclamation, merchant };
}

function buildMerchantDashboard(merchant) {
  const reclamations = state.reclamations
    .filter((item) => item.merchantId === merchant.id)
    .map((item) => ({
      ...item,
      baskets: Array.isArray(item.basketIds)
        ? item.basketIds.map((basketId) => merchant.baskets.find((basket) => basket.id === basketId)).filter(Boolean).map(publicMerchantBasket)
        : [],
    }));
  return {
    profile: publicMerchant(merchant),
    baskets: publicMerchant(merchant).baskets,
    history: Array.isArray(merchant.history) ? merchant.history : [],
    points: Number(merchant.points) || 0,
    metrics: {
      basketCount: (merchant.baskets || []).length,
      pendingCount: reclamations.filter((item) => item.status === 'pending').length,
      completedCount: reclamations.filter((item) => item.status === 'completed').length,
    },
    reclamations,
    qrCode: reclamations.find((item) => item.status === 'pending')?.qrPayload || null,
  };
}

function buildRamasseurDashboard(ramasseur) {
  const declarations = state.reclamations
    .filter((item) => item.status === 'pending' && item.source === 'merchant')
    .map((item) => ({
      ...item,
      merchantName: item.merchantName || getMerchantById(item.merchantId)?.name || 'Merchant',
      merchantLocation: getMerchantById(item.merchantId)?.location || '-',
    }));
  return {
    profile: publicRamasseur(ramasseur),
    declarations,
    scannerHint: 'Scanner le QR code partage par le marchand.',
    metrics: {
      pendingCount: declarations.length,
      completedCount: state.reclamations.filter((item) => item.ramasseurId === ramasseur.id && item.status === 'completed').length,
    },
  };
}

function getCompanyById(companyId) {
  return state.companies.find((entry) => entry.id === companyId) || null;
}

function buildCompanyDashboard(company) {
  const assignments = state.reclamations.filter((item) => item.companyId === company.id);
  const assignedBasketIds = [...new Set(assignments.map((item) => item.basketId).filter(Boolean))];
  const baskets = assignedBasketIds
    .map((basketId) => state.baskets.find((basket) => basket.id === basketId))
    .filter(Boolean)
    .map((basket) => ({
      id: basket.id,
      name: basket.name,
      municipality: basket.municipality,
      type: basket.type,
      full: basket.full,
      fillLevel: basket.fillLevel,
      weightKg: getBasketWeight(basket),
      priceEstimate: getBasketPrice(basket),
    }));

  const receivedCount = baskets.length;
  const completedCount = assignments.filter((item) => item.status === 'completed').length;
  const pendingCount = assignments.filter((item) => item.status === 'pending').length;
  const sentCount = assignments.filter((item) => item.status === 'sent').length;
  const completedValue = assignments.reduce((sum, item) => {
    if (item.status !== 'completed') {
      return sum;
    }
    const basket = state.baskets.find((entry) => entry.id === item.basketId);
    return sum + (basket ? getBasketPrice(basket) : 0);
  }, 0);
  const requiredWeightKg = getCompanyRequiredWeight(company);
  const collectedWeightKg = baskets.reduce((sum, basket) => sum + getBasketWeight(basket), 0);

  return {
    title: 'Portail entreprise de Sfax',
    company: publicCompany(company),
    turn: company.turn,
    status: pendingCount > 0 || sentCount > 0 ? 'actif' : 'en attente',
    statusLine: assignments.length
      ? `Le bac ${assignments[0].basketId || 'depot'} est pret. La reclamation ${assignments[0].status} est attribuee a ${company.name} (${company.username}).`
      : "Aucune reclamation n'a encore ete attribuee a votre compte.",
    metrics: {
      receivedCount,
      sentCount,
      pendingCount,
      completedCount,
      completedValue,
      requiredWeightKg,
      collectedWeightKg,
      depotWeightKg: (state.depotStock?.A || 0) + (state.depotStock?.B || 0),
    },
    assignments: assignments.map((item) => {
      const basket = state.baskets.find((entry) => entry.id === item.basketId);
      return {
        id: item.id,
        basketId: item.basketId,
        basketName: basket ? basket.name : item.basketId,
        basketType: basket ? basket.type : '...',
        status: item.status,
        recommendation: item.note,
        requestedAt: item.requestedAt,
        sentAt: item.sentAt,
        completedAt: item.completedAt || null,
        value: basket ? getBasketPrice(basket) : 0,
        tourId: item.tourId || null,
        sourceType: item.sourceType || null,
        basketWeightKg: item.basketWeightKg || null,
        requiredWeightKg: item.requiredWeightKg || null,
        leftoverKg: item.leftoverKg || 0,
      };
    }),
    recommendations: assignments.map((item) => ({
      id: item.id,
      basketId: item.basketId,
      message: item.note,
      status: item.status,
      leftoverKg: item.leftoverKg || 0,
      requiredWeightKg: item.requiredWeightKg || 0,
      sourceType: item.sourceType || null,
      tourId: item.tourId || null,
    })),
    nextAction: pendingCount > 0
      ? 'PrÃ©parez la collecte des bacs attribuÃ©s.'
      : sentCount > 0
        ? 'Votre tour est actif. VÃ©rifiez les collectes entrantes.'
        : 'Attendez que la municipalitÃ© envoie votre prochaine collecte.',
    outcome: {
      totalBaskets: receivedCount,
      completedCount,
      pendingCount,
      sentCount,
      completedValue,
      requiredWeightKg,
      collectedWeightKg,
      depotWeightKg: (state.depotStock?.A || 0) + (state.depotStock?.B || 0),
    },
  };
}

function chooseCompanyForBasket(basket) {
  return chooseNextCompanyForType(basket.type, basket);
}

function createReclamationForBasket(basketId, options = {}) {
  const basket = state.baskets.find((item) => item.id === basketId);
  if (!basket) return { error: 'Bac introuvable.' };
  if (!basket.full) return { error: 'Le bac n...est pas encore plein.' };
  if (basket.type === 'C') return { error: 'Le type C utilise l...optimisation des camions au lieu d...une r...clamation entreprise.' };
  if (basket.reclamationId) {
    const existing = state.reclamations.find((entry) => entry.id === basket.reclamationId);
    return { reclamation: existing || null, created: false };
  }

  const company = options.company || chooseCompanyForBasket(basket);
  const reclamationId = `rec-${String(state.sequences.reclamationCounter++).padStart(3, '0')}`;
  const reclamation = {
    id: reclamationId,
    basketId,
    companyId: company ? company.id : null,
    source: 'company',
    status: company ? 'sent' : 'pending',
    requestedAt: new Date().toISOString(),
    sentAt: company ? new Date().toISOString() : null,
    note: company
      ? `Attribuee a ${company.name} selon le type ${basket.type}.`
      : 'Aucune entreprise eligible trouvee pour le moment. En attente dans la file.',
    tourId: options.tourId || null,
    sourceType: options.sourceType || basket.type,
    basketWeightKg: options.basketWeightKg ?? getBasketWeight(basket),
    requiredWeightKg: options.requiredWeightKg ?? (company ? getCompanyRequiredWeight(company) : 0),
    leftoverKg: options.leftoverKg || 0,
  };

  state.reclamations.unshift(reclamation);
  basket.reclamationId = reclamationId;
  persistState();
  return { reclamation, created: true };
}

function buildDispatchTours() {
  const tours = [];
  ['A', 'B'].forEach((type) => {
    const activeReclamations = state.reclamations.filter((item) => item.status !== 'completed' && item.sourceType === type);
    const activeBaskets = activeReclamations
      .map((item) => state.baskets.find((basket) => basket.id === item.basketId))
      .filter(Boolean);

    if (activeReclamations.length) {
      const company = chooseNextCompanyForType(type, activeBaskets[0] || null);
      if (!company) {
        return;
      }
      const requiredWeightKg = getCompanyRequiredWeight(company);
      const totalWeightKg = activeReclamations.reduce((sum, reclamation) => sum + (reclamation.basketWeightKg || 0), 0);
      const leftoverKg = Math.max(0, Math.round((totalWeightKg - requiredWeightKg) * 10) / 10);
      state.depotStock = state.depotStock || { A: 0, B: 0, C: 0 };
      state.depotStock[type] = Math.max(0, Math.round(((state.depotStock[type] || 0) + leftoverKg) * 10) / 10);

      const tourId = `tour-${type}-active-${Date.now()}-${String(state.sequences.reclamationCounter).padStart(3, '0')}`;
      tours.push({
        tourId,
        type,
        companyId: company.id,
        companyName: company.name,
        companyUsername: company.username,
        requiredWeightKg,
        totalWeightKg: Math.round(totalWeightKg * 10) / 10,
        leftoverKg,
        basketIds: activeReclamations.map((item) => item.basketId),
        reclamationIds: activeReclamations.map((item) => item.id),
        steps: activeReclamations.map((item) => {
          const basket = state.baskets.find((entry) => entry.id === item.basketId);
          return {
            basketId: item.basketId,
            lat: basket ? basket.lat : SFAX_CENTER.lat,
            lng: basket ? basket.lng : SFAX_CENTER.lng,
            waitMs: 2000,
            reclamationId: item.id,
          };
        }),
      });
      return;
    }

    const fullBaskets = state.baskets.filter((basket) => basket.type === type && basket.full && !basket.reclamationId);
    if (!fullBaskets.length) {
      const depotWeightKg = Number(state.depotStock?.[type]) || 0;
      const company = chooseNextCompanyForType(type, null);
      if (!company) {
        return;
      }
      const requiredWeightKg = getCompanyRequiredWeight(company);
      if (depotWeightKg < requiredWeightKg) {
        return;
      }
      state.depotStock[type] = Math.max(0, Math.round((depotWeightKg - requiredWeightKg) * 10) / 10);
      const tourId = `tour-${type}-depot-${Date.now()}-${String(state.sequences.reclamationCounter).padStart(3, '0')}`;
      const reclamation = {
        id: `rec-${String(state.sequences.reclamationCounter++).padStart(3, '0')}`,
        basketId: `DEPOT-${type}`,
        companyId: company.id,
        status: 'sent',
        requestedAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
        note: `Depot ${type} attribue a ${company.name}.`,
        tourId,
        sourceType: type,
        basketWeightKg: requiredWeightKg,
        requiredWeightKg,
        leftoverKg: Math.max(0, Math.round((depotWeightKg - requiredWeightKg) * 10) / 10),
        source: 'depot',
      };
      state.reclamations.unshift(reclamation);
      tours.push({
        tourId,
        type,
        companyId: company.id,
        companyName: company.name,
        companyUsername: company.username,
        requiredWeightKg,
        totalWeightKg: depotWeightKg,
        leftoverKg: reclamation.leftoverKg,
        basketIds: [],
        reclamationIds: [reclamation.id],
        source: 'depot',
        steps: [],
      });
      return;
    }

    const company = chooseNextCompanyForType(type, fullBaskets[0]);
    if (!company) {
      return;
    }

    const requiredWeightKg = getCompanyRequiredWeight(company);

    const totalWeightKg = fullBaskets.reduce((sum, basket) => sum + getBasketWeight(basket), 0);
    const leftoverKg = Math.max(0, Math.round((totalWeightKg - requiredWeightKg) * 10) / 10);
    state.depotStock = state.depotStock || { A: 0, B: 0, C: 0 };
    state.depotStock[type] = Math.max(0, Math.round(((state.depotStock[type] || 0) + leftoverKg) * 10) / 10);

    const tourId = `tour-${type}-${Date.now()}-${String(state.sequences.reclamationCounter).padStart(3, '0')}`;
    const reclamations = [];
    fullBaskets.forEach((basket, index) => {
      const created = createReclamationForBasket(basket.id, {
        company,
        tourId,
        sourceType: type,
        basketWeightKg: getBasketWeight(basket),
        requiredWeightKg,
        leftoverKg: index === 0 ? leftoverKg : 0,
      });
      if (created.reclamation) {
        reclamations.push(created.reclamation);
      }
    });

    tours.push({
      tourId,
      type,
      companyId: company.id,
      companyName: company.name,
      companyUsername: company.username,
      requiredWeightKg,
      totalWeightKg: Math.round(totalWeightKg * 10) / 10,
      leftoverKg,
      basketIds: fullBaskets.map((basket) => basket.id),
      reclamationIds: reclamations.map((item) => item.id),
      steps: fullBaskets.map((basket) => ({
        basketId: basket.id,
        lat: basket.lat,
        lng: basket.lng,
        waitMs: 2000,
      })),
    });
  });

  if (!tours.length) {
    return null;
  }

  persistState();
  return tours;
}

function computeTruckOptimization() {
  const depot = state.depot;
  const cBaskets = state.baskets.filter((basket) => basket.type === 'C' && basket.full);
  const trucks = state.trucks.filter((truck) => truck.available);
  if (!cBaskets.length || !trucks.length) {
    return { active: false, totalDistanceKm: 0, estimatedMinutes: 0, routes: [] };
  }

  const remaining = [...cBaskets];
  const routes = [];
  let totalDistance = 0;
  let truckIndex = 0;

  while (remaining.length) {
    const truck = trucks[truckIndex % trucks.length];
    const routeStops = [];
    let routeDistance = 0;
    let cursor = depot;
    const loadLimit = Math.min(truck.capacity, remaining.length);

    for (let i = 0; i < loadLimit; i += 1) {
      let nextIndex = 0;
      let bestDistance = Infinity;
      remaining.forEach((basket, index) => {
        const distance = haversineKm(cursor, basket);
        if (distance < bestDistance) {
          bestDistance = distance;
          nextIndex = index;
        }
      });

      const selected = remaining.splice(nextIndex, 1)[0];
      routeStops.push({
        basketId: selected.id,
        name: selected.name,
        municipality: selected.municipality,
        distanceFromPreviousKm: Number(bestDistance.toFixed(2)),
      });
      routeDistance += bestDistance;
      cursor = selected;
    }

    routeDistance += haversineKm(cursor, depot);
    totalDistance += routeDistance;
    routes.push({
      truckId: truck.id,
      driver: truck.driver,
      assignedStops: routeStops,
      routeDistanceKm: Number(routeDistance.toFixed(2)),
      estimatedMinutes: Math.round(routeDistance * 4.3 + routeStops.length * 8),
    });
    truckIndex += 1;
  }

  return {
    active: true,
    totalDistanceKm: Number(totalDistance.toFixed(2)),
    estimatedMinutes: Math.round(totalDistance * 4.3 + cBaskets.length * 8),
    routes,
  };
}

function buildDashboard() {
  const fullA = state.baskets.filter((basket) => basket.type === 'A' && basket.full);
  const fullB = state.baskets.filter((basket) => basket.type === 'B' && basket.full);
  const fullC = state.baskets.filter((basket) => basket.type === 'C' && basket.full);
  const incomeBreakdown = getIncomeBreakdown();
  const mobilePendingCount = state.reclamations.filter((item) => item.status === 'pending' && item.source === 'merchant').length;

  return {
    title: 'Tunisia Municipality Waste Intelligence',
    subtitle: 'Tableau de bord React + backend Node avec mode simulation complet',
    metrics: {
      baskets: state.baskets.length,
      fullSignals: getBasketSignals().length,
      reclamations: state.reclamations.length,
      ramasseurs: state.ramasseurs.length,
      mobileReclamations: mobilePendingCount,
      revenue: getRevenue(),
    },
    baskets: clone(state.baskets).map((basket) => {
      const reclamation = basket.reclamationId ? state.reclamations.find((item) => item.id === basket.reclamationId) : null;
      const company = reclamation ? getCompanyById(reclamation.companyId) : null;
      return {
        ...basket,
        typeColor: TYPE_COLORS[basket.type],
        priceEstimate: getBasketPrice(basket),
        hasAlert: basket.full && (basket.type === 'A' || basket.type === 'B') && !basket.reclamationId,
        reclamationStatus: reclamation ? reclamation.status : null,
        reclamationCompanyName: company ? company.name : null,
        reclamationCompanyUsername: company ? company.username : null,
      };
    }),
    companies: clone(state.companies).map(publicCompany),
    ramasseurs: clone(state.ramasseurs).map(publicRamasseur),
    trucks: clone(state.trucks).map(publicTruck),
    workers: clone(state.workers).map(publicWorker),
    reclamations: clone(state.reclamations).map((item) => {
      const basket = state.baskets.find((entry) => entry.id === item.basketId);
      const company = getCompanyById(item.companyId);
      const merchant = getMerchantById(item.merchantId);
      const ramasseur = getRamasseurById(item.ramasseurId);
      return {
        ...item,
        basketName: basket ? basket.name : item.basketName || item.basketId,
        basketType: basket ? basket.type : item.basketType || item.sourceType || '...',
        companyName: company ? company.name : merchant ? merchant.name : null,
        companyUsername: company ? company.username : merchant ? merchant.username : null,
        merchantName: merchant ? merchant.name : null,
        merchantUsername: merchant ? merchant.username : null,
        ramasseurName: ramasseur ? ramasseur.name : null,
        ramasseurUsername: ramasseur ? ramasseur.username : null,
      };
    }),
    alerts: [
      ...getBasketSignals(),
      ...state.reclamations.filter((item) => item.status === 'pending').map((item) => ({
        basketId: item.basketId,
        type: 'info',
        municipality: state.baskets.find((basket) => basket.id === item.basketId)?.municipality || '-',
        message: item.source === 'merchant'
          ? `Reclamation mobile ${item.id} en attente de collecte.`
          : `Reclamation ${item.id} is still pending.`,
      })),
    ],
    summary: {
      fullA: fullA.length,
      fullB: fullB.length,
      fullC: fullC.length,
      sent: state.reclamations.filter((item) => item.status === 'sent').length,
      pending: state.reclamations.filter((item) => item.status === 'pending').length,
      income: getRevenue(),
      depotStockA: state.depotStock?.A || 0,
      depotStockB: state.depotStock?.B || 0,
    },
    incomeBreakdown,
    optimization: computeTruckOptimization(),
    depot: clone(state.depot),
    depotStock: clone(state.depotStock || { A: 0, B: 0, C: 0 }),
    thresholds: clone(THRESHOLD),
  };
}

function randomizeSimulation() {
  state.baskets.forEach((basket) => {
    const next = Math.floor(20 + Math.random() * 80);
    basket.fillLevel = next;
    basket.full = next >= THRESHOLD[basket.type];
    if (!basket.full) basket.reclamationId = null;
  });

  state.reclamations = state.reclamations.filter((item) => {
    const basket = state.baskets.find((entry) => entry.id === item.basketId);
    return basket && basket.full;
  });

  state.baskets.forEach((basket) => {
    if (basket.full && (basket.type === 'A' || basket.type === 'B') && !basket.reclamationId) {
      const created = createReclamationForBasket(basket.id);
      if (created.reclamation) basket.reclamationId = created.reclamation.id;
    }
  });
  persistState();
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        req.destroy();
        reject(new Error('Request body too large.'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, body, headers = {}) {
  const isJson = body && typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Auth-Token',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    ...headers,
  });
  res.end(isJson ? JSON.stringify(body, null, 2) : body);
}

function serveStatic(res, filePath) {
  if (!fs.existsSync(filePath)) return send(res, 404, 'Not found');
  const ext = path.extname(filePath).toLowerCase();
  const typeMap = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json; charset=utf-8',
  };
  res.writeHead(200, { 'Content-Type': typeMap[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

function handleApi(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/me') {
    const session = getSession(req);
    if (!session) {
      return send(res, 200, { authenticated: false });
    }
    if (session.role === 'admin') {
      return send(res, 200, {
        authenticated: true,
        role: 'admin',
        user: {
          name: ADMIN_ACCOUNT.name,
          username: ADMIN_ACCOUNT.username,
        },
      });
    }
    const company = state.companies.find((entry) => entry.id === session.companyId);
    if (!company) {
      sessions.delete(getAuthToken(req));
      return send(res, 200, { authenticated: false });
    }
    return send(res, 200, {
      authenticated: true,
      role: 'company',
      user: publicCompany(company),
    });
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    return readJson(req)
      .then((body) => {
        const role = String(body.role || '').toLowerCase();
        const username = String(body.username || '').trim();
        const password = String(body.password || '').trim();

        if (role === 'admin') {
          if (username !== ADMIN_ACCOUNT.username || password !== ADMIN_ACCOUNT.password) {
            return send(res, 401, { error: 'Identifiants administrateur invalides.' });
          }
          const token = generateToken();
          sessions.set(token, { role: 'admin', username: ADMIN_ACCOUNT.username });
          return send(res, 200, {
            token,
            role: 'admin',
            user: { name: ADMIN_ACCOUNT.name, username: ADMIN_ACCOUNT.username },
          });
        }

        if (role === 'company') {
          const company = state.companies.find(
            (entry) => entry.username === username && entry.password === password && entry.active !== false
          );
          if (!company) {
            return send(res, 401, { error: 'Identifiants entreprise invalides.' });
          }
          const token = generateToken();
          sessions.set(token, { role: 'company', companyId: company.id });
          return send(res, 200, {
            token,
            role: 'company',
            user: publicCompany(company),
          });
        }

        return send(res, 400, { error: 'Le r...le doit ...tre administrateur ou entreprise.' });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    const token = getAuthToken(req);
    if (token) {
      sessions.delete(token);
    }
    return send(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname === '/api/auth/signup') {
    return readJson(req)
      .then((body) => {
        const role = String(body.role || 'merchant').toLowerCase();
        if (role !== 'merchant') {
          return send(res, 400, { error: 'Seul le compte marchand peut etre cree depuis cette route.' });
        }
        const created = createMerchantFromPayload(body || {});
        if (created.error) {
          return send(res, 400, { error: created.error });
        }
        const token = generateToken();
        sessions.set(token, { role: 'merchant', merchantId: created.merchant.id });
        return send(res, 201, {
          token,
          role: 'merchant',
          user: publicMerchant(created.merchant),
        });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/mobile/login') {
    return readJson(req)
      .then((body) => {
        const role = String(body.role || 'merchant').toLowerCase();
        const username = normalizeText(body.username);
        const password = normalizeText(body.password);
        if (role === 'merchant') {
          const merchant = getMerchantByCredentials(username, password);
          if (!merchant) {
            return send(res, 401, { error: 'Identifiants marchands invalides.' });
          }
          const token = generateToken();
          sessions.set(token, { role: 'merchant', merchantId: merchant.id });
          return send(res, 200, {
            token,
            role: 'merchant',
            user: publicMerchant(merchant),
          });
        }
        if (role === 'ramasseur') {
          const ramasseur = getRamasseurByCredentials(username, password);
          if (!ramasseur) {
            return send(res, 401, { error: 'Identifiants ramasseur invalides.' });
          }
          const token = generateToken();
          sessions.set(token, { role: 'ramasseur', ramasseurId: ramasseur.id });
          return send(res, 200, {
            token,
            role: 'ramasseur',
            user: publicRamasseur(ramasseur),
          });
        }
        return send(res, 400, { error: 'Le role doit etre merchant ou ramasseur.' });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'GET' && pathname === '/api/mobile/me') {
    const session = getSession(req);
    if (!session) {
      return send(res, 200, { authenticated: false });
    }
    if (session.role === 'merchant') {
      const merchant = getMerchantById(session.merchantId);
      if (!merchant) {
        sessions.delete(getAuthToken(req));
        return send(res, 200, { authenticated: false });
      }
      return send(res, 200, { authenticated: true, role: 'merchant', user: publicMerchant(merchant) });
    }
    if (session.role === 'ramasseur') {
      const ramasseur = getRamasseurById(session.ramasseurId);
      if (!ramasseur) {
        sessions.delete(getAuthToken(req));
        return send(res, 200, { authenticated: false });
      }
      return send(res, 200, { authenticated: true, role: 'ramasseur', user: publicRamasseur(ramasseur) });
    }
    return send(res, 200, { authenticated: false });
  }

  if (req.method === 'GET' && pathname === '/api/mobile/merchant/dashboard') {
    const auth = requireMerchant(req, res);
    if (!auth) return;
    return send(res, 200, buildMerchantDashboard(auth.merchant));
  }

  if (req.method === 'POST' && pathname === '/api/mobile/merchant/baskets') {
    const auth = requireMerchant(req, res);
    if (!auth) return;
    return readJson(req)
      .then((body) => {
        const basket = createMerchantBasket(auth.merchant, body || {});
        return send(res, 201, { ok: true, basket: publicMerchantBasket(basket), state: buildMerchantDashboard(auth.merchant) });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/mobile/merchant/baskets/')) {
    const auth = requireMerchant(req, res);
    if (!auth) return;
    const basketId = pathname.split('/')[5];
    return readJson(req)
      .then((body) => {
        const result = updateMerchantBasket(auth.merchant, basketId, body || {});
        if (result.error) {
          return send(res, 404, { error: result.error });
        }
        return send(res, 200, { ok: true, basket: publicMerchantBasket(result.basket), state: buildMerchantDashboard(auth.merchant) });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/mobile/merchant/reclamations') {
    const auth = requireMerchant(req, res);
    if (!auth) return;
    return readJson(req)
      .then((body) => {
        const result = createMerchantReclamation(auth.merchant, body || {});
        if (result.error) {
          return send(res, 400, { error: result.error });
        }
        return send(res, 201, {
          ok: true,
          reclamation: result.reclamation,
          state: buildMerchantDashboard(auth.merchant),
        });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'GET' && pathname === '/api/mobile/ramasseur/dashboard') {
    const auth = requireRamasseur(req, res);
    if (!auth) return;
    return send(res, 200, buildRamasseurDashboard(auth.ramasseur));
  }

  if (req.method === 'POST' && pathname === '/api/mobile/ramasseur/scan') {
    const auth = requireRamasseur(req, res);
    if (!auth) return;
    return readJson(req)
      .then((body) => {
        const qrPayload = normalizeText(body.qrPayload);
        const reclamation = state.reclamations.find((item) => item.qrPayload === qrPayload && item.source === 'merchant');
        if (!reclamation) {
          return send(res, 404, { error: 'QR code introuvable.' });
        }
        const completed = completeMerchantReclamation(reclamation, auth.ramasseur);
        if (completed.error) {
          return send(res, 400, { error: completed.error });
        }
        return send(res, 200, {
          ok: true,
          reclamation: completed.reclamation,
          merchant: publicMerchant(completed.merchant),
          state: buildRamasseurDashboard(auth.ramasseur),
        });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/ramasseurs') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return readJson(req)
      .then((body) => {
        const created = createRamasseurFromPayload(body || {});
        if (created.error) {
          return send(res, 400, { error: created.error });
        }
        return send(res, 201, { ok: true, ramasseur: publicRamasseur(created.ramasseur), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'GET' && pathname === '/api/ramasseurs') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return send(res, 200, { ramasseurs: clone(state.ramasseurs).map(publicRamasseur) });
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    const session = requireAdmin(req, res);
    if (!session) {
      return;
    }
    return send(res, 200, buildDashboard());
  }

  if (req.method === 'GET' && pathname === '/api/company/dashboard') {
    const auth = requireCompany(req, res);
    if (!auth) {
      return;
    }
    return send(res, 200, buildCompanyDashboard(auth.company));
  }

  if (req.method === 'POST' && pathname === '/api/simulate/randomize') {
    if (!requireAdmin(req, res)) {
      return;
    }
    randomizeSimulation();
    return send(res, 200, { ok: true, state: buildDashboard() });
  }

  if (req.method === 'POST' && pathname.startsWith('/api/baskets/') && pathname.endsWith('/toggle-full')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const basketId = pathname.split('/')[3];
    const basket = state.baskets.find((item) => item.id === basketId);
    if (!basket) return send(res, 404, { error: 'Bac introuvable.' });
    return readJson(req)
      .then((body) => {
        basket.full = typeof body.full === 'boolean' ? body.full : !basket.full;
        basket.fillLevel = basket.full ? Math.max(basket.fillLevel, THRESHOLD[basket.type] + 5) : 35;
        if (!basket.full) {
          basket.reclamationId = null;
        } else if ((basket.type === 'A' || basket.type === 'B') && !basket.reclamationId) {
          const created = createReclamationForBasket(basket.id);
          if (created.reclamation) {
            basket.reclamationId = created.reclamation.id;
          }
        }
        persistState();
        send(res, 200, { ok: true, basket, state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname.startsWith('/api/baskets/') && pathname.endsWith('/set-fill')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const basketId = pathname.split('/')[3];
    const basket = state.baskets.find((item) => item.id === basketId);
    if (!basket) return send(res, 404, { error: 'Bac introuvable.' });
    return readJson(req)
      .then((body) => {
        const nextFill = Number(body.fillLevel);
        if (Number.isNaN(nextFill)) return send(res, 400, { error: 'Le niveau de remplissage doit ...tre un nombre.' });
        basket.fillLevel = Math.max(0, Math.min(100, Math.round(nextFill)));
        basket.full = basket.fillLevel >= THRESHOLD[basket.type];
        if (!basket.full) {
          basket.reclamationId = null;
        } else if ((basket.type === 'A' || basket.type === 'B') && !basket.reclamationId) {
          const created = createReclamationForBasket(basket.id);
          if (created.reclamation) {
            basket.reclamationId = created.reclamation.id;
          }
        }
        persistState();
        send(res, 200, { ok: true, basket, state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/baskets/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const basketId = pathname.split('/')[3];
    const basket = state.baskets.find((item) => item.id === basketId);
    if (!basket) return send(res, 404, { error: 'Bac introuvable.' });
    return readJson(req)
      .then((body) => {
        updateBasketFromPayload(basket, body || {});
        return send(res, 200, { ok: true, basket, state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/baskets') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return readJson(req)
      .then((body) => {
        const basket = createBasketFromPayload(body || {});
        return send(res, 201, { ok: true, basket, state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }
  if (req.method === 'POST' && pathname === '/api/reclamations/dispatch') {
    if (!requireAdmin(req, res)) {
      return;
    }
    const tours = buildDispatchTours();
    return send(res, 200, { ok: true, tours: tours || [], animation: tours || [], state: buildDashboard() });
  }

  if (req.method === 'POST' && pathname.startsWith('/api/reclamations/') && pathname.endsWith('/complete')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const reclamationId = pathname.split('/')[3];
    const reclamation = state.reclamations.find((item) => item.id === reclamationId);
    if (!reclamation) return send(res, 404, { error: 'R...clamation introuvable.' });
    reclamation.status = 'completed';
    reclamation.completedAt = new Date().toISOString();
    const basket = state.baskets.find((item) => item.id === reclamation.basketId);
    if (basket) {
      basket.full = false;
      basket.fillLevel = 0;
      basket.reclamationId = null;
    }
    persistState();
    return send(res, 200, { ok: true, reclamation, state: buildDashboard() });
  }

  if (req.method === 'POST' && pathname === '/api/companies') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return readJson(req)
      .then((body) => {
        const username = String(body.username || '').trim();
        const password = String(body.password || '').trim();
        if (!username || !password) {
          return send(res, 400, { error: 'Le nom d...utilisateur et le mot de passe de l...entreprise sont obligatoires.' });
        }
        if (state.companies.some((entry) => entry.username === username)) {
          return send(res, 409, { error: "Ce nom d'utilisateur d'entreprise existe deja." });
        }
        const company = {
          id: `cmp-${String(state.sequences.companyCounter++).padStart(2, '0')}`,
          name: body.name || `Company ${state.sequences.companyCounter}`,
          username,
          password,
          acceptedTypes: Array.isArray(body.acceptedTypes) && body.acceptedTypes.length ? body.acceptedTypes : ['A'],
          acceptedMaterials: Array.isArray(body.acceptedMaterials) ? body.acceptedMaterials : [],
          requiredWeightKg: normalizeCompanyRequiredWeight(body.requiredWeightKg),
          turn: Number(body.turn) || 1,
          active: body.active !== false,
        };
        state.companies.push(company);
        persistState();
        send(res, 201, { ok: true, company: publicCompany(company), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/companies/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const companyId = pathname.split('/')[3];
    const company = state.companies.find((entry) => entry.id === companyId);
    if (!company) return send(res, 404, { error: 'Entreprise introuvable.' });
    return readJson(req)
      .then((body) => {
        if (typeof body.name === 'string' && body.name.trim()) {
          company.name = body.name.trim();
        }
        if (typeof body.password === 'string' && body.password.trim()) {
          company.password = body.password.trim();
        }
        if (Array.isArray(body.acceptedTypes) && body.acceptedTypes.length) {
          company.acceptedTypes = body.acceptedTypes;
        }
        if (Array.isArray(body.acceptedMaterials)) {
          company.acceptedMaterials = body.acceptedMaterials;
        }
        if (body.requiredWeightKg !== undefined) {
          company.requiredWeightKg = normalizeCompanyRequiredWeight(body.requiredWeightKg);
        }
        if (body.turn !== undefined) {
          const nextTurn = Number(body.turn);
          if (!Number.isNaN(nextTurn)) {
            company.turn = Math.max(1, Math.round(nextTurn));
          }
        }
        if (typeof body.active === 'boolean') {
          company.active = body.active;
        }
        persistState();
        return send(res, 200, { ok: true, company: publicCompany(company), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'POST' && pathname === '/api/trucks') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return readJson(req)
      .then((body) => {
        const truck = {
          id: `trk-${String(state.sequences.truckCounter++).padStart(2, '0')}`,
          driver: body.driver || 'New Driver',
          capacity: Number(body.capacity) || 8,
          available: body.available !== false,
          base: body.base || 'Sfax',
        };
        state.trucks.push(truck);
        persistState();
        send(res, 201, { ok: true, truck: publicTruck(truck), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'GET' && pathname === '/api/trucks') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return send(res, 200, { trucks: clone(state.trucks).map(publicTruck) });
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/trucks/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const truckId = pathname.split('/')[3];
    const truck = state.trucks.find((entry) => entry.id === truckId);
    if (!truck) return send(res, 404, { error: 'Camion introuvable.' });
    return readJson(req)
      .then((body) => {
        if (typeof body.driver === 'string' && body.driver.trim()) {
          truck.driver = body.driver.trim();
        }
        if (body.capacity !== undefined) {
          const nextCapacity = Number(body.capacity);
          if (!Number.isNaN(nextCapacity)) {
            truck.capacity = Math.max(1, Math.round(nextCapacity));
          }
        }
        if (typeof body.available === 'boolean') {
          truck.available = body.available;
        }
        if (typeof body.base === 'string' && body.base.trim()) {
          truck.base = body.base.trim();
        }
        persistState();
        return send(res, 200, { ok: true, truck: publicTruck(truck), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/trucks/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const truckId = pathname.split('/')[3];
    const index = state.trucks.findIndex((entry) => entry.id === truckId);
    if (index === -1) return send(res, 404, { error: 'Camion introuvable.' });
    const removed = state.trucks.splice(index, 1)[0];
    persistState();
    return send(res, 200, { ok: true, truck: publicTruck(removed), state: buildDashboard() });
  }

  if (req.method === 'GET' && pathname === '/api/workers') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return send(res, 200, { workers: clone(state.workers).map(publicWorker) });
  }

  if (req.method === 'POST' && pathname === '/api/workers') {
    if (!requireAdmin(req, res)) {
      return;
    }
    return readJson(req)
      .then((body) => {
        const worker = {
          id: `wrk-${String(state.sequences.workerCounter++).padStart(2, '0')}`,
          name: body.name || 'New Worker',
          role: body.role || 'Worker',
          active: body.active !== false,
        };
        state.workers.push(worker);
        persistState();
        return send(res, 201, { ok: true, worker: publicWorker(worker), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/workers/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const workerId = pathname.split('/')[3];
    const worker = state.workers.find((entry) => entry.id === workerId);
    if (!worker) return send(res, 404, { error: 'Agent introuvable.' });
    return readJson(req)
      .then((body) => {
        if (typeof body.name === 'string' && body.name.trim()) {
          worker.name = body.name.trim();
        }
        if (typeof body.role === 'string' && body.role.trim()) {
          worker.role = body.role.trim();
        }
        if (typeof body.active === 'boolean') {
          worker.active = body.active;
        }
        persistState();
        return send(res, 200, { ok: true, worker: publicWorker(worker), state: buildDashboard() });
      })
      .catch((error) => send(res, 400, { error: error.message }));
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/workers/')) {
    if (!requireAdmin(req, res)) {
      return;
    }
    const workerId = pathname.split('/')[3];
    const index = state.workers.findIndex((entry) => entry.id === workerId);
    if (index === -1) return send(res, 404, { error: 'Agent introuvable.' });
    const removed = state.workers.splice(index, 1)[0];
    persistState();
    return send(res, 200, { ok: true, worker: publicWorker(removed), state: buildDashboard() });
  }

  send(res, 404, { error: 'Route API introuvable.' });
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Auth-Token');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS' && pathname.startsWith('/api/')) {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname);
    return;
  }

  if (pathname === '/' || pathname === '/login' || pathname === '/admin' || pathname === '/company' || pathname === '/simulator') {
    serveStatic(res, path.join(PUBLIC_DIR, 'index.html'));
    return;
  }

  const filePath = path.join(PUBLIC_DIR, pathname);
  serveStatic(res, filePath);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Tunisia municipality waste platform running at http://localhost:${PORT}`);
  console.log(`Accessible on your LAN at http://<your-pc-ip>:${PORT}`);
});

