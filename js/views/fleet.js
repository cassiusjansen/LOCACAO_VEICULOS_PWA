// ============================================================================
// View: Frota de Veículos (CRUD Reaproveitável)
// ============================================================================
import { store } from '../store.js';
import { escapeHtml, formatCurrencyBRL, refreshIcons, showModal, showToast } from '../utils.js';

export function renderFleetView(container) {
  let editingId = null;

  const render = () => {
    const { fleet } = store.getState();
    const editing = editingId ? fleet.find((v) => v.id === editingId) : null;

    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold tracking-tight">Frota de Veículos</h2>
            <p class="text-sm" style="color: var(--text-secondary);">
              Cadastre seus veículos uma única vez para reutilizá-los em novos contratos e vistorias.
            </p>
          </div>
          ${editingId !== 'NEW' ? `
            <button id="btn-new-vehicle" class="btn btn-primary">
              <i data-lucide="plus" class="w-4 h-4"></i> Cadastrar Veículo
            </button>
          ` : ''}
        </div>

        ${editingId ? renderVehicleForm(editing || {}) : ''}

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${fleet.length === 0 ? `
            <div class="card p-8 md:col-span-2 lg:col-span-3 text-center space-y-2">
              <i data-lucide="car" class="w-10 h-10 mx-auto opacity-40"></i>
              <p class="font-semibold">Nenhum veículo cadastrado ainda</p>
              <p class="text-sm" style="color: var(--text-muted);">Clique em "Cadastrar Veículo" para adicionar sua frota.</p>
            </div>
          ` : fleet.map((v) => `
            <div class="card p-5 flex flex-col justify-between gap-4">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h3 class="font-bold text-base">${escapeHtml(v.marcaModelo || 'Sem modelo')}</h3>
                    <p class="text-xs" style="color: var(--text-muted);">${escapeHtml(v.anoFabMod || '')} • ${escapeHtml(v.cor || '')} • ${escapeHtml(v.combustivel || '')}</p>
                  </div>
                  <span class="badge badge-accent tabular-nums">${escapeHtml(v.placa || 'SEM PLACA')}</span>
                </div>
                <div class="text-xs space-y-1 pt-1" style="color: var(--text-secondary);">
                  <p><strong>Aluguel padrão:</strong> <span class="tabular-nums">${formatCurrencyBRL(v.aluguelPadrao)}</span></p>
                  <p><strong>FIPE:</strong> ${escapeHtml(v.fipeValor ? formatCurrencyBRL(v.fipeValor) : '—')} ${escapeHtml(v.fipeCodigoMes ? `(${v.fipeCodigoMes})` : '')}</p>
                  <p><strong>Cobertura:</strong> ${escapeHtml(v.naturezaCobertura || 'Seguro')} — ${escapeHtml(v.seguradora || 'Não informada')}</p>
                  <div class="flex flex-wrap gap-1 pt-1">
                    ${v.rastreador ? '<span class="badge badge-success">Rastreador</span>' : ''}
                    ${v.bloqueador ? '<span class="badge badge-success">Bloqueador</span>' : ''}
                    ${v.cameraVeicular ? '<span class="badge badge-accent">Câmera</span>' : ''}
                    ${v.kitGnv ? '<span class="badge badge-warning">Kit GNV</span>' : ''}
                  </div>
                </div>
              </div>
              <div class="flex items-center justify-end gap-2 pt-2 border-t" style="border-color: var(--border-hairline);">
                <button data-edit-veh="${v.id}" class="btn btn-secondary btn-sm"><i data-lucide="pencil" class="w-3.5 h-3.5"></i> Editar</button>
                <button data-del-veh="${v.id}" class="btn btn-danger btn-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Excluir</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    refreshIcons();

    container.querySelector('#btn-new-vehicle')?.addEventListener('click', () => {
      editingId = 'NEW';
      render();
    });

    container.querySelector('#btn-cancel-veh')?.addEventListener('click', () => {
      editingId = null;
      render();
    });

    container.querySelector('#veh-kit-gnv')?.addEventListener('change', (e) => {
      const gnvFields = container.querySelector('#gnv-extra-fields');
      if (gnvFields) gnvFields.classList.toggle('hidden', !e.target.checked);
    });

    container.querySelector('#btn-use-company-owner')?.addEventListener('click', () => {
      const { company } = store.getState();
      const nomeInp = container.querySelector('input[name="proprietarioNome"]');
      const docInp = container.querySelector('input[name="proprietarioDoc"]');
      if (nomeInp) nomeInp.value = company.nomeEmpresarial || '';
      if (docInp) docInp.value = company.cnpj || '';
      showToast('Dados da Locadora preenchidos como proprietário.', 'info');
    });

    container.querySelector('#vehicle-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const get = (k) => String(fd.get(k) || '').trim();
      const has = (k) => fd.get(k) === 'on';

      store.upsertVehicle({
        id: editing?.id || null,
        marcaModelo: get('marcaModelo'),
        anoFabMod: get('anoFabMod'),
        cor: get('cor'),
        combustivel: get('combustivel'),
        placa: get('placa').toUpperCase(),
        renavam: get('renavam'),
        chassi: get('chassi').toUpperCase(),
        proprietarioNome: get('proprietarioNome'),
        proprietarioDoc: get('proprietarioDoc'),
        fipeValor: get('fipeValor'),
        fipeCodigoMes: get('fipeCodigoMes'),
        aluguelPadrao: get('aluguelPadrao'),
        franquiaKm: get('franquiaKm'),
        kmExcedente: get('kmExcedente'),
        naturezaCobertura: get('naturezaCobertura'),
        seguradora: get('seguradora'),
        apolice: get('apolice'),
        coberturasTerceiros: get('coberturasTerceiros'),
        appInfo: get('appInfo'),
        participacaoObrigatoria: get('participacaoObrigatoria'),
        veiculoSubstituto: get('veiculoSubstituto'),
        rastreador: has('rastreador'),
        bloqueador: has('bloqueador'),
        cameraVeicular: has('cameraVeicular'),
        kitGnv: has('kitGnv'),
        gnvCsvValidade: get('gnvCsvValidade'),
        gnvRetesteCilindro: get('gnvRetesteCilindro'),
        ultimaRevisao: get('ultimaRevisao'),
        proximaRevisao: get('proximaRevisao')
      });

      editingId = null;
      showToast('Veículo salvo na frota!', 'success');
      render();
    });

    container.querySelectorAll('[data-edit-veh]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingId = btn.dataset.editVeh;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    container.querySelectorAll('[data-del-veh]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delVeh;
        showModal({
          title: 'Excluir veículo',
          body: 'Deseja remover este veículo do cadastro da frota? Contratos já salvos não serão afetados.',
          confirmText: 'Excluir',
          danger: true,
          onConfirm: () => {
            store.deleteVehicle(id);
            showToast('Veículo removido.', 'info');
            render();
          }
        });
      });
    });
  };

  render();
}

function renderVehicleForm(v) {
  const combustiveis = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'Híbrido', 'Elétrico'];
  return `
    <form id="vehicle-form" class="card p-5 sm:p-6 space-y-5">
      <div class="flex items-center justify-between border-b pb-3" style="border-color: var(--border-hairline);">
        <h3 class="font-bold text-base">${v.id ? 'Editar Veículo' : 'Novo Veículo'}</h3>
        <button type="button" id="btn-cancel-veh" class="btn btn-ghost btn-sm"><i data-lucide="x" class="w-4 h-4"></i> Fechar</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="sm:col-span-2">
          <label class="field-label">Marca, modelo e versão *</label>
          <input name="marcaModelo" class="input-field" value="${escapeHtml(v.marcaModelo)}" placeholder="Ex.: Chevrolet Onix Plus LT 1.0" required />
        </div>
        <div>
          <label class="field-label">Ano fab./modelo</label>
          <input name="anoFabMod" class="input-field tabular-nums" value="${escapeHtml(v.anoFabMod)}" placeholder="2024/2025" />
        </div>
        <div>
          <label class="field-label">Cor</label>
          <input name="cor" class="input-field" value="${escapeHtml(v.cor)}" placeholder="Prata" />
        </div>
        <div>
          <label class="field-label">Combustível</label>
          <select name="combustivel" class="select-field">
            ${combustiveis.map((c) => `<option value="${c}" ${(v.combustivel || 'Flex') === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="field-label">Placa *</label>
          <input name="placa" class="input-field tabular-nums uppercase" value="${escapeHtml(v.placa)}" placeholder="ABC1D23" required />
        </div>
        <div>
          <label class="field-label">Renavam</label>
          <input name="renavam" class="input-field tabular-nums" value="${escapeHtml(v.renavam)}" />
        </div>
        <div>
          <label class="field-label">Chassi</label>
          <input name="chassi" class="input-field tabular-nums uppercase" value="${escapeHtml(v.chassi)}" />
        </div>
        <div class="sm:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <label class="field-label m-0">Proprietário registral</label>
            <button type="button" id="btn-use-company-owner" class="text-xs font-semibold" style="color: var(--accent);">Usar dados da Locadora</button>
          </div>
          <input name="proprietarioNome" class="input-field" value="${escapeHtml(v.proprietarioNome)}" />
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">CPF/CNPJ do proprietário registral</label>
          <input name="proprietarioDoc" class="input-field tabular-nums" value="${escapeHtml(v.proprietarioDoc)}" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t" style="border-color: var(--border-hairline);">
        <div>
          <label class="field-label">Valor FIPE (R$)</label>
          <input name="fipeValor" class="input-field tabular-nums" value="${escapeHtml(v.fipeValor)}" placeholder="75000,00" />
        </div>
        <div>
          <label class="field-label">Código e mês FIPE</label>
          <input name="fipeCodigoMes" class="input-field" value="${escapeHtml(v.fipeCodigoMes)}" placeholder="004501-2 / mar/2026" />
        </div>
        <div>
          <label class="field-label">Aluguel padrão (R$)</label>
          <input name="aluguelPadrao" class="input-field tabular-nums" value="${escapeHtml(v.aluguelPadrao)}" placeholder="700,00" />
        </div>
        <div>
          <label class="field-label">Franquia km padrão</label>
          <input name="franquiaKm" class="input-field tabular-nums" value="${escapeHtml(v.franquiaKm)}" placeholder="5000" />
        </div>
        <div>
          <label class="field-label">Km excedente (R$)</label>
          <input name="kmExcedente" class="input-field tabular-nums" value="${escapeHtml(v.kmExcedente)}" placeholder="0,60" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t" style="border-color: var(--border-hairline);">
        <div>
          <label class="field-label">Natureza da cobertura</label>
          <select name="naturezaCobertura" class="select-field">
            <option value="Seguro" ${(v.naturezaCobertura || 'Seguro') === 'Seguro' ? 'selected' : ''}>Seguro</option>
            <option value="Proteção associativa" ${v.naturezaCobertura === 'Proteção associativa' ? 'selected' : ''}>Proteção associativa</option>
          </select>
        </div>
        <div>
          <label class="field-label">Seguradora ou associação</label>
          <input name="seguradora" class="input-field" value="${escapeHtml(v.seguradora)}" />
        </div>
        <div>
          <label class="field-label">Nº da apólice / contrato</label>
          <input name="apolice" class="input-field tabular-nums" value="${escapeHtml(v.apolice)}" />
        </div>
        <div>
          <label class="field-label">Coberturas e limites terceiros</label>
          <input name="coberturasTerceiros" class="input-field" value="${escapeHtml(v.coberturasTerceiros)}" placeholder="DM R$ 100 mil / DC R$ 100 mil" />
        </div>
        <div>
          <label class="field-label">APP (seguradora, limite, quem custeia)</label>
          <input name="appInfo" class="input-field" value="${escapeHtml(v.appInfo)}" placeholder="Ex.: R$ 50 mil por passageiro (Locatária)" />
        </div>
        <div>
          <label class="field-label">Participação obrigatória / Franquia (R$)</label>
          <input name="participacaoObrigatoria" class="input-field tabular-nums" value="${escapeHtml(v.participacaoObrigatoria)}" placeholder="3500,00" />
        </div>
        <div class="sm:col-span-2 lg:col-span-3">
          <label class="field-label">Cláusula de veículo substituto</label>
          <input name="veiculoSubstituto" class="input-field" value="${escapeHtml(v.veiculoSubstituto)}" placeholder="Ex.: Não incluso / Conforme cláusula 7.7" />
        </div>
      </div>

      <div class="pt-2 border-t space-y-4" style="border-color: var(--border-hairline);">
        <div class="flex flex-wrap gap-5">
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" name="rastreador" ${v.rastreador ? 'checked' : ''} /> Rastreador</label>
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" name="bloqueador" ${v.bloqueador ? 'checked' : ''} /> Bloqueador</label>
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" name="cameraVeicular" ${v.cameraVeicular ? 'checked' : ''} /> Câmera veicular</label>
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer"><input id="veh-kit-gnv" type="checkbox" name="kitGnv" ${v.kitGnv ? 'checked' : ''} /> Kit GNV</label>
        </div>

        <div id="gnv-extra-fields" class="grid grid-cols-1 sm:grid-cols-2 gap-4 ${v.kitGnv ? '' : 'hidden'}">
          <div>
            <label class="field-label">Validade inspeção CSV (GNV)</label>
            <input name="gnvCsvValidade" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvCsvValidade)}" />
          </div>
          <div>
            <label class="field-label">Reteste do cilindro até</label>
            <input name="gnvRetesteCilindro" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvRetesteCilindro)}" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="field-label">Última revisão (data e km)</label>
            <input name="ultimaRevisao" class="input-field" value="${escapeHtml(v.ultimaRevisao)}" placeholder="Ex.: 10/02/2026 - 40.000 km" />
          </div>
          <div>
            <label class="field-label">Próxima revisão (data ou km)</label>
            <input name="proximaRevisao" class="input-field" value="${escapeHtml(v.proximaRevisao)}" placeholder="Ex.: 50.000 km" />
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-2">
        <button type="submit" class="btn btn-primary"><i data-lucide="save" class="w-4 h-4"></i> Salvar Veículo</button>
      </div>
    </form>
  `;
}
