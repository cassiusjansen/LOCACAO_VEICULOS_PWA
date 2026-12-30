// ============================================================================
// Offline State & Persistence (localStorage) — Schema v2 + Sync Queue
// theme & draft stay strictly local per device. Zero hardcoded company PII.
// ============================================================================
import { uid } from './utils.js';

const STORAGE_KEY = 'locacao_pwa_state_v1';
export const SCHEMA_VERSION = 2;

export function createEmptyCompany() {
  return {
    nomeEmpresarial: '',
    naturezaJuridica: '',
    cnpj: '',
    titularNome: '',
    titularNacionalidade: '',
    titularEstadoCivil: '',
    titularRg: '',
    titularCpf: '',
    endereco: '',
    email: '',
    telefone: '',
    whatsapp: '',
    banco: '',
    agencia: '',
    conta: '',
    chavePix: '',
    titularConta: '',
    logoBase64: ''
  };
}

export function createDefaultSettings() {
  return {
    cidadeUf: '',
    foro: '',
    taxaAdm: 15,
    multaAntecipada: 30,
    idadeMinima: 21,
    tempoCnhAnos: 2,
    prazoManutencaoDias: 3,
    lavagemEspecial: 150,
    copiaChave: 250,
    litroCombustivel: 7,
    tipoAssinatura: 'Eletrônica',
    viasPadrao: 2,
    vistoriadores: '',
    seqPorAno: {}
  };
}

export function createDefaultSyncMeta() {
  return {
    locadoraId: null,
    role: null,
    lastSyncedAt: null,
    pending: {
      settings: false,
      fleet: [],
      clients: [],
      contracts: []
    },
    tombstones: {
      fleet: [],
      clients: [],
      contracts: []
    }
  };
}

export function createDefaultInspection(vehicle = {}, condutor = {}) {
  return {
    dataVistoria: new Date().toISOString().slice(0, 10),
    horaVistoria: new Date().toTimeString().slice(0, 5),
    localVistoria: '',
    responsavelVistoria: '',
    condutorUid: condutor.uid || '',
    hodometroKm: vehicle.kmEntrega || '',
    hodometroFoto: '',
    combustivel: 'cheio',
    bateriaPct: '',
    caboRecarga: 'N/A',
    ultimaRevisao: vehicle.ultimaRevisao || '',
    proximaRevisao: vehicle.proximaRevisao || '',
    luzesAlerta: 'nenhuma',
    luzesAlertaDesc: '',
    docsAcessorios: {
      crlv: '',
      manual: '',
      apolice: '',
      chavePrincipal: '',
      chaveReserva: '',
      estepe: '',
      macacoChaveRoda: '',
      triangulo: '',
      extintor: '',
      segredoRoda: '',
      tapetes: '',
      tapetesQtd: '',
      tampao: '',
      antenaCalotas: '',
      multimidia: '',
      suporteCarregador: '',
      tagPedagio: ''
    },
    externa: {},
    pneus: [
      { pos: 'Dianteiro esquerdo', marca: '', medida: '', sulco: '', estado: 'Bom', roda: 'Boa' },
      { pos: 'Dianteiro direito', marca: '', medida: '', sulco: '', estado: 'Bom', roda: 'Boa' },
      { pos: 'Traseiro esquerdo', marca: '', medida: '', sulco: '', estado: 'Bom', roda: 'Boa' },
      { pos: 'Traseiro direito', marca: '', medida: '', sulco: '', estado: 'Bom', roda: 'Boa' },
      { pos: 'Estepe', marca: '', medida: '', sulco: '', estado: 'Bom', roda: 'Boa' }
    ],
    interior: {},
    mecanica: {},
    rastreadorInstalado: vehicle.rastreador ? 'Sim' : 'Não',
    posicaoConferida: vehicle.rastreador ? 'Sim' : 'Não',
    bloqueador: vehicle.bloqueador ? 'Sim' : 'Não',
    cameraVeicular: vehicle.cameraVeicular ? 'Sim' : 'Não',
    kitGnv: vehicle.kitGnv ? 'Sim' : 'Não',
    gnvCsvValidade: vehicle.gnvCsvValidade || '',
    gnvRetesteCilindro: vehicle.gnvRetesteCilindro || '',
    equipObs: '',
    avariasMapa: [],
    registrosMidia: {},
    totalFotos: '',
    duracaoVideo: '',
    localArmazenamento: '',
    enviadoPor: 'WhatsApp',
    enviadoDataHora: '',
    ressalvaLocadora: '',
    ressalvaLocataria: ''
  };
}

export function syncVehicleToInspection(vehicle, vistoria) {
  if (!vehicle || !vistoria) return vistoria;
  if (!vistoria.hodometroKm && vehicle.kmEntrega) vistoria.hodometroKm = vehicle.kmEntrega;
  if (!vistoria.ultimaRevisao && vehicle.ultimaRevisao) vistoria.ultimaRevisao = vehicle.ultimaRevisao;
  if (!vistoria.proximaRevisao && vehicle.proximaRevisao) vistoria.proximaRevisao = vehicle.proximaRevisao;
  if (vehicle.rastreador && vistoria.rastreadorInstalado !== 'Sim') {
    vistoria.rastreadorInstalado = 'Sim';
    vistoria.posicaoConferida = 'Sim';
  }
  if (vehicle.bloqueador && vistoria.bloqueador !== 'Sim') vistoria.bloqueador = 'Sim';
  if (vehicle.cameraVeicular && vistoria.cameraVeicular !== 'Sim') vistoria.cameraVeicular = 'Sim';
  if (vehicle.kitGnv && vistoria.kitGnv !== 'Sim') {
    vistoria.kitGnv = 'Sim';
    if (!vistoria.gnvCsvValidade && vehicle.gnvCsvValidade) vistoria.gnvCsvValidade = vehicle.gnvCsvValidade;
    if (!vistoria.gnvRetesteCilindro && vehicle.gnvRetesteCilindro) vistoria.gnvRetesteCilindro = vehicle.gnvRetesteCilindro;
  }
  return vistoria;
}

export function createEmptyDraft(defaults = createDefaultSettings()) {
  const anoAtual = String(new Date().getFullYear());
  const nextNum = (defaults.seqPorAno?.[anoAtual] || 0) + 1;
  const numeroSugerido = `${String(nextNum).padStart(3, '0')}/${anoAtual}`;

  return {
    id: uid('ctr'),
    status: 'rascunho',
    criadoEm: new Date().toISOString(),
    numero: numeroSugerido,
    tipoAssinatura: defaults.tipoAssinatura || 'Eletrônica',
    numVias: defaults.viasPadrao || 2,
    cidadeUf: defaults.cidadeUf || '',
    foro: defaults.foro || '',
    dataAssinatura: new Date().toISOString().slice(0, 10),
    locataria: {
      tipo: 'PF',
      nome: '',
      cpfCnpj: '',
      rgIe: '',
      estadoCivilProfissao: '',
      endereco: '',
      repNome: '',
      repCpf: '',
      repCargo: '',
      email: '',
      telefoneWhatsapp: ''
    },
    temFiador: false,
    fiador: {
      nome: '',
      cpf: '',
      rg: '',
      estadoCivil: 'Solteiro(a)',
      regimeBens: '',
      uniaoEstavel: false,
      enderecoEmailWhatsapp: '',
      conjugeNome: '',
      conjugeCpf: ''
    },
    condicoes: {
      prazoMeses: 6,
      dataInicio: new Date().toISOString().slice(0, 10),
      periodicidade: 'semana',
      diaVencimento: '5',
      tipoVencimento: 'antecipado',
      formaPagamento: 'Pix',
      caucaoValor: '',
      caucaoData: new Date().toISOString().slice(0, 10),
      franquiaKm: '5000',
      kmLivre: false,
      kmExcedente: '0,60',
      responsavelSeguro: 'Locadora',
      destinacao: 'Uso para trabalho, inclusive transporte remunerado por aplicativo (autorizado)',
      atividadePlataformas: 'Uber / 99',
      areaCirculacao: 'Estado de São Paulo',
      taxaAdm: defaults.taxaAdm ?? 15,
      multaAntecipada: defaults.multaAntecipada ?? 30,
      idadeMinima: defaults.idadeMinima ?? 21,
      tempoCnhAnos: defaults.tempoCnhAnos ?? 2,
      prazoManutencaoDias: defaults.prazoManutencaoDias ?? 3,
      lavagemEspecial: defaults.lavagemEspecial ?? 150,
      copiaChave: defaults.copiaChave ?? 250,
      litroCombustivel: defaults.litroCombustivel ?? 7,
      diariaPosNotificacao: ''
    },
    veiculos: [],
    condutores: [],
    vistorias: {},
    devolucoes: {}
  };
}

export function migrateContractV1ToV2(contract) {
  if (!contract || typeof contract !== 'object') return contract;
  const c = { ...contract };

  c.veiculos = Array.isArray(c.veiculos)
    ? c.veiculos.map((v) => ({ ...v, uid: v.uid || uid('cv') }))
    : [];

  c.condutores = Array.isArray(c.condutores)
    ? c.condutores.map((d) => ({ ...d, uid: d.uid || uid('drv') }))
    : [];

  if (c.fiador) {
    c.fiador = { ...c.fiador };
    if (c.fiador.cpf === undefined) c.fiador.cpf = c.fiador.cpfRg || '';
    if (c.fiador.rg === undefined) c.fiador.rg = '';
  }

  c.vistorias = c.vistorias && typeof c.vistorias === 'object' ? { ...c.vistorias } : {};
  const firstUid = c.veiculos[0]?.uid || 'default';
  if (c.vistoria && typeof c.vistoria === 'object' && !c.vistorias[firstUid]) {
    c.vistorias[firstUid] = { ...createDefaultInspection(c.veiculos[0]), ...c.vistoria };
  }
  delete c.vistoria;

  c.devolucoes = c.devolucoes && typeof c.devolucoes === 'object' ? { ...c.devolucoes } : {};
  if (c.devolucao && typeof c.devolucao === 'object' && !c.devolucoes[firstUid]) {
    c.devolucoes[firstUid] = { ...c.devolucao };
  }
  delete c.devolucao;

  return c;
}

function normalizeSyncMeta(rawMeta) {
  const base = createDefaultSyncMeta();
  if (!rawMeta || typeof rawMeta !== 'object') return base;
  return {
    locadoraId: rawMeta.locadoraId || null,
    role: rawMeta.role || null,
    lastSyncedAt: rawMeta.lastSyncedAt || null,
    pending: {
      settings: Boolean(rawMeta.pending?.settings),
      fleet: Array.isArray(rawMeta.pending?.fleet) ? [...new Set(rawMeta.pending.fleet)] : [],
      clients: Array.isArray(rawMeta.pending?.clients) ? [...new Set(rawMeta.pending.clients)] : [],
      contracts: Array.isArray(rawMeta.pending?.contracts) ? [...new Set(rawMeta.pending.contracts)] : []
    },
    tombstones: {
      fleet: Array.isArray(rawMeta.tombstones?.fleet) ? [...new Set(rawMeta.tombstones.fleet)] : [],
      clients: Array.isArray(rawMeta.tombstones?.clients) ? [...new Set(rawMeta.tombstones.clients)] : [],
      contracts: Array.isArray(rawMeta.tombstones?.contracts) ? [...new Set(rawMeta.tombstones.contracts)] : []
    }
  };
}

export function migrateStateV1ToV2(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    version: SCHEMA_VERSION,
    theme: data.theme || 'dark',
    lastBackupAt: data.lastBackupAt || null,
    company: { ...createEmptyCompany(), ...(data.company || {}) },
    defaults: { ...createDefaultSettings(), ...(data.defaults || {}) },
    fleet: Array.isArray(data.fleet) ? data.fleet : [],
    clients: Array.isArray(data.clients) ? data.clients : [],
    contracts: Array.isArray(data.contracts) ? data.contracts.map(migrateContractV1ToV2) : [],
    draft: data.draft ? migrateContractV1ToV2(data.draft) : null,
    syncMeta: normalizeSyncMeta(data.syncMeta)
  };
}

export function hasDraftContent(draft) {
  if (!draft) return false;
  if (draft.locataria?.nome?.trim()) return true;
  if (draft.veiculos?.length > 0) return true;
  if (draft.condutores?.length > 0) return true;
  if (draft.vistorias && Object.keys(draft.vistorias).length > 0) return true;
  return false;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return migrateStateV1ToV2(JSON.parse(raw));
  } catch (e) {
    console.error('Erro ao carregar localStorage:', e);
  }
  return migrateStateV1ToV2({});
}

let state = loadState();
const mutationListeners = new Set();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Erro ao salvar localStorage:', e);
  }
}

function notifyMutation() {
  mutationListeners.forEach((fn) => {
    try { fn(); } catch (_) {}
  });
}

function addUnique(arr, id) {
  if (id && !arr.includes(id)) arr.push(id);
}

function removeItem(arr, id) {
  const idx = arr.indexOf(id);
  if (idx >= 0) arr.splice(idx, 1);
}

export const store = {
  getState: () => state,

  onMutation(fn) {
    mutationListeners.add(fn);
    return () => mutationListeners.delete(fn);
  },

  isCompanyConfigured: () => Boolean(state.company.nomeEmpresarial && state.company.cnpj),

  // Theme stays strictly local (never synced)
  setTheme(theme) {
    state.theme = theme;
    persist();
    document.documentElement.setAttribute('data-theme', theme);
  },

  saveCompany(companyData, defaultsData) {
    state.company = { ...createEmptyCompany(), ...companyData };
    if (defaultsData) {
      state.defaults = { ...state.defaults, ...defaultsData };
    }
    state.syncMeta.pending.settings = true;
    persist();
    notifyMutation();
  },

  // Fleet CRUD
  upsertVehicle(vehicle) {
    const v = { ...vehicle, id: vehicle.id || uid('veh') };
    const idx = state.fleet.findIndex((x) => x.id === v.id);
    if (idx >= 0) state.fleet[idx] = v;
    else state.fleet.unshift(v);
    removeItem(state.syncMeta.tombstones.fleet, v.id);
    addUnique(state.syncMeta.pending.fleet, v.id);
    persist();
    notifyMutation();
    return v;
  },

  deleteVehicle(id) {
    state.fleet = state.fleet.filter((x) => x.id !== id);
    addUnique(state.syncMeta.tombstones.fleet, id);
    addUnique(state.syncMeta.pending.fleet, id);
    persist();
    notifyMutation();
  },

  // Clients CRUD
  upsertClient(client) {
    if (!client.nome) return null;
    const c = { ...client, id: client.id || uid('cli'), atualizadoEm: new Date().toISOString() };
    const idx = state.clients.findIndex(
      (x) => x.id === c.id || (c.cpfCnpj && x.cpfCnpj && x.cpfCnpj === c.cpfCnpj)
    );
    let finalId = c.id;
    if (idx >= 0) {
      finalId = state.clients[idx].id;
      state.clients[idx] = { ...state.clients[idx], ...c, id: finalId };
    } else {
      state.clients.unshift(c);
    }
    removeItem(state.syncMeta.tombstones.clients, finalId);
    addUnique(state.syncMeta.pending.clients, finalId);
    persist();
    notifyMutation();
    return state.clients.find((x) => x.id === finalId);
  },

  deleteClient(id) {
    state.clients = state.clients.filter((x) => x.id !== id);
    addUnique(state.syncMeta.tombstones.clients, id);
    addUnique(state.syncMeta.pending.clients, id);
    persist();
    notifyMutation();
  },

  // Draft stays strictly local (never synced)
  getDraft() {
    if (!state.draft) {
      state.draft = createEmptyDraft(state.defaults);
      persist();
    }
    return state.draft;
  },

  saveDraft(draft) {
    state.draft = draft;
    persist();
  },

  resetDraft() {
    state.draft = createEmptyDraft(state.defaults);
    persist();
    return state.draft;
  },

  // Contracts History
  saveContract(contract) {
    const migrated = migrateContractV1ToV2(contract);
    const hasAnyDevolucao = Object.keys(migrated.devolucoes || {}).length > 0;
    const finalContract = {
      ...migrated,
      id: migrated.id || uid('ctr'),
      status: hasAnyDevolucao ? 'devolvido' : 'ativo',
      atualizadoEm: new Date().toISOString()
    };

    const idx = state.contracts.findIndex((x) => x.id === finalContract.id);
    if (idx >= 0) {
      state.contracts[idx] = finalContract;
    } else {
      state.contracts.unshift(finalContract);
      const match = String(finalContract.numero || '').match(/^(\d+)\/(\d{4})$/);
      if (match) {
        const num = parseInt(match[1], 10);
        const ano = match[2];
        const prev = state.defaults.seqPorAno?.[ano] || 0;
        if (num > prev) {
          state.defaults.seqPorAno = { ...(state.defaults.seqPorAno || {}), [ano]: num };
          state.syncMeta.pending.settings = true;
        }
      }
    }

    removeItem(state.syncMeta.tombstones.contracts, finalContract.id);
    addUnique(state.syncMeta.pending.contracts, finalContract.id);

    if (finalContract.locataria?.nome) {
      this.upsertClient({
        ...finalContract.locataria,
        condutoresSalvos: finalContract.condutores || []
      });
    } else {
      persist();
      notifyMutation();
    }

    return finalContract;
  },

  getContract(id) {
    return state.contracts.find((c) => c.id === id) || null;
  },

  deleteContract(id) {
    state.contracts = state.contracts.filter((x) => x.id !== id);
    addUnique(state.syncMeta.tombstones.contracts, id);
    addUnique(state.syncMeta.pending.contracts, id);
    persist();
    notifyMutation();
  },

  // ---------------- Sync Helpers (do NOT re-mark pending) ----------------
  getSyncMeta: () => state.syncMeta,

  updateSyncMeta(patch) {
    state.syncMeta = normalizeSyncMeta({ ...state.syncMeta, ...patch });
    persist();
  },

  getPendingCount() {
    const p = state.syncMeta.pending;
    return (p.settings ? 1 : 0) + p.fleet.length + p.clients.length + p.contracts.length;
  },

  clearPendingSettings() {
    state.syncMeta.pending.settings = false;
    persist();
  },

  clearPendingItem(collection, id) {
    removeItem(state.syncMeta.pending[collection], id);
    removeItem(state.syncMeta.tombstones[collection], id);
    persist();
  },

  markAllPending() {
    state.syncMeta.pending.settings = true;
    state.fleet.forEach((v) => addUnique(state.syncMeta.pending.fleet, v.id));
    state.clients.forEach((c) => addUnique(state.syncMeta.pending.clients, c.id));
    state.contracts.forEach((c) => addUnique(state.syncMeta.pending.contracts, c.id));
    persist();
  },

  applyRemoteBatch({ settingsRow, fleetRows = [], clientRows = [], contractRows = [], maxUpdatedAt }) {
    const p = state.syncMeta.pending;

    if (settingsRow && !p.settings) {
      if (settingsRow.company && Object.keys(settingsRow.company).length > 0) {
        state.company = { ...createEmptyCompany(), ...settingsRow.company };
      }
      if (settingsRow.defaults && Object.keys(settingsRow.defaults).length > 0) {
        state.defaults = { ...createDefaultSettings(), ...settingsRow.defaults };
      }
    }

    const mergeCollection = (colName, rows, transform) => {
      const pendingSet = new Set(p[colName]);
      rows.forEach((row) => {
        if (pendingSet.has(row.id)) return;
        if (row.deleted_at) {
          state[colName] = state[colName].filter((x) => x.id !== row.id);
        } else {
          const item = transform ? transform({ ...(row.data || {}), id: row.id }) : { ...(row.data || {}), id: row.id };
          const idx = state[colName].findIndex((x) => x.id === row.id);
          if (idx >= 0) state[colName][idx] = item;
          else state[colName].unshift(item);
        }
      });
    };

    mergeCollection('fleet', fleetRows);
    mergeCollection('clients', clientRows);
    mergeCollection('contracts', contractRows, migrateContractV1ToV2);

    if (maxUpdatedAt) {
      state.syncMeta.lastSyncedAt = maxUpdatedAt;
    }
    persist();
  },

  clearLocalData() {
    const currentTheme = state.theme;
    state = migrateStateV1ToV2({ theme: currentTheme });
    persist();
  },

  // Backup / Restore JSON (v2 with v1 migration)
  exportBackupJSON() {
    state.lastBackupAt = new Date().toISOString();
    persist();
    return JSON.stringify({
      exportedAt: state.lastBackupAt,
      version: SCHEMA_VERSION,
      data: {
        theme: state.theme,
        lastBackupAt: state.lastBackupAt,
        company: state.company,
        defaults: state.defaults,
        fleet: state.fleet,
        clients: state.clients,
        contracts: state.contracts,
        draft: state.draft
      }
    }, null, 2);
  },

  importBackupJSON(jsonString, { markPending = false } = {}) {
    const parsed = JSON.parse(jsonString);
    const data = parsed.data || parsed;
    if (!data || typeof data !== 'object') {
      throw new Error('Formato de backup inválido.');
    }
    const prevSyncMeta = state.syncMeta;
    state = migrateStateV1ToV2(data);
    state.syncMeta = normalizeSyncMeta({
      ...prevSyncMeta,
      lastSyncedAt: prevSyncMeta.lastSyncedAt
    });
    if (markPending) {
      this.markAllPending();
    } else {
      persist();
    }
    document.documentElement.setAttribute('data-theme', state.theme);
    return state;
  }
};
