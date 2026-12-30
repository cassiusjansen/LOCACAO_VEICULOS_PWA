// ============================================================================
// Offline State & Persistence (localStorage) — Zero hardcoded company PII
// ============================================================================
import { uid } from './utils.js';

const STORAGE_KEY = 'locacao_pwa_state_v1';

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
    seqPorAno: {}
  };
}

export function createDefaultInspection(vehicle = {}, condutor = {}) {
  return {
    dataVistoria: new Date().toISOString().slice(0, 10),
    horaVistoria: new Date().toTimeString().slice(0, 5),
    localVistoria: '',
    responsavelVistoria: '',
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
      crlv: 'Sim',
      manual: 'Sim',
      apolice: 'Sim',
      chavePrincipal: 'Sim',
      chaveReserva: 'Não',
      estepe: 'Sim',
      macacoChaveRoda: 'Sim',
      triangulo: 'Sim',
      extintor: 'Não',
      segredoRoda: 'Não',
      tapetes: 'Sim',
      tapetesQtd: '4',
      tampao: 'Sim',
      antenaCalotas: 'Sim',
      multimidia: 'Sim',
      suporteCarregador: 'Não',
      tagPedagio: 'Não'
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
    ressalvaLocataria: '',
    condutorNome: condutor.nome || '',
    condutorCpf: condutor.cpf || ''
  };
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
      cpfRg: '',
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
    vistoria: createDefaultInspection(),
    devolucao: null
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme || 'dark',
        company: { ...createEmptyCompany(), ...(parsed.company || {}) },
        defaults: { ...createDefaultSettings(), ...(parsed.defaults || {}) },
        fleet: Array.isArray(parsed.fleet) ? parsed.fleet : [],
        clients: Array.isArray(parsed.clients) ? parsed.clients : [],
        contracts: Array.isArray(parsed.contracts) ? parsed.contracts : [],
        draft: parsed.draft || null
      };
    }
  } catch (e) {
    console.error('Erro ao carregar localStorage:', e);
  }
  return {
    theme: 'dark',
    company: createEmptyCompany(),
    defaults: createDefaultSettings(),
    fleet: [],
    clients: [],
    contracts: [],
    draft: null
  };
}

let state = loadState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Erro ao salvar localStorage:', e);
  }
}

export const store = {
  getState: () => state,

  isCompanyConfigured: () => Boolean(state.company.nomeEmpresarial && state.company.cnpj),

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
    persist();
  },

  // Fleet CRUD
  upsertVehicle(vehicle) {
    const v = { ...vehicle, id: vehicle.id || uid('veh') };
    const idx = state.fleet.findIndex((x) => x.id === v.id);
    if (idx >= 0) state.fleet[idx] = v;
    else state.fleet.unshift(v);
    persist();
    return v;
  },

  deleteVehicle(id) {
    state.fleet = state.fleet.filter((x) => x.id !== id);
    persist();
  },

  // Clients CRUD
  upsertClient(client) {
    if (!client.nome) return null;
    const c = { ...client, id: client.id || uid('cli'), atualizadoEm: new Date().toISOString() };
    const idx = state.clients.findIndex(
      (x) => x.id === c.id || (c.cpfCnpj && x.cpfCnpj && x.cpfCnpj === c.cpfCnpj)
    );
    if (idx >= 0) state.clients[idx] = { ...state.clients[idx], ...c, id: state.clients[idx].id };
    else state.clients.unshift(c);
    persist();
    return c;
  },

  deleteClient(id) {
    state.clients = state.clients.filter((x) => x.id !== id);
    persist();
  },

  // Draft auto-save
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
    const finalContract = {
      ...contract,
      id: contract.id || uid('ctr'),
      status: contract.devolucao ? 'devolvido' : 'ativo',
      atualizadoEm: new Date().toISOString()
    };

    const idx = state.contracts.findIndex((x) => x.id === finalContract.id);
    if (idx >= 0) {
      state.contracts[idx] = finalContract;
    } else {
      state.contracts.unshift(finalContract);
      // Increment sequential counter for year
      const match = String(finalContract.numero || '').match(/^(\d+)\/(\d{4})$/);
      if (match) {
        const num = parseInt(match[1], 10);
        const ano = match[2];
        const prev = state.defaults.seqPorAno?.[ano] || 0;
        if (num > prev) {
          state.defaults.seqPorAno = { ...(state.defaults.seqPorAno || {}), [ano]: num };
        }
      }
    }

    // Auto-save client for future reuse
    if (finalContract.locataria?.nome) {
      this.upsertClient({
        ...finalContract.locataria,
        condutoresSalvos: finalContract.condutores || []
      });
    }

    persist();
    return finalContract;
  },

  getContract(id) {
    return state.contracts.find((c) => c.id === id) || null;
  },

  deleteContract(id) {
    state.contracts = state.contracts.filter((x) => x.id !== id);
    persist();
  },

  // Backup / Restore JSON
  exportBackupJSON() {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      version: 1,
      data: state
    }, null, 2);
  },

  importBackupJSON(jsonString) {
    const parsed = JSON.parse(jsonString);
    const data = parsed.data || parsed;
    if (!data || typeof data !== 'object') {
      throw new Error('Formato de backup inválido.');
    }
    state = {
      theme: data.theme || state.theme,
      company: { ...createEmptyCompany(), ...(data.company || {}) },
      defaults: { ...createDefaultSettings(), ...(data.defaults || {}) },
      fleet: Array.isArray(data.fleet) ? data.fleet : [],
      clients: Array.isArray(data.clients) ? data.clients : [],
      contracts: Array.isArray(data.contracts) ? data.contracts : [],
      draft: data.draft || null
    };
    persist();
    document.documentElement.setAttribute('data-theme', state.theme);
    return state;
  }
};
