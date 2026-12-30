// ============================================================================
// View: Clientes Salvos (Atalho para renovação / novo contrato)
// ============================================================================
import { store } from '../store.js';
import { escapeHtml, refreshIcons, showModal, showToast } from '../utils.js';

export function renderClientsView(container, { onUseClient }) {
  const render = () => {
    const { clients } = store.getState();

    container.innerHTML = `
      <div class="space-y-6">
        <div>
          <h2 class="text-xl font-bold tracking-tight">Clientes Salvos</h2>
          <p class="text-sm" style="color: var(--text-secondary);">
            Os dados de cada Locatária(o) são salvos automaticamente ao gerar um contrato para facilitar renovações e novos contratos.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${clients.length === 0 ? `
            <div class="card p-8 md:col-span-2 lg:col-span-3 text-center space-y-2">
              <i data-lucide="users" class="w-10 h-10 mx-auto opacity-40"></i>
              <p class="font-semibold">Nenhum cliente salvo ainda</p>
              <p class="text-sm" style="color: var(--text-muted);">Ao salvar seu primeiro contrato, o cliente aparecerá aqui.</p>
            </div>
          ` : clients.map((c) => `
            <div class="card p-5 flex flex-col justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="font-bold text-base">${escapeHtml(c.nome)}</h3>
                  <span class="badge badge-accent">${escapeHtml(c.tipo || 'PF')}</span>
                </div>
                <p class="text-xs tabular-nums" style="color: var(--text-secondary);">CPF/CNPJ: ${escapeHtml(c.cpfCnpj || '—')}</p>
                <p class="text-xs" style="color: var(--text-secondary);">Tel/WhatsApp: ${escapeHtml(c.telefoneWhatsapp || '—')}</p>
                <p class="text-xs truncate" style="color: var(--text-muted);">${escapeHtml(c.email || '')}</p>
              </div>
              <div class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--border-hairline);">
                <button data-use-cli="${c.id}" class="btn btn-primary btn-sm">
                  <i data-lucide="file-plus-2" class="w-3.5 h-3.5"></i> Novo Contrato
                </button>
                <button data-del-cli="${c.id}" class="btn btn-danger btn-sm">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    refreshIcons();

    container.querySelectorAll('[data-use-cli]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cli = clients.find((x) => x.id === btn.dataset.useCli);
        if (cli && typeof onUseClient === 'function') onUseClient(cli);
      });
    });

    container.querySelectorAll('[data-del-cli]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delCli;
        showModal({
          title: 'Excluir cliente',
          body: 'Deseja remover este cliente da lista de atalhos?',
          confirmText: 'Excluir',
          danger: true,
          onConfirm: () => {
            store.deleteClient(id);
            showToast('Cliente removido.', 'info');
            render();
          }
        });
      });
    });
  };

  render();
}
