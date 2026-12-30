// ============================================================================
// Utilities: Currency-to-Words (PT-BR), Formatters, Toasts & Custom Modals
// ============================================================================

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function parseNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (!val) return 0;
  const cleaned = String(val).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatCurrency(val) {
  const num = parseNumber(val);
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatCurrencyBRL(val) {
  return `R$ ${formatCurrency(val)}`;
}

export function formatDateBR(iso) {
  if (!iso) return '___/___/_____';
  const parts = String(iso).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const MESES_PT = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
];

export function formatDateExtensoParts(iso) {
  if (!iso) return { dia: '____', mes: '_______________', ano: '______' };
  const parts = String(iso).split('-');
  if (parts.length !== 3) return { dia: '____', mes: '_______________', ano: '______' };
  const mesIdx = parseInt(parts[1], 10) - 1;
  return {
    dia: parts[2],
    mes: MESES_PT[mesIdx] || parts[1],
    ano: parts[0]
  };
}

export function calcDiariaProporcional(aluguel, periodicidade) {
  const val = parseNumber(aluguel);
  if (val <= 0) return 0;
  if (periodicidade === 'dia') return val;
  if (periodicidade === 'semana') return val / 7;
  return val / 30;
}

// ----------------------------------------------------------------------------
// Valor por extenso em Reais (PT-BR)
// ----------------------------------------------------------------------------
const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
const DEZ_A_DEZENOVE = [
  'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze',
  'dezesseis', 'dezessete', 'dezoito', 'dezenove'
];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = [
  '', 'cento', 'duzentos', 'trezentos', 'quatrocentos',
  'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'
];

function centenaPorExtenso(n) {
  if (n === 0) return '';
  if (n === 100) return 'cem';
  const c = Math.floor(n / 100);
  const resto = n % 100;
  const partes = [];
  if (c > 0) partes.push(CENTENAS[c]);
  if (resto >= 10 && resto <= 19) {
    partes.push(DEZ_A_DEZENOVE[resto - 10]);
  } else {
    const d = Math.floor(resto / 10);
    const u = resto % 10;
    if (d > 0) partes.push(DEZENAS[d]);
    if (u > 0) partes.push(UNIDADES[u]);
  }
  return partes.join(' e ');
}

function inteiroPorExtenso(n) {
  if (n === 0) return 'zero';
  const grupos = [
    { singular: '', plural: '' },
    { singular: 'mil', plural: 'mil' },
    { singular: 'milhão', plural: 'milhões' },
    { singular: 'bilhão', plural: 'bilhões' }
  ];

  const partes = [];
  let gIdx = 0;
  let num = Math.floor(n);

  while (num > 0 && gIdx < grupos.length) {
    const bloco = num % 1000;
    if (bloco > 0) {
      let texto = '';
      if (gIdx === 1 && bloco === 1) {
        texto = 'mil';
      } else {
        const ext = centenaPorExtenso(bloco);
        const sufixo = bloco === 1 ? grupos[gIdx].singular : grupos[gIdx].plural;
        texto = sufixo ? `${ext} ${sufixo}` : ext;
      }
      partes.unshift({ bloco, gIdx, texto });
    }
    num = Math.floor(num / 1000);
    gIdx++;
  }

  let resultado = '';
  for (let i = 0; i < partes.length; i++) {
    const atual = partes[i];
    if (i === 0) {
      resultado = atual.texto;
    } else {
      const isUltimo = i === partes.length - 1;
      const usaE = isUltimo && (atual.bloco < 100 || atual.bloco % 100 === 0);
      resultado += (usaE ? ' e ' : ', ') + atual.texto;
    }
  }
  return resultado;
}

export function valorPorExtenso(valor) {
  const num = Math.round(Math.abs(parseNumber(valor)) * 100) / 100;
  const reais = Math.floor(num);
  const centavos = Math.round((num - reais) * 100);

  if (reais === 0 && centavos === 0) return 'zero reais';

  const partes = [];
  if (reais > 0) {
    const extReais = inteiroPorExtenso(reais);
    const precisaDe = reais >= 1000000 && reais % 1000000 === 0;
    const moeda = reais === 1 ? 'real' : (precisaDe ? 'de reais' : 'reais');
    partes.push(`${extReais} ${moeda}`);
  }
  if (centavos > 0) {
    const extCentavos = inteiroPorExtenso(centavos);
    const moedaC = centavos === 1 ? 'centavo' : 'centavos';
    partes.push(`${extCentavos} ${moedaC}`);
  }
  return partes.join(' e ');
}

// ----------------------------------------------------------------------------
// Icons, Toasts & Custom Modal
// ----------------------------------------------------------------------------
export function refreshIcons() {
  if (typeof window !== 'undefined' && window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

let toastTimer = null;

export function showToast(message, type = 'info', options = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  const icons = {
    success: { name: 'check-circle-2', color: 'var(--success)' },
    warning: { name: 'alert-triangle', color: 'var(--warning)' },
    danger: { name: 'alert-octagon', color: 'var(--danger)' },
    info: { name: 'info', color: 'var(--accent)' }
  };
  const cfg = icons[type] || icons.info;
  const { actionLabel, onAction, duration = 3400 } = options;

  root.innerHTML = `
    <div class="toast-item" role="status">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="${cfg.name}" class="w-5 h-5 shrink-0" style="color: ${cfg.color};"></i>
        <span>${escapeHtml(message)}</span>
      </div>
      ${actionLabel ? `<button id="toast-action-btn" class="btn btn-primary btn-sm shrink-0">${escapeHtml(actionLabel)}</button>` : ''}
    </div>
  `;
  refreshIcons();

  if (actionLabel && typeof onAction === 'function') {
    root.querySelector('#toast-action-btn')?.addEventListener('click', () => {
      root.innerHTML = '';
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      onAction();
    });
  }

  if (duration > 0) {
    toastTimer = setTimeout(() => {
      root.innerHTML = '';
      toastTimer = null;
    }, duration);
  }
}

export function showModal({ title, body, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false, onConfirm }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div class="modal-backdrop" id="custom-modal-backdrop">
      <div class="card w-full max-w-md p-6 space-y-4">
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-base font-bold">${escapeHtml(title)}</h3>
          <button id="modal-close-x" class="btn btn-ghost btn-sm p-1"><i data-lucide="x" class="w-4 h-4"></i></button>
        </div>
        <div class="text-sm leading-relaxed" style="color: var(--text-secondary);">${body}</div>
        <div class="flex items-center justify-end gap-2 pt-2">
          ${cancelText ? `<button id="modal-cancel-btn" class="btn btn-secondary">${escapeHtml(cancelText)}</button>` : ''}
          <button id="modal-confirm-btn" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    </div>
  `;
  refreshIcons();

  const close = () => { root.innerHTML = ''; };
  root.querySelector('#modal-close-x')?.addEventListener('click', close);
  root.querySelector('#modal-cancel-btn')?.addEventListener('click', close);
  root.querySelector('#custom-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'custom-modal-backdrop') close();
  });
  root.querySelector('#modal-confirm-btn')?.addEventListener('click', () => {
    close();
    if (typeof onConfirm === 'function') onConfirm();
  });
}
