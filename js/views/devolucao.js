// ============================================================================
// View: Registro de Devolução (Anexo IV) Multi-Veículo (Schema v2)
// ============================================================================
import { store } from '../store.js';
import { escapeHtml, formatCurrencyBRL, parseNumber, refreshIcons, showToast } from '../utils.js';

export function renderDevolucaoView(container, contractId, { onBack, onPrint }) {
  const contract = store.getContract(contractId);
  if (!contract) {
    container.innerHTML = `<div class="card p-6">Contrato não encontrado.</div>`;
    return;
  }

  if (!contract.devolucoes) contract.devolucoes = {};
  const veiculos = contract.veiculos?.length ? contract.veiculos : [{ uid: 'default', marcaModelo: 'Veículo', placa: '' }];
  let activeVehIdx = 0;

  const getContext = () => {
    const veh = veiculos[activeVehIdx] || veiculos[0];
    const key = veh.uid || 'default';
    const vist = contract.vistorias?.[key] || {};
    const cond = contract.condicoes || {};
    const kmInicial = parseNumber(vist.hodometroKm || veh.kmEntrega);
    const combInicial = vist.combustivel || 'cheio';
    const avariasEntrega = (vist.avariasMapa || []).length;

    if (!contract.devolucoes[key]) {
      contract.devolucoes[key] = {
        dataHora: `${new Date().toISOString().slice(0, 10)} ${new Date().toTimeString().slice(0, 5)}`,
        local: vist.localVistoria || '',
        kmFinal: '',
        combustivelFinal: combInicial,
        litrosFaltantes: 0,
        chavesFaltantes: 0,
        limpeza: 'regular',
        avariasConstatadas: '',
        itensFaltantes: '',
        multasPedagios: '',
        observacoesLocataria: ''
      };
    }

    const dev = contract.devolucoes[key];
    return { veh, key, vist, cond, kmInicial, combInicial, avariasEntrega, dev };
  };

  const calcResumo = (ctx) => {
    const { dev, cond, kmInicial } = ctx;
    const kmFinalNum = parseNumber(dev.kmFinal);
    const kmRodados = kmFinalNum > kmInicial ? kmFinalNum - kmInicial : 0;
    const franquia = cond.kmLivre ? Infinity : parseNumber(cond.franquiaKm);
    const kmExcedente = !cond.kmLivre && kmRodados > franquia ? kmRodados - franquia : 0;
    const valKmExc = kmExcedente * parseNumber(cond.kmExcedente);
    const valLimpeza = dev.limpeza === 'especial' ? parseNumber(cond.lavagemEspecial) : 0;
    const valChaves = parseNumber(dev.chavesFaltantes) * parseNumber(cond.copiaChave);
    const valComb = parseNumber(dev.litrosFaltantes) * parseNumber(cond.litroCombustivel);
    const totalEncargos = valKmExc + valLimpeza + valChaves + valComb;
    return { kmRodados, kmExcedente, valKmExc, valLimpeza, valChaves, valComb, totalEncargos };
  };

  const render = () => {
    const ctx = getContext();
    const { veh, cond, kmInicial, combInicial, avariasEntrega, dev } = ctx;
    const r = calcResumo(ctx);

    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold tracking-tight">Devolução e Vistoria Final (Anexo IV)</h2>
            <p class="text-sm" style="color: var(--text-secondary);">
              Contrato <strong class="tabular-nums">${escapeHtml(contract.numero)}</strong> • ${escapeHtml(contract.locataria?.nome || '')} • ${escapeHtml(veh.placa || '')}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button id="btn-dev-back" class="btn btn-secondary btn-sm"><i data-lucide="arrow-left" class="w-4 h-4"></i> Voltar</button>
            <button id="btn-dev-save-print" class="btn btn-primary btn-sm"><i data-lucide="printer" class="w-4 h-4"></i> Salvar e Imprimir Anexo IV</button>
          </div>
        </div>

        ${veiculos.length > 1 ? `
          <div class="card p-2 flex items-center gap-1 overflow-x-auto">
            ${veiculos.map((v, i) => `
              <button type="button" data-dev-veh-idx="${i}" class="nav-tab ${i === activeVehIdx ? 'active' : ''}">
                <i data-lucide="car" class="w-4 h-4"></i>
                <span>Veículo ${i + 1}: ${escapeHtml(v.placa || v.marcaModelo)}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <!-- Comparação Entrega vs Devolução -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="card p-4 space-y-1">
            <span class="text-xs uppercase font-semibold" style="color: var(--text-muted);">Entrega (Vistoria Inicial)</span>
            <p class="text-sm"><strong>Km inicial:</strong> <span class="tabular-nums">${kmInicial.toLocaleString('pt-BR')} km</span></p>
            <p class="text-sm"><strong>Combustível:</strong> ${escapeHtml(combInicial)}</p>
            <p class="text-sm"><strong>Avarias na entrega:</strong> ${avariasEntrega} marcada(s)</p>
          </div>
          <div class="card p-4 space-y-1">
            <span class="text-xs uppercase font-semibold" style="color: var(--text-muted);">Rodagem Apurada</span>
            <p class="text-sm"><strong>Km rodados:</strong> <span class="tabular-nums">${r.kmRodados.toLocaleString('pt-BR')} km</span></p>
            <p class="text-sm"><strong>Km excedente:</strong> <span class="tabular-nums">${r.kmExcedente.toLocaleString('pt-BR')} km</span> (${formatCurrencyBRL(r.valKmExc)})</p>
          </div>
          <div class="card p-4 space-y-1" style="border-color: var(--accent);">
            <span class="text-xs uppercase font-semibold" style="color: var(--accent);">Encargos na Devolução</span>
            <p class="text-2xl font-bold tabular-nums" style="color: var(--accent);">${formatCurrencyBRL(r.totalEncargos)}</p>
            <p class="text-xs" style="color: var(--text-muted);">Km exc. + limpeza + chaves + combustível</p>
          </div>
        </div>

        <form id="devolucao-form" class="card p-5 sm:p-6 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label class="field-label">Data e hora da devolução</label>
              <input name="dataHora" class="input-field tabular-nums" value="${escapeHtml(dev.dataHora)}" />
            </div>
            <div>
              <label class="field-label">Local da devolução</label>
              <input name="local" class="input-field" value="${escapeHtml(dev.local)}" />
            </div>
            <div>
              <label class="field-label">Quilometragem final (km)</label>
              <input name="kmFinal" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(dev.kmFinal)}" />
            </div>
            <div>
              <label class="field-label">Combustível na devolução</label>
              <select name="combustivelFinal" class="select-field">
                ${['reserva', '1/4', '1/2', '3/4', 'cheio'].map((c) =>
                  `<option value="${c}" ${dev.combustivelFinal === c ? 'selected' : ''}>${c}</option>`
                ).join('')}
              </select>
            </div>

            <div>
              <label class="field-label">Litros de combustível faltantes (${formatCurrencyBRL(cond.litroCombustivel)}/L)</label>
              <input name="litrosFaltantes" type="number" step="0.5" min="0" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(dev.litrosFaltantes)}" />
            </div>
            <div>
              <label class="field-label">Chaves não restituídas (${formatCurrencyBRL(cond.copiaChave)}/un)</label>
              <input name="chavesFaltantes" type="number" min="0" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(dev.chavesFaltantes)}" />
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Limpeza (Lavagem especial: ${formatCurrencyBRL(cond.lavagemEspecial)})</label>
              <select name="limpeza" class="select-field">
                <option value="regular" ${dev.limpeza === 'regular' ? 'selected' : ''}>Regular (sem cobrança)</option>
                <option value="especial" ${dev.limpeza === 'especial' ? 'selected' : ''}>Necessita lavagem especial</option>
              </select>
            </div>

            <div class="sm:col-span-2">
              <label class="field-label">Novas avarias constatadas</label>
              <textarea name="avariasConstatadas" rows="2" class="textarea-field">${escapeHtml(dev.avariasConstatadas)}</textarea>
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Itens, chaves e documentos faltantes</label>
              <textarea name="itensFaltantes" rows="2" class="textarea-field">${escapeHtml(dev.itensFaltantes)}</textarea>
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Multas e pedágios conhecidos</label>
              <textarea name="multasPedagios" rows="2" class="textarea-field">${escapeHtml(dev.multasPedagios)}</textarea>
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Observações da Locatária</label>
              <textarea name="observacoesLocataria" rows="2" class="textarea-field">${escapeHtml(dev.observacoesLocataria)}</textarea>
            </div>
          </div>
        </form>
      </div>
    `;

    refreshIcons();

    const syncFromForm = () => {
      const form = container.querySelector('#devolucao-form');
      if (!form) return;
      const fd = new FormData(form);
      for (const [k, v] of fd.entries()) {
        dev[k] = String(v);
      }
    };

    container.querySelectorAll('[data-dev-veh-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncFromForm();
        activeVehIdx = Number(btn.dataset.devVehIdx);
        render();
      });
    });

    container.querySelectorAll('#devolucao-form input, #devolucao-form select').forEach((el) => {
      el.addEventListener('change', () => {
        syncFromForm();
        render();
      });
    });

    container.querySelector('#btn-dev-back')?.addEventListener('click', () => onBack?.());

    container.querySelector('#btn-dev-save-print')?.addEventListener('click', () => {
      syncFromForm();
      dev.resumoCalculado = calcResumo(ctx);
      store.saveContract(contract);
      showToast('Devolução (Anexo IV) salva!', 'success');
      onPrint?.(contract.id, 'anexo4');
    });
  };

  render();
}
