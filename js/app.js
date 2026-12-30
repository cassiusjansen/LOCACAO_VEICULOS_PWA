// ============================================================================
// App Entrypoint: Router, Themes, First-Use Setup & Service Worker
// ============================================================================
import { store, createEmptyDraft } from './store.js';
import { refreshIcons, showToast } from './utils.js';
import { renderCompanyView } from './views/company.js';
import { renderFleetView } from './views/fleet.js';
import { renderClientsView } from './views/clients.js';
import { renderWizardView } from './views/wizard.js';
import { renderHistoryView } from './views/history.js';
import { renderDevolucaoView } from './views/devolucao.js';
import { renderPrintPreviewView } from './views/print-preview.js';

const mainEl = document.getElementById('app-main');
let currentRoute = 'history';

function applyThemeUI(theme) {
  store.setTheme(theme);
  document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
    const active = btn.dataset.themeBtn === theme;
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

function setActiveNav(route) {
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === route);
  });
}

function navigate(route, params = {}) {
  currentRoute = route;
  setActiveNav(route);
  updateHeaderCompany();

  if (route === 'company') {
    renderCompanyView(mainEl, {
      onSaved: () => {
        updateHeaderCompany();
      }
    });
  } else if (route === 'fleet') {
    renderFleetView(mainEl);
  } else if (route === 'clients') {
    renderClientsView(mainEl, {
      onUseClient: (cli) => {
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
      onBack: () => navigate('history')
    });
  } else {
    renderHistoryView(mainEl, {
      onNew: () => navigate('wizard'),
      onEditDraft: () => navigate('wizard'),
      onPrint: (contractId) => navigate('print', { contractId, scope: 'completo' }),
      onReturn: (contractId) => navigate('devolucao', { contractId })
    });
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Bind Theme Switcher
document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
  btn.addEventListener('click', () => applyThemeUI(btn.dataset.themeBtn));
});

// Bind Navigation
document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.nav));
});

// Register Service Worker for 100% Offline Support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service Worker não registrado:', err);
    });
  });
}

// Initial Boot
applyThemeUI(store.getState().theme || 'dark');
refreshIcons();

if (!store.isCompanyConfigured()) {
  navigate('company');
} else {
  navigate('history');
}
