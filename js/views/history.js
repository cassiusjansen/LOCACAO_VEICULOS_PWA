// ============================================================================
// View: Histórico de Contratos (Busca, Visualizar/PDF, Duplicar, Devolução, Excluir)
// ============================================================================
import { store, createEmptyDraft } from '../store.js';
import { escapeHtml, formatCurrencyBRL, formatDateBR, parseNumber, refreshIcons, showModal, showToast } from '../utils.js';

export function renderHistoryView(container, { onNew, onPrint, onReturn, onEditDraft }) {
  let query = '';

  const render = () => {
    const { contracts } = store.getState();
    const q = query.trim().toLowerCase();
    const filtered = contracts.filter((c) => {
      if (!q) return true;
      const placas = (c.veiculos || []).map((v) => v.placa || '').join(' ').toLowerCase();
      return (
        String(c.numero || '').toLowerCase().includes(q) ||
        String(c.locataria?.nome || '').toLowerCase().includes(q) ||
        placas.includes(q)
      );
    });

    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold tracking-tight">Contratos &amp; Vistorias</h2>
            <p class="text-sm" style="color: var(--text-secondary);">
              Gerencie contratos emitidos, imprima em A4/PDF ou registre devoluções (Anexo IV).
            </p>
          </div>
          <button id="btn-hist-new" class="btn btn-primary">
            <i data-lucide="file-plus-2" class="w-4 h-4"></i> Novo Contrato
          </button>
        </div>

        <div class="card p-3 flex items-center gap-2">
          <i data-lucide="search" class="w-4 h-4 ml-2" style="color: var(--text-muted);"></i>
          <input id="input-search-contracts" class="bg-transparent border-0 outline-none w-full text-sm"
            value="${escapeHtml(query)}" placeholder="Buscar por cliente, placa ou nº do contrato..." />
        </div>

        <div class="space-y-3">
          ${filtered.length === 0 ? `
            <div class="card p-10 text-center space-y-2">
              <i data-lucide="file-text" class="w-10 h-10 mx-auto opacity-40"></i>
              <p class="font-semibold">${contracts.length === 0 ? 'Nenhum contrato emitido ainda' : 'Nenhum resultado para a busca'}</p>
              <p class="text-sm" style="color: var(--text-muted);">Clique em "Novo Contrato" para iniciar o assistente.</p>
            </div>
          ` : filtered.map((c) => {
            const total = (c.veiculos || []).reduce((a, v) => a + parseNumber(v.aluguel), 0);
            const placas = (c.veiculos || []).map((v) => v.placa || v.marcaModelo).filter(Boolean).join(', ');
            const isDevolvido = Object.keys(c.devolucoes || {}).length > 0;
            return `
              <div class="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div class="space-y-1.5 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="badge badge-accent tabular-nums">Contrato ${escapeHtml(c.numero)}</span>
                    <span class="badge ${isDevolvido ? 'badge-success' : 'badge-warning'}">${isDevolvido ? 'Devolvido (Anexo IV)' : 'Ativo'}</span>
                    <span class="text-xs tabular-nums" style="color: var(--text-muted);">Início: ${formatDateBR(c.condicoes?.dataInicio)}</span>
                  </div>
                  <h3 class="font-bold text-base truncate">${escapeHtml(c.locataria?.nome || 'Sem locatária')}</h3>
                  <p class="text-xs" style="color: var(--text-secondary);">
                    <strong>Veículo(s):</strong> ${escapeHtml(placas || 'Não informado')} •
                    <strong>Aluguel:</strong> <span class="tabular-nums">${formatCurrencyBRL(total)} / ${escapeHtml(c.condicoes?.periodicidade || 'mês')}</span>
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button data-act-print="${c.id}" class="btn btn-primary btn-sm">
                    <i data-lucide="printer" class="w-3.5 h-3.5"></i> Visualizar / PDF
                  </button>
                  <button data-act-return="${c.id}" class="btn btn-secondary btn-sm">
                    <i data-lucide="undo-2" class="w-3.5 h-3.5"></i> Devolução (Anexo IV)
                  </button>
                  <button data-act-dup="${c.id}" class="btn btn-secondary btn-sm" title="Duplicar como novo">
                    <i data-lucide="copy" class="w-3.5 h-3.5"></i> Duplicar
                  </button>
                  <button data-act-del="${c.id}" class="btn btn-danger btn-sm" title="Excluir">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    refreshIcons();

    container.querySelector('#btn-hist-new')?.addEventListener('click', () => {
      if (typeof onNew === 'function') onNew();
    });

    container.querySelector('#input-search-contracts')?.addEventListener('input', (e) => {
      query = e.target.value;
      render();
      const inp = container.querySelector('#input-search-contracts');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    container.querySelectorAll('[data-act-print]').forEach((btn) => {
      btn.addEventListener('click', () => onPrint?.(btn.dataset.actPrint));
    });

    container.querySelectorAll('[data-act-return]').forEach((btn) => {
      btn.addEventListener('click', () => onReturn?.(btn.dataset.actReturn));
    });

    container.querySelectorAll('[data-act-dup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orig = store.getContract(btn.dataset.actDup);
        if (!orig) return;
        const fresh = createEmptyDraft(store.getState().defaults);
        const clone = JSON.parse(JSON.stringify(orig));
        clone.id = fresh.id;
        clone.numero = fresh.numero;
        clone.devolucoes = {};
        clone.status = 'rascunho';
        store.saveDraft(clone);
        showToast(`Contrato duplicado como ${clone.numero}!`, 'success');
        onEditDraft?.();
      });
    });

    container.querySelectorAll('[data-act-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.actDel;
        showModal({
          title: 'Excluir contrato',
          body: 'Deseja excluir permanentemente este contrato do histórico local?',
          confirmText: 'Excluir',
          danger: true,
          onConfirm: () => {
            store.deleteContract(id);
            showToast('Contrato excluído.', 'info');
            render();
          }
        });
      });
    });
  };

  render();
}
