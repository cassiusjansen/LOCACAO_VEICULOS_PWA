// ============================================================================
// App Entrypoint: Hash Router, Themes, Offline Status, SW Update & ARIA
// ============================================================================
import { store, createEmptyDraft, hasDraftContent } from './store.js';
import { refreshIcons, showToast, showModal } from './utils.js';
import { initSync, onSyncStatusChange, syncNow, getSyncStatus } from './sync.js';
import { renderCompanyView } from './views/company.js';
import { renderFleetView } from './views/fleet.js';
import { renderClientsView } from './views/clients.js';
import { renderWizardView } from './views/wizard.js';
import { renderHistoryView } from './views/history.js';
import { renderDevolucaoView } from './views/devolucao.js';
import { renderPrintPreviewView } from './views/print-preview.js';

const DEFAULT_TITLE = 'Locação & Vistoria Pro';
const THEME_COLORS = {
  dark: '#0B0F17',
  light: '#F8FAFC',
  sepia: '#F6F2EA'
};

const mainEl = document.getElementById('app-main');

function applyThemeUI(theme) {
  store.setTheme(theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.dark);

  document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
    const active = btn.dataset.themeBtn === theme;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.style.backgroundColor = active ? 'var(--accent-soft)' : 'transparent';
    btn.style.color = active ? 'var(--accent)' : 'var(--text-secondary)';
  });
}

function updateHeaderCompany() {
  const el = document.getElementById('header-company-name');
  const { company } = store.getState();
  if (el) {
    el.textContent = company.nomeEmpresarial || 'Configure sua Locadora';
  }
}

function updateOfflineBadge() {
  const badge = document.getElementById('offline-badge');
  if (badge) {
    badge.classList.toggle('hidden', navigator.onLine);
  }
}

function setActiveNav(route) {
  const highlightRoute = (route === 'devolucao' || route === 'print') ? 'history' : route;
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    const isActive = btn.dataset.nav === highlightRoute;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

function buildHash(route, params = {}) {
  if (route === 'devolucao' && params.contractId) {
    return `#/devolucao/${encodeURIComponent(params.contractId)}`;
  }
  if (route === 'print' && params.contractId) {
    const scope = params.scope || 'completo';
    return `#/print/${encodeURIComponent(params.contractId)}?scope=${encodeURIComponent(scope)}`;
  }
  return `#/${route}`;
}

function parseHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  if (!raw) return null;
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const route = segments[0] || 'history';
  const params = {};
  if (segments[1]) params.contractId = decodeURIComponent(segments[1]);
  if (queryPart) {
    const sp = new URLSearchParams(queryPart);
    if (sp.get('scope')) params.scope = sp.get('scope');
  }
  return { route, params };
}

function scrollTopForRoute(route) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const behavior = (route === 'print' || reduced) ? 'instant' : 'smooth';
  window.scrollTo({ top: 0, behavior });
}

function updateDocumentTitle(route, params = {}) {
  if (route !== 'print' || !params.contractId) {
    document.title = DEFAULT_TITLE;
    return;
  }
  const c = store.getContract(params.contractId);
  if (!c) {
    document.title = DEFAULT_TITLE;
    return;
  }
  const num = String(c.numero || 'contrato').replace(/[^\w-]+/g, '-');
  const placa = String(c.veiculos?.[0]?.placa || '').replace(/[^\w-]+/g, '');
  const prefixMap = {
    vistoria: 'Vistoria',
    anexo1: 'AnexoI',
    anexo3a: 'AnexoIIIA',
    anexo4: 'Devolucao',
    contrato: 'Contrato',
    completo: 'Contrato_Completo'
  };
  const prefix = prefixMap[params.scope || 'completo'] || 'Contrato';
  document.title = [prefix, num, placa].filter(Boolean).join('_');
}

function renderRoute(route, params = {}) {
  setActiveNav(route);
  updateHeaderCompany();
  updateDocumentTitle(route, params);

  if (route === 'company') {
    renderCompanyView(mainEl, {
      onSaved: () => updateHeaderCompany()
    });
  } else if (route === 'fleet') {
    renderFleetView(mainEl);
  } else if (route === 'clients') {
    renderClientsView(mainEl, {
      onUseClient: (cli) => {
        const applyClient = () => {
          const draft = createEmptyDraft(store.getState().defaults);
          draft.locataria = {
            tipo: cli.tipo || 'PF',
            nome: cli.nome || '',
            cpfCnpj: cli.cpfCnpj || '',
            rgIe: cli.rgIe || '',
            estadoCivilProfissao: cli.estadoCivilProfissao || '',
            endereco: cli.endereco || '',
            repNome: cli.repNome || '',
            repCpf: cli.repCpf || '',
            repCargo: cli.repCargo || '',
            email: cli.email || '',
            telefoneWhatsapp: cli.telefoneWhatsapp || ''
          };
          store.saveDraft(draft);
          showToast(`Novo contrato iniciado para ${cli.nome}`, 'info');
          navigate('wizard');
        };

        const currentDraft = store.getState().draft;
        if (hasDraftContent(currentDraft)) {
          showModal({
            title: 'Substituir rascunho atual?',
            body: 'Já existe um rascunho em andamento no assistente. Deseja substituí-lo por um novo contrato para este cliente?',
            confirmText: 'Substituir rascunho',
            danger: true,
            onConfirm: applyClient
          });
        } else {
          applyClient();
        }
      }
    });
  } else if (route === 'wizard') {
    renderWizardView(mainEl, {
      onFinishAndPrint: (contractId) => navigate('print', { contractId, scope: 'completo' })
    });
  } else if (route === 'devolucao') {
    renderDevolucaoView(mainEl, params.contractId, {
      onBack: () => navigate('history'),
      onPrint: (contractId, scope) => navigate('print', { contractId, scope })
    });
  } else if (route === 'print') {
    renderPrintPreviewView(mainEl, params.contractId, params.scope || 'completo', {
      onBack: () => navigate('history'),
      onScopeChange: (newScope) => {
        updateDocumentTitle('print', { contractId: params.contractId, scope: newScope });
        const newHash = buildHash('print', { contractId: params.contractId, scope: newScope });
        if (location.hash !== newHash) {
          history.replaceState(null, '', newHash);
        }
      }
    });
  } else {
    renderHistoryView(mainEl, {
      onNew: () => navigate('wizard'),
      onEditDraft: () => navigate('wizard'),
      onPrint: (contractId) => navigate('print', { contractId, scope: 'completo' }),
      onReturn: (contractId) => navigate('devolucao', { contractId })
    });
  }

  scrollTopForRoute(route);
}

export function navigate(route, params = {}) {
  const targetHash = buildHash(route, params);
  if (location.hash !== targetHash) {
    location.hash = targetHash;
  } else {
    renderRoute(route, params);
  }
}

window.addEventListener('hashchange', () => {
  const parsed = parseHash();
  if (parsed) renderRoute(parsed.route, parsed.params);
});

// Bind Theme Switcher
document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
  btn.addEventListener('click', () => applyThemeUI(btn.dataset.themeBtn));
});

// Bind Navigation
document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.nav));
});

// Online / Offline indicator
window.addEventListener('online', updateOfflineBadge);
window.addEventListener('offline', updateOfflineBadge);
updateOfflineBadge();

// Sync Status Pill in Header
const syncBtn = document.getElementById('sync-status-btn');
const syncLabel = document.getElementById('sync-status-label');

onSyncStatusChange((status) => {
  if (!syncBtn || !syncLabel) return;
  syncLabel.textContent = status.label;
  syncBtn.classList.remove('badge-success', 'badge-accent', 'badge-warning', 'badge-danger');
  if (status.state === 'synced') syncBtn.classList.add('badge-success');
  else if (status.state === 'pending' || status.state === 'offline') syncBtn.classList.add('badge-warning');
  else syncBtn.classList.add('badge-accent');
});

syncBtn?.addEventListener('click', async () => {
  const st = getSyncStatus();
  if (!st.configured || !st.loggedIn) {
    navigate('company');
    return;
  }
  const res = await syncNow({
    onDataUpdated: () => {
      const parsed = parseHash();
      if (parsed && parsed.route !== 'wizard') renderRoute(parsed.route, parsed.params);
      else updateHeaderCompany();
    }
  });
  if (res?.ok) showToast('Sincronizado com a nuvem!', 'success');
  else if (res?.error) showToast('Erro ao sincronizar: ' + res.error, 'danger');
});

initSync({
  onDataUpdated: () => {
    updateHeaderCompany();
    const parsed = parseHash();
    if (parsed && parsed.route !== 'wizard' && parsed.route !== 'print') {
      renderRoute(parsed.route, parsed.params);
    }
  }
});

// Service Worker with controlled update prompt
if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      const promptUpdate = (worker) => {
        if (!worker) return;
        showToast('Nova versão disponível!', 'info', {
          actionLabel: 'Atualizar',
          duration: 0,
          onAction: () => worker.postMessage({ type: 'SKIP_WAITING' })
        });
      };

      if (reg.waiting) promptUpdate(reg.waiting);

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            promptUpdate(newWorker);
          }
        });
      });
    }).catch((err) => {
      console.warn('Service Worker não registrado:', err);
    });
  });
}

// Initial Boot
applyThemeUI(store.getState().theme || 'dark');
refreshIcons();

const initialParsed = parseHash();
if (initialParsed) {
  renderRoute(initialParsed.route, initialParsed.params);
} else if (!store.isCompanyConfigured()) {
  navigate('company');
} else {
  navigate('history');
}
