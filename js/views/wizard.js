// ============================================================================
// View: 5-Step Contract & Delivery Inspection Wizard (Auto-saved Draft)
// ============================================================================
import { store, createDefaultInspection } from '../store.js';
import {
  escapeHtml,
  parseNumber,
  formatCurrencyBRL,
  valorPorExtenso,
  calcDiariaProporcional,
  refreshIcons,
  showToast,
  showModal,
  uid
} from '../utils.js';
import {
  VISTORIA_DOCS_ITEMS,
  VISTORIA_EXTERNA_ITEMS,
  VISTORIA_INTERIOR_ITEMS,
  VISTORIA_MECANICA_ITEMS,
  VISTORIA_MIDIA_ITEMS,
  CODIGOS_AVARIA
} from '../templates/contrato-texto.js';
import { renderDamageMapSVG, bindDamageMapEvents } from '../components/damage-map.js';

const STEPS = [
  { id: 1, label: '1. Partes', icon: 'users' },
  { id: 2, label: '2. Condições', icon: 'banknote' },
  { id: 3, label: '3. Veículo(s)', icon: 'car' },
  { id: 4, label: '4. Condutores', icon: 'id-card' },
  { id: 5, label: '5. Vistoria', icon: 'clipboard-check' }
];

export function renderWizardView(container, { onFinishAndPrint }) {
  let currentStep = 1;
  let draft = store.getDraft();
  if (!draft.vistoria) draft.vistoria = createDefaultInspection();

  const saveDraft = () => store.saveDraft(draft);

  const totalAluguel = () =>
    (draft.veiculos || []).reduce((acc, v) => acc + parseNumber(v.aluguel), 0);

  const needsConjuge = () => {
    if (!draft.temFiador) return false;
    const f = draft.fiador || {};
    return (f.estadoCivil === 'Casado(a)' && f.regimeBens !== 'Separação absoluta') || Boolean(f.uniaoEstavel);
  };

  const render = () => {
    const { fleet, clients } = store.getState();

    container.innerHTML = `
      <div class="space-y-5">
        <!-- Top Bar -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold tracking-tight">Assistente de Contrato &amp; Vistoria</h2>
            <p class="text-xs" style="color: var(--text-muted);">
              Rascunho salvo automaticamente • Contrato nº <strong class="tabular-nums">${escapeHtml(draft.numero)}</strong>
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button id="btn-reset-draft" class="btn btn-secondary btn-sm">
              <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Limpar Rascunho
            </button>
            <button id="btn-save-print-top" class="btn btn-primary btn-sm">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Salvar &amp; PDF
            </button>
          </div>
        </div>

        <!-- Stepper -->
        <div class="card p-2 flex items-center gap-1 overflow-x-auto">
          ${STEPS.map((s) => `
            <button data-step-btn="${s.id}" class="nav-tab flex-1 justify-center ${currentStep === s.id ? 'active' : ''}">
              <i data-lucide="${s.icon}" class="w-4 h-4"></i>
              <span>${s.label}</span>
            </button>
          `).join('')}
        </div>

        <!-- Step Body -->
        <div id="wizard-step-body">
          ${currentStep === 1 ? renderStep1(draft, clients, needsConjuge()) : ''}
          ${currentStep === 2 ? renderStep2(draft, totalAluguel()) : ''}
          ${currentStep === 3 ? renderStep3(draft, fleet, totalAluguel()) : ''}
          ${currentStep === 4 ? renderStep4(draft) : ''}
          ${currentStep === 5 ? renderStep5(draft) : ''}
        </div>

        <!-- Step Footer Navigation -->
        <div class="flex items-center justify-between pt-2">
          <button id="btn-prev-step" class="btn btn-secondary ${currentStep === 1 ? 'invisible' : ''}">
            <i data-lucide="arrow-left" class="w-4 h-4"></i> Anterior
          </button>
          <div class="flex items-center gap-2">
            ${currentStep < 5 ? `
              <button id="btn-next-step" class="btn btn-primary">
                Próximo <i data-lucide="arrow-right" class="w-4 h-4"></i>
              </button>
            ` : `
              <button id="btn-finish-wizard" class="btn btn-primary">
                <i data-lucide="printer" class="w-4 h-4"></i> Salvar Contrato e Gerar PDF
              </button>
            `}
          </div>
        </div>
      </div>
    `;

    refreshIcons();
    bindCommonEvents();
    if (currentStep === 1) bindStep1Events();
    if (currentStep === 2) bindStep2Events();
    if (currentStep === 3) bindStep3Events();
    if (currentStep === 4) bindStep4Events();
    if (currentStep === 5) bindStep5Events();
  };

  const finishAndPrint = () => {
    if (!draft.locataria?.nome) {
      showToast('Informe o nome ou razão social da Locatária(o) na etapa 1.', 'warning');
      currentStep = 1;
      render();
      return;
    }
    const saved = store.saveContract(draft);
    showToast(`Contrato ${saved.numero} salvo no histórico!`, 'success');
    if (typeof onFinishAndPrint === 'function') onFinishAndPrint(saved.id);
  };

  const bindCommonEvents = () => {
    container.querySelectorAll('[data-step-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentStep = Number(btn.dataset.stepBtn);
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    container.querySelector('#btn-prev-step')?.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    container.querySelector('#btn-next-step')?.addEventListener('click', () => {
      if (currentStep < 5) {
        currentStep++;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    container.querySelector('#btn-save-print-top')?.addEventListener('click', finishAndPrint);
    container.querySelector('#btn-finish-wizard')?.addEventListener('click', finishAndPrint);

    container.querySelector('#btn-reset-draft')?.addEventListener('click', () => {
      showModal({
        title: 'Limpar rascunho atual',
        body: 'Deseja descartar o rascunho em andamento e iniciar um novo contrato em branco?',
        confirmText: 'Limpar',
        danger: true,
        onConfirm: () => {
          draft = store.resetDraft();
          currentStep = 1;
          showToast('Novo rascunho iniciado.', 'info');
          render();
        }
      });
    });
  };

  // ---------------- STEP 1 EVENTS ----------------
  const bindStep1Events = () => {
    const bindInput = (sel, setter) => {
      container.querySelector(sel)?.addEventListener('input', (e) => {
        setter(e.target.value);
        saveDraft();
      });
    };

    bindInput('#f-numero', (v) => { draft.numero = v; });
    bindInput('#f-numVias', (v) => { draft.numVias = Number(v) || 2; });
    bindInput('#f-cidadeUf', (v) => { draft.cidadeUf = v; });
    bindInput('#f-foro', (v) => { draft.foro = v; });
    bindInput('#f-dataAssinatura', (v) => { draft.dataAssinatura = v; });

    container.querySelector('#f-tipoAssinatura')?.addEventListener('change', (e) => {
      draft.tipoAssinatura = e.target.value;
      saveDraft();
    });

    container.querySelector('#sel-saved-client')?.addEventListener('change', (e) => {
      const cli = store.getState().clients.find((c) => c.id === e.target.value);
      if (cli) {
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
        saveDraft();
        showToast('Dados do cliente preenchidos!', 'success');
        render();
      }
    });

    container.querySelectorAll('[data-loc-tipo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.locataria.tipo = btn.dataset.locTipo;
        saveDraft();
        render();
      });
    });

    ['nome', 'cpfCnpj', 'rgIe', 'estadoCivilProfissao', 'endereco', 'repNome', 'repCpf', 'repCargo', 'email', 'telefoneWhatsapp']
      .forEach((k) => bindInput(`#loc-${k}`, (v) => { draft.locataria[k] = v; }));

    container.querySelector('#toggle-fiador')?.addEventListener('change', (e) => {
      draft.temFiador = e.target.checked;
      saveDraft();
      render();
    });

    ['nome', 'cpfRg', 'regimeBens', 'enderecoEmailWhatsapp', 'conjugeNome', 'conjugeCpf']
      .forEach((k) => bindInput(`#fia-${k}`, (v) => { draft.fiador[k] = v; }));

    container.querySelector('#fia-estadoCivil')?.addEventListener('change', (e) => {
      draft.fiador.estadoCivil = e.target.value;
      saveDraft();
      render();
    });

    container.querySelector('#fia-regimeBens')?.addEventListener('change', (e) => {
      draft.fiador.regimeBens = e.target.value;
      saveDraft();
      render();
    });

    container.querySelector('#fia-uniaoEstavel')?.addEventListener('change', (e) => {
      draft.fiador.uniaoEstavel = e.target.checked;
      saveDraft();
      render();
    });
  };

  // ---------------- STEP 2 EVENTS ----------------
  const bindStep2Events = () => {
    const c = draft.condicoes;
    const bindC = (id, key, rerender = false) => {
      const el = container.querySelector(`#${id}`);
      if (!el) return;
      const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        c[key] = el.type === 'checkbox' ? e.target.checked : e.target.value;
        saveDraft();
        if (rerender) render();
      });
    };

    bindC('c-prazoMeses', 'prazoMeses');
    bindC('c-dataInicio', 'dataInicio');
    bindC('c-periodicidade', 'periodicidade', true);
    bindC('c-diaVencimento', 'diaVencimento');
    bindC('c-tipoVencimento', 'tipoVencimento');
    bindC('c-formaPagamento', 'formaPagamento');
    bindC('c-caucaoValor', 'caucaoValor');
    bindC('c-caucaoData', 'caucaoData');
    bindC('c-franquiaKm', 'franquiaKm');
    bindC('c-kmLivre', 'kmLivre', true);
    bindC('c-kmExcedente', 'kmExcedente');
    bindC('c-responsavelSeguro', 'responsavelSeguro');
    bindC('c-destinacao', 'destinacao');
    bindC('c-atividadePlataformas', 'atividadePlataformas');
    bindC('c-areaCirculacao', 'areaCirculacao');
    bindC('c-taxaAdm', 'taxaAdm');
    bindC('c-multaAntecipada', 'multaAntecipada');
    bindC('c-lavagemEspecial', 'lavagemEspecial');
    bindC('c-copiaChave', 'copiaChave');
    bindC('c-litroCombustivel', 'litroCombustivel');
    bindC('c-diariaPosNotificacao', 'diariaPosNotificacao', true);
  };

  // ---------------- STEP 3 EVENTS ----------------
  const bindStep3Events = () => {
    container.querySelector('#btn-add-fleet-veh')?.addEventListener('click', () => {
      const sel = container.querySelector('#sel-fleet-veh');
      const v = store.getState().fleet.find((x) => x.id === sel?.value);
      if (!v) {
        showToast('Selecione um veículo da frota.', 'warning');
        return;
      }
      draft.veiculos.push({
        uid: uid('cv'),
        fleetId: v.id,
        marcaModelo: v.marcaModelo,
        anoFabMod: v.anoFabMod,
        cor: v.cor,
        combustivel: v.combustivel,
        placa: v.placa,
        renavam: v.renavam,
        chassi: v.chassi,
        proprietarioNome: v.proprietarioNome,
        proprietarioDoc: v.proprietarioDoc,
        kmEntrega: '',
        fipeValor: v.fipeValor,
        fipeCodigoMes: v.fipeCodigoMes,
        aluguel: v.aluguelPadrao || '',
        franquiaKm: v.franquiaKm || draft.condicoes.franquiaKm,
        kmExcedente: v.kmExcedente || draft.condicoes.kmExcedente,
        naturezaCobertura: v.naturezaCobertura || 'Seguro',
        seguradora: v.seguradora,
        apolice: v.apolice,
        coberturasTerceiros: v.coberturasTerceiros,
        appInfo: v.appInfo,
        participacaoObrigatoria: v.participacaoObrigatoria,
        rastreador: v.rastreador,
        bloqueador: v.bloqueador,
        cameraVeicular: v.cameraVeicular,
        kitGnv: v.kitGnv,
        gnvCsvValidade: v.gnvCsvValidade,
        gnvRetesteCilindro: v.gnvRetesteCilindro,
        ultimaRevisao: v.ultimaRevisao,
        proximaRevisao: v.proximaRevisao,
        veiculoSubstituto: v.veiculoSubstituto,
        observacoes: ''
      });
      saveDraft();
      render();
    });

    container.querySelector('#btn-add-blank-veh')?.addEventListener('click', () => {
      draft.veiculos.push({
        uid: uid('cv'),
        marcaModelo: '',
        anoFabMod: '',
        cor: '',
        combustivel: 'Flex',
        placa: '',
        renavam: '',
        chassi: '',
        proprietarioNome: '',
        proprietarioDoc: '',
        kmEntrega: '',
        fipeValor: '',
        fipeCodigoMes: '',
        aluguel: '',
        franquiaKm: draft.condicoes.franquiaKm,
        kmExcedente: draft.condicoes.kmExcedente,
        naturezaCobertura: 'Seguro',
        seguradora: '',
        apolice: '',
        coberturasTerceiros: '',
        appInfo: '',
        participacaoObrigatoria: '',
        rastreador: false,
        bloqueador: false,
        veiculoSubstituto: '',
        observacoes: ''
      });
      saveDraft();
      render();
    });

    container.querySelectorAll('[data-rem-cv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.remCv);
        draft.veiculos.splice(idx, 1);
        saveDraft();
        render();
      });
    });

    container.querySelectorAll('[data-cv-field]').forEach((el) => {
      el.addEventListener('input', (e) => {
        const idx = Number(el.dataset.cvIdx);
        const field = el.dataset.cvField;
        if (draft.veiculos[idx]) {
          draft.veiculos[idx][field] = e.target.value;
          saveDraft();
          if (field === 'aluguel') {
            const sumEl = container.querySelector('#total-aluguel-display');
            const extEl = container.querySelector('#total-extenso-display');
            const tot = totalAluguel();
            if (sumEl) sumEl.textContent = formatCurrencyBRL(tot);
            if (extEl) extEl.textContent = valorPorExtenso(tot);
          }
        }
      });
    });
  };

  // ---------------- STEP 4 EVENTS ----------------
  const bindStep4Events = () => {
    container.querySelector('#btn-copy-locataria')?.addEventListener('click', () => {
      if (!draft.locataria.nome) {
        showToast('Preencha os dados da Locatária na etapa 1 primeiro.', 'warning');
        return;
      }
      draft.condutores.push({
        uid: uid('drv'),
        nome: draft.locataria.nome,
        cpf: draft.locataria.cpfCnpj,
        cnh: '',
        categoria: 'B',
        validade: '',
        ear: true,
        plataforma: draft.condicoes.atividadePlataformas || '',
        inicioPosseData: draft.condicoes.dataInicio || new Date().toISOString().slice(0, 10),
        inicioPosseHora: new Date().toTimeString().slice(0, 5)
      });
      saveDraft();
      showToast('Locatária copiada como condutor autorizado!', 'success');
      render();
    });

    container.querySelector('#btn-add-driver')?.addEventListener('click', () => {
      draft.condutores.push({
        uid: uid('drv'),
        nome: '',
        cpf: '',
        cnh: '',
        categoria: 'B',
        validade: '',
        ear: true,
        plataforma: draft.condicoes.atividadePlataformas || '',
        inicioPosseData: draft.condicoes.dataInicio || new Date().toISOString().slice(0, 10),
        inicioPosseHora: new Date().toTimeString().slice(0, 5)
      });
      saveDraft();
      render();
    });

    container.querySelectorAll('[data-rem-drv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.condutores.splice(Number(btn.dataset.remDrv), 1);
        saveDraft();
        render();
      });
    });

    container.querySelectorAll('[data-drv-field]').forEach((el) => {
      const evt = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        const idx = Number(el.dataset.drvIdx);
        const field = el.dataset.drvField;
        if (draft.condutores[idx]) {
          draft.condutores[idx][field] = el.type === 'checkbox' ? e.target.checked : e.target.value;
          saveDraft();
        }
      });
    });
  };

  // ---------------- STEP 5 EVENTS (VISTORIA 12 SEÇÕES) ----------------
  const bindStep5Events = () => {
    const v = draft.vistoria;

    // Simple fields
    container.querySelectorAll('[data-v-field]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        v[el.dataset.vField] = e.target.value;
        saveDraft();
        if (el.dataset.vField === 'luzesAlerta' || el.dataset.vField === 'kitGnv') render();
      });
    });

    // Fuel selector
    container.querySelectorAll('[data-fuel-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        v.combustivel = btn.dataset.fuelBtn;
        saveDraft();
        render();
      });
    });

    // Section 3: Docs & Accessories
    container.querySelector('#btn-all-docs-sim')?.addEventListener('click', () => {
      VISTORIA_DOCS_ITEMS.forEach((it) => { v.docsAcessorios[it.key] = 'Sim'; });
      saveDraft();
      render();
    });

    container.querySelectorAll('[data-doc-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        v.docsAcessorios[btn.dataset.docKey] = btn.dataset.docVal;
        saveDraft();
        render();
      });
    });

    container.querySelector('#v-tapetesQtd')?.addEventListener('input', (e) => {
      v.docsAcessorios.tapetesQtd = e.target.value;
      saveDraft();
    });

    // Sections 4, 6, 7: Status checklists (Bom/Regular/Avariado/N/A)
    const bindChecklistGroup = (groupKey, itemsList, allBtnId) => {
      container.querySelector(`#${allBtnId}`)?.addEventListener('click', () => {
        itemsList.forEach((label) => {
          v[groupKey][label] = { ...(v[groupKey][label] || {}), status: 'Bom' };
        });
        saveDraft();
        render();
      });

      container.querySelectorAll(`[data-chk-group="${groupKey}"]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = btn.dataset.chkItem;
          const val = btn.dataset.chkVal;
          v[groupKey][item] = { ...(v[groupKey][item] || {}), status: val };
          saveDraft();
          render();
        });
      });

      container.querySelectorAll(`[data-chk-obs-group="${groupKey}"]`).forEach((inp) => {
        inp.addEventListener('input', (e) => {
          const item = inp.dataset.chkObsItem;
          v[groupKey][item] = { ...(v[groupKey][item] || {}), obs: e.target.value };
          saveDraft();
        });
      });
    };

    bindChecklistGroup('externa', VISTORIA_EXTERNA_ITEMS, 'btn-all-externa-bom');
    bindChecklistGroup('interior', VISTORIA_INTERIOR_ITEMS, 'btn-all-interior-bom');
    bindChecklistGroup('mecanica', VISTORIA_MECANICA_ITEMS, 'btn-all-mecanica-bom');

    // Section 5: Tires (TWI <= 1.6mm alert)
    container.querySelectorAll('[data-tire-field]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = Number(inp.dataset.tireIdx);
        const field = inp.dataset.tireField;
        if (v.pneus[idx]) {
          v.pneus[idx][field] = e.target.value;
          saveDraft();
          if (field === 'sulco') {
            const alertEl = container.querySelector(`#twi-alert-${idx}`);
            const sulcoNum = parseNumber(e.target.value);
            if (alertEl) {
              const isLow = e.target.value !== '' && sulcoNum <= 1.6;
              alertEl.classList.toggle('hidden', !isLow);
            }
          }
        }
      });
    });

    // Section 9: Interactive Damage Map SVG
    const svgEl = container.querySelector('#damage-map-svg');
    bindDamageMapEvents(svgEl, v.avariasMapa, {
      onAdd: (marker) => {
        v.avariasMapa.push(marker);
        saveDraft();
        render();
      },
      onMove: () => {
        saveDraft();
      }
    });

    container.querySelectorAll('[data-avaria-field]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        const idx = Number(el.dataset.avariaIdx);
        const field = el.dataset.avariaField;
        if (v.avariasMapa[idx]) {
          v.avariasMapa[idx][field] = e.target.value;
          saveDraft();
        }
      });
    });

    container.querySelectorAll('[data-del-avaria]').forEach((btn) => {
      btn.addEventListener('click', () => {
        v.avariasMapa.splice(Number(btn.dataset.delAvaria), 1);
        saveDraft();
        render();
      });
    });

    // Section 10: Photo/Video checklist
    container.querySelectorAll('[data-midia-chk]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const label = cb.dataset.midiaChk;
        v.registrosMidia[label] = { ...(v.registrosMidia[label] || {}), feito: e.target.checked };
        saveDraft();
      });
    });

    container.querySelectorAll('[data-midia-arq]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const label = inp.dataset.midiaArq;
        v.registrosMidia[label] = { ...(v.registrosMidia[label] || {}), arquivo: e.target.value };
        saveDraft();
      });
    });
  };

  render();
}

// ============================================================================
// Step Renderers
// ============================================================================

function renderStep1(draft, clients, showConjuge) {
  const l = draft.locataria;
  const f = draft.fiador;
  return `
    <div class="space-y-5">
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">Identificação do Contrato</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label class="field-label">Nº do Contrato</label>
            <input id="f-numero" class="input-field tabular-nums" value="${escapeHtml(draft.numero)}" />
          </div>
          <div>
            <label class="field-label">Tipo de Assinatura (Cl. 22.8)</label>
            <select id="f-tipoAssinatura" class="select-field">
              <option value="Eletrônica" ${draft.tipoAssinatura === 'Eletrônica' ? 'selected' : ''}>Eletrônica (sem testemunhas)</option>
              <option value="Física" ${draft.tipoAssinatura === 'Física' ? 'selected' : ''}>Física (com testemunhas)</option>
            </select>
          </div>
          <div>
            <label class="field-label">Nº de Vias</label>
            <input id="f-numVias" type="number" min="1" class="input-field tabular-nums" value="${escapeHtml(draft.numVias)}" />
          </div>
          <div>
            <label class="field-label">Cidade/UF de Emissão</label>
            <input id="f-cidadeUf" class="input-field" value="${escapeHtml(draft.cidadeUf)}" placeholder="Ex.: São Paulo/SP" />
          </div>
          <div>
            <label class="field-label">Data de Assinatura</label>
            <input id="f-dataAssinatura" type="date" class="input-field tabular-nums" value="${escapeHtml(draft.dataAssinatura)}" />
          </div>
        </div>
      </section>

      <section class="card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 class="font-bold text-base">Locatária(o)</h3>
          <div class="flex flex-wrap items-center gap-2">
            ${clients.length > 0 ? `
              <select id="sel-saved-client" class="select-field text-xs py-1.5 w-auto">
                <option value="">Preencher de cliente salvo...</option>
                ${clients.map((c) => `<option value="${c.id}">${escapeHtml(c.nome)} (${escapeHtml(c.cpfCnpj || '')})</option>`).join('')}
              </select>
            ` : ''}
            <div class="flex gap-1">
              <button type="button" data-loc-tipo="PF" class="seg-btn ${l.tipo === 'PF' ? 'active-neutral' : ''}">Pessoa Física</button>
              <button type="button" data-loc-tipo="PJ" class="seg-btn ${l.tipo === 'PJ' ? 'active-neutral' : ''}">Pessoa Jurídica</button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="sm:col-span-2">
            <label class="field-label">${l.tipo === 'PJ' ? 'Razão social *' : 'Nome completo *'}</label>
            <input id="loc-nome" class="input-field" value="${escapeHtml(l.nome)}" />
          </div>
          <div>
            <label class="field-label">${l.tipo === 'PJ' ? 'CNPJ' : 'CPF'}</label>
            <input id="loc-cpfCnpj" class="input-field tabular-nums" value="${escapeHtml(l.cpfCnpj)}" />
          </div>
          <div>
            <label class="field-label">${l.tipo === 'PJ' ? 'Inscrição estadual' : 'RG'}</label>
            <input id="loc-rgIe" class="input-field tabular-nums" value="${escapeHtml(l.rgIe)}" />
          </div>
          ${l.tipo === 'PF' ? `
            <div class="sm:col-span-2">
              <label class="field-label">Estado civil e profissão</label>
              <input id="loc-estadoCivilProfissao" class="input-field" value="${escapeHtml(l.estadoCivilProfissao)}" placeholder="Ex.: Solteiro, motorista autônomo" />
            </div>
          ` : `
            <div>
              <label class="field-label">Representante legal (nome)</label>
              <input id="loc-repNome" class="input-field" value="${escapeHtml(l.repNome)}" />
            </div>
            <div>
              <label class="field-label">CPF do representante</label>
              <input id="loc-repCpf" class="input-field tabular-nums" value="${escapeHtml(l.repCpf)}" />
            </div>
            <div>
              <label class="field-label">Cargo do representante</label>
              <input id="loc-repCargo" class="input-field" value="${escapeHtml(l.repCargo)}" placeholder="Ex.: Sócio-administrador" />
            </div>
          `}
          <div class="sm:col-span-2 lg:col-span-3">
            <label class="field-label">Endereço completo</label>
            <input id="loc-endereco" class="input-field" value="${escapeHtml(l.endereco)}" />
          </div>
          <div>
            <label class="field-label">E-mail</label>
            <input id="loc-email" type="email" class="input-field" value="${escapeHtml(l.email)}" />
          </div>
          <div class="sm:col-span-2">
            <label class="field-label">Telefone e WhatsApp</label>
            <input id="loc-telefoneWhatsapp" class="input-field tabular-nums" value="${escapeHtml(l.telefoneWhatsapp)}" />
          </div>
        </div>
      </section>

      <section class="card p-5 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base">Fiador(a) e Devedor(a) Solidário(a)</h3>
          <label class="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input id="toggle-fiador" type="checkbox" ${draft.temFiador ? 'checked' : ''} />
            <span>${draft.temFiador ? 'Com fiador' : 'Sem fiador'}</span>
          </label>
        </div>

        ${draft.temFiador ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="sm:col-span-2">
              <label class="field-label">Nome completo do fiador</label>
              <input id="fia-nome" class="input-field" value="${escapeHtml(f.nome)}" />
            </div>
            <div>
              <label class="field-label">CPF e RG</label>
              <input id="fia-cpfRg" class="input-field tabular-nums" value="${escapeHtml(f.cpfRg)}" />
            </div>
            <div>
              <label class="field-label">Estado civil</label>
              <select id="fia-estadoCivil" class="select-field">
                ${['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)'].map((ec) =>
                  `<option value="${ec}" ${f.estadoCivil === ec ? 'selected' : ''}>${ec}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label class="field-label">Regime de bens (se casado)</label>
              <select id="fia-regimeBens" class="select-field">
                <option value="">—</option>
                ${['Comunhão parcial', 'Comunhão universal', 'Separação absoluta', 'Participação final nos aquestos'].map((rb) =>
                  `<option value="${rb}" ${f.regimeBens === rb ? 'selected' : ''}>${rb}</option>`
                ).join('')}
              </select>
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input id="fia-uniaoEstavel" type="checkbox" ${f.uniaoEstavel ? 'checked' : ''} />
                <span>Vive em união estável (Cl. 19.4)</span>
              </label>
            </div>
            <div class="sm:col-span-2 lg:col-span-3">
              <label class="field-label">Endereço, e-mail e WhatsApp do fiador</label>
              <input id="fia-enderecoEmailWhatsapp" class="input-field" value="${escapeHtml(f.enderecoEmailWhatsapp)}" />
            </div>
          </div>

          ${showConjuge ? `
            <div class="card-elevated p-4 space-y-3">
              <p class="text-xs font-semibold" style="color: var(--warning);">
                <i data-lucide="alert-circle" class="w-4 h-4 inline mr-1"></i>
                Cláusula 19.4: Outorga do cônjuge ou anuência do companheiro(a) obrigatória.
              </p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="field-label">Nome do cônjuge ou companheiro(a)</label>
                  <input id="fia-conjugeNome" class="input-field" value="${escapeHtml(f.conjugeNome)}" />
                </div>
                <div>
                  <label class="field-label">CPF do cônjuge ou companheiro(a)</label>
                  <input id="fia-conjugeCpf" class="input-field tabular-nums" value="${escapeHtml(f.conjugeCpf)}" />
                </div>
              </div>
            </div>
          ` : ''}
        ` : `<p class="text-sm" style="color: var(--text-muted);">O bloco de fiador será ocultado no documento impresso.</p>`}
      </section>
    </div>
  `;
}

function renderStep2(draft, totalAluguel) {
  const c = draft.condicoes;
  const diariaProp = calcDiariaProporcional(totalAluguel, c.periodicidade);
  const limite2x = diariaProp * 2;
  const diariaInformada = parseNumber(c.diariaPosNotificacao);
  const excede2x = diariaProp > 0 && diariaInformada > limite2x + 0.001;

  return `
    <div class="card p-5 sm:p-6 space-y-5">
      <h3 class="font-bold text-base">Condições Comerciais</h3>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label class="field-label">Prazo da locação (meses)</label>
          <input id="c-prazoMeses" type="number" min="1" class="input-field tabular-nums" value="${escapeHtml(c.prazoMeses)}" />
        </div>
        <div>
          <label class="field-label">Início previsto</label>
          <input id="c-dataInicio" type="date" class="input-field tabular-nums" value="${escapeHtml(c.dataInicio)}" />
        </div>
        <div>
          <label class="field-label">Periodicidade do aluguel</label>
          <select id="c-periodicidade" class="select-field">
            <option value="dia" ${c.periodicidade === 'dia' ? 'selected' : ''}>Por dia</option>
            <option value="semana" ${c.periodicidade === 'semana' ? 'selected' : ''}>Por semana</option>
            <option value="mês" ${c.periodicidade === 'mês' ? 'selected' : ''}>Por mês</option>
          </select>
        </div>
        <div>
          <label class="field-label">Forma de pagamento</label>
          <select id="c-formaPagamento" class="select-field">
            ${['Pix', 'boleto', 'transferência', 'cartão'].map((fp) =>
              `<option value="${fp}" ${c.formaPagamento === fp ? 'selected' : ''}>${fp}</option>`
            ).join('')}
          </select>
        </div>

        <div>
          <label class="field-label">Dia de vencimento</label>
          <input id="c-diaVencimento" class="input-field tabular-nums" value="${escapeHtml(c.diaVencimento)}" placeholder="Ex.: 5 ou segunda-feira" />
        </div>
        <div>
          <label class="field-label">Modalidade vencimento</label>
          <select id="c-tipoVencimento" class="select-field">
            <option value="antecipado" ${c.tipoVencimento === 'antecipado' ? 'selected' : ''}>Antecipado</option>
            <option value="vencido" ${c.tipoVencimento === 'vencido' ? 'selected' : ''}>Vencido</option>
          </select>
        </div>
        <div>
          <label class="field-label">Caução (R$)</label>
          <input id="c-caucaoValor" class="input-field tabular-nums" value="${escapeHtml(c.caucaoValor)}" placeholder="1500,00" />
        </div>
        <div>
          <label class="field-label">Data pagamento caução</label>
          <input id="c-caucaoData" type="date" class="input-field tabular-nums" value="${escapeHtml(c.caucaoData)}" />
        </div>

        <div>
          <label class="field-label">Franquia de km/mês por veículo</label>
          <input id="c-franquiaKm" class="input-field tabular-nums" value="${escapeHtml(c.franquiaKm)}" ${c.kmLivre ? 'disabled' : ''} />
        </div>
        <div class="flex items-end pb-2">
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input id="c-kmLivre" type="checkbox" ${c.kmLivre ? 'checked' : ''} />
            <span>Quilometragem livre</span>
          </label>
        </div>
        <div>
          <label class="field-label">Km excedente (R$/km)</label>
          <input id="c-kmExcedente" class="input-field tabular-nums" value="${escapeHtml(c.kmExcedente)}" />
        </div>
        <div>
          <label class="field-label">Responsável pelo seguro</label>
          <select id="c-responsavelSeguro" class="select-field">
            <option value="Locadora" ${c.responsavelSeguro === 'Locadora' ? 'selected' : ''}>Contratado pela Locadora</option>
            <option value="Locatária" ${c.responsavelSeguro === 'Locatária' ? 'selected' : ''}>Contratado pela Locatária</option>
          </select>
        </div>

        <div class="sm:col-span-2">
          <label class="field-label">Destinação do veículo</label>
          <input id="c-destinacao" class="input-field" value="${escapeHtml(c.destinacao)}" />
        </div>
        <div>
          <label class="field-label">Atividade e plataformas</label>
          <input id="c-atividadePlataformas" class="input-field" value="${escapeHtml(c.atividadePlataformas)}" placeholder="Uber, 99, entregas..." />
        </div>
        <div>
          <label class="field-label">Área de circulação</label>
          <select id="c-areaCirculacao" class="select-field">
            <option value="Estado de São Paulo" ${c.areaCirculacao === 'Estado de São Paulo' ? 'selected' : ''}>Estado de São Paulo</option>
            <option value="Território Nacional" ${c.areaCirculacao === 'Território Nacional' ? 'selected' : ''}>Território Nacional</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t" style="border-color: var(--border-hairline);">
        <div>
          <label class="field-label">Taxa adm. sobre reembolsos (%)</label>
          <input id="c-taxaAdm" type="number" step="0.5" class="input-field tabular-nums" value="${escapeHtml(c.taxaAdm)}" />
        </div>
        <div>
          <label class="field-label">Multa devolução antecipada (%)</label>
          <input id="c-multaAntecipada" type="number" step="1" class="input-field tabular-nums" value="${escapeHtml(c.multaAntecipada)}" />
        </div>
        <div>
          <label class="field-label">Diária pós-notificação (R$/veículo - Cl. 16.4)</label>
          <input id="c-diariaPosNotificacao" class="input-field tabular-nums" value="${escapeHtml(c.diariaPosNotificacao)}" placeholder="${diariaProp > 0 ? formatCurrencyBRL(limite2x) : '0,00'}" />
          ${diariaProp > 0 ? `
            <p class="text-xs mt-1 tabular-nums" style="color: ${excede2x ? 'var(--danger)' : 'var(--text-muted)'};">
              Diária proporcional: ${formatCurrencyBRL(diariaProp)} • Limite 2×: ${formatCurrencyBRL(limite2x)}
              ${excede2x ? ' <strong>⚠ Excede o dobro da diária proporcional (Cl. 16.4)!</strong>' : ''}
            </p>
          ` : ''}
        </div>
        <div>
          <label class="field-label">Lavagem especial (R$)</label>
          <input id="c-lavagemEspecial" class="input-field tabular-nums" value="${escapeHtml(c.lavagemEspecial)}" />
        </div>
        <div>
          <label class="field-label">Cópia de chave (R$)</label>
          <input id="c-copiaChave" class="input-field tabular-nums" value="${escapeHtml(c.copiaChave)}" />
        </div>
        <div>
          <label class="field-label">Litro combustível faltante (R$)</label>
          <input id="c-litroCombustivel" class="input-field tabular-nums" value="${escapeHtml(c.litroCombustivel)}" />
        </div>
      </div>
    </div>
  `;
}

function renderStep3(draft, fleet, totalAluguel) {
  return `
    <div class="space-y-5">
      <div class="card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-base">Veículo(s) do Contrato (Anexo I)</h3>
            <p class="text-xs" style="color: var(--text-muted);">Selecione 1 ou mais veículos da frota. Uma folha do Anexo I será gerada por veículo.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="sel-fleet-veh" class="select-field w-auto text-sm">
              <option value="">Escolher da frota...</option>
              ${fleet.map((v) => `<option value="${v.id}">${escapeHtml(v.marcaModelo)} — ${escapeHtml(v.placa)}</option>`).join('')}
            </select>
            <button id="btn-add-fleet-veh" type="button" class="btn btn-primary btn-sm"><i data-lucide="plus" class="w-4 h-4"></i> Adicionar</button>
            <button id="btn-add-blank-veh" type="button" class="btn btn-secondary btn-sm">Manual</button>
          </div>
        </div>

        <!-- Auto-sum banner -->
        <div class="card-elevated p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="text-xs uppercase font-semibold" style="color: var(--text-muted);">Aluguel Periódico Total (${draft.veiculos.length} veículo(s))</span>
            <p id="total-aluguel-display" class="text-2xl font-bold tabular-nums" style="color: var(--accent);">${formatCurrencyBRL(totalAluguel)}</p>
          </div>
          <div class="text-sm italic" style="color: var(--text-secondary);">
            (<span id="total-extenso-display">${escapeHtml(valorPorExtenso(totalAluguel))}</span>)
          </div>
        </div>
      </div>

      ${draft.veiculos.length === 0 ? `
        <div class="card p-8 text-center" style="color: var(--text-muted);">
          Nenhum veículo adicionado ainda. Selecione um veículo da frota acima ou clique em "Manual".
        </div>
      ` : draft.veiculos.map((v, idx) => `
        <div class="card p-5 space-y-4">
          <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-hairline);">
            <h4 class="font-bold text-sm">Veículo ${idx + 1} ${v.placa ? `— ${escapeHtml(v.placa)}` : ''}</h4>
            <button type="button" data-rem-cv="${idx}" class="btn btn-danger btn-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remover</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="sm:col-span-2">
              <label class="field-label">Marca, modelo e versão</label>
              <input data-cv-idx="${idx}" data-cv-field="marcaModelo" class="input-field" value="${escapeHtml(v.marcaModelo)}" />
            </div>
            <div>
              <label class="field-label">Placa</label>
              <input data-cv-idx="${idx}" data-cv-field="placa" class="input-field tabular-nums uppercase" value="${escapeHtml(v.placa)}" />
            </div>
            <div>
              <label class="field-label">Km na entrega</label>
              <input data-cv-idx="${idx}" data-cv-field="kmEntrega" class="input-field tabular-nums" value="${escapeHtml(v.kmEntrega)}" placeholder="Ex.: 42500" />
            </div>
            <div>
              <label class="field-label">Aluguel deste veículo (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="aluguel" class="input-field tabular-nums" value="${escapeHtml(v.aluguel)}" />
            </div>
            <div>
              <label class="field-label">Valor FIPE (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="fipeValor" class="input-field tabular-nums" value="${escapeHtml(v.fipeValor)}" />
            </div>
            <div>
              <label class="field-label">Participação obrigatória (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="participacaoObrigatoria" class="input-field tabular-nums" value="${escapeHtml(v.participacaoObrigatoria)}" />
            </div>
            <div>
              <label class="field-label">Seguradora / Associação</label>
              <input data-cv-idx="${idx}" data-cv-field="seguradora" class="input-field" value="${escapeHtml(v.seguradora)}" />
            </div>
            <div class="sm:col-span-2 lg:col-span-4">
              <label class="field-label">Observações específicas (Anexo I)</label>
              <input data-cv-idx="${idx}" data-cv-field="observacoes" class="input-field" value="${escapeHtml(v.observacoes)}" />
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderStep4(draft) {
  const numFolhas = Math.max(0, draft.condutores.length * Math.max(1, draft.veiculos.length));
  return `
    <div class="space-y-5">
      <div class="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="font-bold text-base">Condutores Autorizados (Anexos III e III-A)</h3>
          <p class="text-xs" style="color: var(--text-muted);">
            Serão geradas automaticamente <strong class="tabular-nums">${numFolhas}</strong> folha(s) do Anexo III-A (${draft.condutores.length} condutor(es) × ${draft.veiculos.length} veículo(s)).
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          ${draft.locataria.tipo === 'PF' ? `
            <button id="btn-copy-locataria" type="button" class="btn btn-secondary btn-sm">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copiar Locatária (PF)
            </button>
          ` : ''}
          <button id="btn-add-driver" type="button" class="btn btn-primary btn-sm">
            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Adicionar Condutor
          </button>
        </div>
      </div>

      ${draft.condutores.length === 0 ? `
        <div class="card p-8 text-center" style="color: var(--text-muted);">
          Nenhum condutor adicionado. Clique em "Copiar Locatária (PF)" ou "Adicionar Condutor".
        </div>
      ` : draft.condutores.map((d, idx) => `
        <div class="card p-5 space-y-4">
          <div class="flex items-center justify-between border-b pb-2" style="border-color: var(--border-hairline);">
            <h4 class="font-bold text-sm">Condutor ${idx + 1}</h4>
            <button type="button" data-rem-drv="${idx}" class="btn btn-danger btn-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remover</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="sm:col-span-2">
              <label class="field-label">Nome completo</label>
              <input data-drv-idx="${idx}" data-drv-field="nome" class="input-field" value="${escapeHtml(d.nome)}" />
            </div>
            <div>
              <label class="field-label">CPF</label>
              <input data-drv-idx="${idx}" data-drv-field="cpf" class="input-field tabular-nums" value="${escapeHtml(d.cpf)}" />
            </div>
            <div>
              <label class="field-label">CNH nº</label>
              <input data-drv-idx="${idx}" data-drv-field="cnh" class="input-field tabular-nums" value="${escapeHtml(d.cnh)}" />
            </div>
            <div>
              <label class="field-label">Categoria</label>
              <input data-drv-idx="${idx}" data-drv-field="categoria" class="input-field uppercase" value="${escapeHtml(d.categoria)}" />
            </div>
            <div>
              <label class="field-label">Validade CNH</label>
              <input data-drv-idx="${idx}" data-drv-field="validade" type="date" class="input-field tabular-nums" value="${escapeHtml(d.validade)}" />
            </div>
            <div>
              <label class="field-label">Plataforma de trabalho</label>
              <input data-drv-idx="${idx}" data-drv-field="plataforma" class="input-field" value="${escapeHtml(d.plataforma)}" />
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" data-drv-idx="${idx}" data-drv-field="ear" ${d.ear ? 'checked' : ''} />
                <span>EAR na CNH</span>
              </label>
            </div>
            <div>
              <label class="field-label">Início da posse (data)</label>
              <input data-drv-idx="${idx}" data-drv-field="inicioPosseData" type="date" class="input-field tabular-nums" value="${escapeHtml(d.inicioPosseData)}" />
            </div>
            <div>
              <label class="field-label">Início da posse (hora)</label>
              <input data-drv-idx="${idx}" data-drv-field="inicioPosseHora" type="time" class="input-field tabular-nums" value="${escapeHtml(d.inicioPosseHora)}" />
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderChecklistSection(title, groupKey, items, valuesObj, allBtnId) {
  const opts = [
    { val: 'Bom', cls: 'active-good' },
    { val: 'Regular', cls: 'active-warn' },
    { val: 'Avariado', cls: 'active-bad' },
    { val: 'N/A', cls: 'active-neutral' }
  ];
  return `
    <section class="card p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 class="font-bold text-base">${title}</h3>
        <button id="${allBtnId}" type="button" class="btn btn-secondary btn-sm">
          <i data-lucide="check-check" class="w-4 h-4"></i> Marcar todos como Bom
        </button>
      </div>
      <div class="space-y-2.5">
        ${items.map((label) => {
          const entry = valuesObj[label] || {};
          const showObs = entry.status === 'Regular' || entry.status === 'Avariado';
          return `
            <div class="card-elevated p-3 space-y-2">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <span class="text-sm font-medium">${escapeHtml(label)}</span>
                <div class="grid grid-cols-4 gap-1.5 sm:w-80">
                  ${opts.map((o) => `
                    <button type="button" data-chk-group="${groupKey}" data-chk-item="${escapeHtml(label)}" data-chk-val="${o.val}"
                      class="seg-btn text-xs ${entry.status === o.val ? o.cls : ''}">${o.val}</button>
                  `).join('')}
                </div>
              </div>
              ${showObs ? `
                <input data-chk-obs-group="${groupKey}" data-chk-obs-item="${escapeHtml(label)}"
                  class="input-field text-xs" value="${escapeHtml(entry.obs || '')}"
                  placeholder="Observação e nº da foto..." />
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderStep5(draft) {
  const v = draft.vistoria;
  const veh = draft.veiculos[0] || {};
  const isEletricoOuHibrido = ['Híbrido', 'Elétrico'].includes(veh.combustivel);
  const fuelLevels = ['reserva', '1/4', '1/2', '3/4', 'cheio'];

  return `
    <div class="space-y-5">
      <!-- Seção 1: Identificação -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">1. Identificação da Vistoria</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="field-label">Data da vistoria</label>
            <input data-v-field="dataVistoria" type="date" class="input-field tabular-nums" value="${escapeHtml(v.dataVistoria)}" />
          </div>
          <div>
            <label class="field-label">Hora</label>
            <input data-v-field="horaVistoria" type="time" class="input-field tabular-nums" value="${escapeHtml(v.horaVistoria)}" />
          </div>
          <div>
            <label class="field-label">Local da entrega</label>
            <input data-v-field="localVistoria" class="input-field" value="${escapeHtml(v.localVistoria)}" placeholder="Ex.: Sede da Locadora" />
          </div>
          <div>
            <label class="field-label">Responsável pela vistoria</label>
            <input data-v-field="responsavelVistoria" class="input-field" value="${escapeHtml(v.responsavelVistoria)}" />
          </div>
        </div>
      </section>

      <!-- Seção 2: Hodômetro, combustível e revisão -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">2. Quilometragem, Combustível e Revisão</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="field-label">Hodômetro (km)</label>
            <input data-v-field="hodometroKm" class="input-field tabular-nums" value="${escapeHtml(v.hodometroKm || veh.kmEntrega || '')}" />
          </div>
          <div>
            <label class="field-label">Foto nº (painel/hodômetro)</label>
            <input data-v-field="hodometroFoto" class="input-field" value="${escapeHtml(v.hodometroFoto)}" />
          </div>
          <div class="sm:col-span-2">
            <label class="field-label">Nível de combustível</label>
            <div class="grid grid-cols-5 gap-1.5">
              ${fuelLevels.map((fl) => `
                <button type="button" data-fuel-btn="${fl}" class="seg-btn ${v.combustivel === fl ? 'active-neutral' : ''}">${fl}</button>
              `).join('')}
            </div>
          </div>
          ${isEletricoOuHibrido ? `
            <div>
              <label class="field-label">Carga da bateria (%)</label>
              <input data-v-field="bateriaPct" type="number" min="0" max="100" class="input-field tabular-nums" value="${escapeHtml(v.bateriaPct)}" />
            </div>
            <div>
              <label class="field-label">Cabo de recarga</label>
              <select data-v-field="caboRecarga" class="select-field">
                ${['Sim', 'Não', 'N/A'].map((o) => `<option value="${o}" ${v.caboRecarga === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <div>
            <label class="field-label">Última revisão (data e km)</label>
            <input data-v-field="ultimaRevisao" class="input-field" value="${escapeHtml(v.ultimaRevisao || veh.ultimaRevisao || '')}" />
          </div>
          <div>
            <label class="field-label">Próxima revisão (data ou km)</label>
            <input data-v-field="proximaRevisao" class="input-field" value="${escapeHtml(v.proximaRevisao || veh.proximaRevisao || '')}" />
          </div>
          <div>
            <label class="field-label">Luzes de alerta no painel</label>
            <select data-v-field="luzesAlerta" class="select-field">
              <option value="nenhuma" ${v.luzesAlerta === 'nenhuma' ? 'selected' : ''}>Nenhuma</option>
              <option value="acesa(s)" ${v.luzesAlerta === 'acesa(s)' ? 'selected' : ''}>Acesa(s)</option>
            </select>
          </div>
          ${v.luzesAlerta === 'acesa(s)' ? `
            <div>
              <label class="field-label">Quais luzes acesas?</label>
              <input data-v-field="luzesAlertaDesc" class="input-field" value="${escapeHtml(v.luzesAlertaDesc)}" />
            </div>
          ` : ''}
        </div>
      </section>

      <!-- Seção 3: Documentos, chaves e acessórios -->
      <section class="card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 class="font-bold text-base">3. Documentos, Chaves e Acessórios</h3>
          <button id="btn-all-docs-sim" type="button" class="btn btn-secondary btn-sm">
            <i data-lucide="check-check" class="w-4 h-4"></i> Marcar todos como Sim
          </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${VISTORIA_DOCS_ITEMS.map((it) => {
            const val = v.docsAcessorios[it.key] || 'Não';
            return `
              <div class="card-elevated p-3 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium">${escapeHtml(it.label)}</span>
                  ${it.hasQty ? `<input id="v-tapetesQtd" class="input-field w-14 py-1 px-2 text-xs tabular-nums" value="${escapeHtml(v.docsAcessorios.tapetesQtd || '')}" placeholder="Qtd" />` : ''}
                </div>
                <div class="flex gap-1.5 shrink-0">
                  <button type="button" data-doc-key="${it.key}" data-doc-val="Sim" class="seg-btn px-3 ${val === 'Sim' ? 'active-good' : ''}">Sim</button>
                  <button type="button" data-doc-key="${it.key}" data-doc-val="Não" class="seg-btn px-3 ${val === 'Não' ? 'active-bad' : ''}">Não</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Seção 4: Parte Externa -->
      ${renderChecklistSection('4. Parte Externa (24 itens)', 'externa', VISTORIA_EXTERNA_ITEMS, v.externa, 'btn-all-externa-bom')}

      <!-- Seção 5: Pneus e Rodas -->
      <section class="card p-5 space-y-4">
        <div>
          <h3 class="font-bold text-base">5. Pneus e Rodas</h3>
          <p class="text-xs" style="color: var(--text-muted);">Referência: não entregar pneu com sulco no indicador de desgaste (TWI ≤ 1,6 mm), com bolha, corte ou lona exposta.</p>
        </div>
        <div class="space-y-3">
          ${v.pneus.map((p, idx) => {
            const sulcoNum = parseNumber(p.sulco);
            const isLow = p.sulco !== '' && sulcoNum <= 1.6;
            return `
              <div class="card-elevated p-3 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-sm">${escapeHtml(p.pos)}</span>
                  <span id="twi-alert-${idx}" class="badge badge-danger ${isLow ? '' : 'hidden'}">
                    <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Sulco ≤ 1,6 mm (TWI)!
                  </span>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input data-tire-idx="${idx}" data-tire-field="marca" class="input-field text-xs" value="${escapeHtml(p.marca)}" placeholder="Marca" />
                  <input data-tire-idx="${idx}" data-tire-field="medida" class="input-field text-xs tabular-nums" value="${escapeHtml(p.medida)}" placeholder="Medida (ex: 195/55 R16)" />
                  <input data-tire-idx="${idx}" data-tire-field="sulco" class="input-field text-xs tabular-nums" value="${escapeHtml(p.sulco)}" placeholder="Sulco (mm)" />
                  <input data-tire-idx="${idx}" data-tire-field="estado" class="input-field text-xs" value="${escapeHtml(p.estado)}" placeholder="Estado" />
                  <input data-tire-idx="${idx}" data-tire-field="roda" class="input-field text-xs" value="${escapeHtml(p.roda)}" placeholder="Roda / calota" />
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Seção 6: Interior -->
      ${renderChecklistSection('6. Interior (12 itens)', 'interior', VISTORIA_INTERIOR_ITEMS, v.interior, 'btn-all-interior-bom')}

      <!-- Seção 7: Mecânica, elétrica e segurança -->
      ${renderChecklistSection('7. Mecânica, Elétrica e Segurança (11 itens)', 'mecanica', VISTORIA_MECANICA_ITEMS, v.mecanica, 'btn-all-mecanica-bom')}

      <!-- Seção 8: Rastreador, bloqueador e kit GNV -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">8. Rastreador, Bloqueador e Kit GNV</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          ${[
            ['rastreadorInstalado', 'Rastreador instalado'],
            ['posicaoConferida', 'Posição conferida no sistema'],
            ['bloqueador', 'Bloqueador'],
            ['cameraVeicular', 'Câmera veicular'],
            ['kitGnv', 'Kit GNV']
          ].map(([k, lbl]) => `
            <div>
              <label class="field-label">${lbl}</label>
              <select data-v-field="${k}" class="select-field">
                <option value="Sim" ${v[k] === 'Sim' ? 'selected' : ''}>Sim</option>
                <option value="Não" ${v[k] !== 'Sim' ? 'selected' : ''}>Não</option>
              </select>
            </div>
          `).join('')}
        </div>
        ${v.kitGnv === 'Sim' ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="field-label">Inspeção (CSV) válida até</label>
              <input data-v-field="gnvCsvValidade" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvCsvValidade)}" />
            </div>
            <div>
              <label class="field-label">Reteste do cilindro até</label>
              <input data-v-field="gnvRetesteCilindro" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvRetesteCilindro)}" />
            </div>
          </div>
        ` : ''}
        <div>
          <label class="field-label">Observação</label>
          <input data-v-field="equipObs" class="input-field" value="${escapeHtml(v.equipObs)}" />
        </div>
      </section>

      <!-- Seção 9: Mapa de Avarias Interativo (SVG) -->
      <section class="card p-5 space-y-4">
        <div>
          <h3 class="font-bold text-base">9. Mapa de Avarias Preexistentes</h3>
          <p class="text-xs" style="color: var(--text-muted);">
            Clique ou toque em qualquer ponto do desenho para adicionar um marcador numerado. Arraste o marcador para reposicionar.
            Códigos: <strong>R</strong> risco; <strong>A</strong> amassado; <strong>T</strong> trinca; <strong>Q</strong> quebrado; <strong>F</strong> falta; <strong>M</strong> mancha, rasgo ou queimadura.
          </p>
        </div>

        <div class="damage-svg-wrap">
          ${renderDamageMapSVG(v.avariasMapa, { interactive: true, svgId: 'damage-map-svg' })}
        </div>

        ${v.avariasMapa.length > 0 ? `
          <div class="space-y-2">
            ${v.avariasMapa.map((av, idx) => `
              <div class="card-elevated p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div class="sm:col-span-1 font-bold text-sm text-center" style="color: var(--danger);">#${idx + 1}</div>
                <div class="sm:col-span-3">
                  <input data-avaria-idx="${idx}" data-avaria-field="local" class="input-field text-xs" value="${escapeHtml(av.local)}" placeholder="Local" />
                </div>
                <div class="sm:col-span-2">
                  <select data-avaria-idx="${idx}" data-avaria-field="codigo" class="select-field text-xs">
                    ${CODIGOS_AVARIA.map((c) => `<option value="${c.code}" ${av.codigo === c.code ? 'selected' : ''}>${c.label}</option>`).join('')}
                  </select>
                </div>
                <div class="sm:col-span-4">
                  <input data-avaria-idx="${idx}" data-avaria-field="descricao" class="input-field text-xs" value="${escapeHtml(av.descricao)}" placeholder="Descrição e tamanho aproximado" />
                </div>
                <div class="sm:col-span-1">
                  <input data-avaria-idx="${idx}" data-avaria-field="foto" class="input-field text-xs" value="${escapeHtml(av.foto)}" placeholder="Foto" />
                </div>
                <div class="sm:col-span-1 flex justify-end">
                  <button type="button" data-del-avaria="${idx}" class="btn btn-danger btn-sm p-1.5"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-xs text-center" style="color: var(--text-muted);">Nenhuma avaria marcada no desenho.</p>`}
      </section>

      <!-- Seção 10: Registro fotográfico e em vídeo -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">10. Registro Fotográfico e em Vídeo</h3>
        <div class="space-y-2">
          ${VISTORIA_MIDIA_ITEMS.map((label) => {
            const entry = v.registrosMidia[label] || {};
            return `
              <div class="card-elevated p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" data-midia-chk="${escapeHtml(label)}" ${entry.feito ? 'checked' : ''} />
                  <span>${escapeHtml(label)}</span>
                </label>
                <input data-midia-arq="${escapeHtml(label)}" class="input-field text-xs sm:w-48" value="${escapeHtml(entry.arquivo || '')}" placeholder="Arquivo ou nº" />
              </div>
            `;
          }).join('')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div>
            <label class="field-label">Total de fotos</label>
            <input data-v-field="totalFotos" class="input-field tabular-nums" value="${escapeHtml(v.totalFotos)}" />
          </div>
          <div>
            <label class="field-label">Duração do vídeo</label>
            <input data-v-field="duracaoVideo" class="input-field" value="${escapeHtml(v.duracaoVideo)}" placeholder="Ex.: 2 min 15 s" />
          </div>
          <div>
            <label class="field-label">Local de armazenamento</label>
            <input data-v-field="localArmazenamento" class="input-field" value="${escapeHtml(v.localArmazenamento)}" placeholder="Ex.: Google Drive / Nuvem" />
          </div>
          <div>
            <label class="field-label">Enviado à Locatária por</label>
            <select data-v-field="enviadoPor" class="select-field">
              <option value="WhatsApp" ${v.enviadoPor === 'WhatsApp' ? 'selected' : ''}>WhatsApp</option>
              <option value="e-mail" ${v.enviadoPor === 'e-mail' ? 'selected' : ''}>E-mail</option>
            </select>
          </div>
        </div>
      </section>

      <!-- Seção 11 & 12: Ressalvas e Declaração -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">11. Ressalvas e 12. Declaração</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="field-label">Ressalvas da Locadora</label>
            <textarea data-v-field="ressalvaLocadora" rows="3" class="textarea-field">${escapeHtml(v.ressalvaLocadora)}</textarea>
          </div>
          <div>
            <label class="field-label">Ressalvas da Locatária ou do Condutor</label>
            <textarea data-v-field="ressalvaLocataria" rows="3" class="textarea-field">${escapeHtml(v.ressalvaLocataria)}</textarea>
          </div>
        </div>
        <p class="text-xs" style="color: var(--text-muted);">
          Na prévia A4/PDF, a declaração completa da Seção 12 e os campos de assinatura serão preenchidos automaticamente com os nomes e CPFs informados.
        </p>
      </section>
    </div>
  `;
}
