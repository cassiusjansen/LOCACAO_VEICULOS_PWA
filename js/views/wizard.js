// ============================================================================
// View: 5-Step Contract & Delivery Inspection Wizard (Schema v2, Multi-Vehicle)
// Order: 1. Partes -> 2. Veículo(s) -> 3. Condições -> 4. Condutores -> 5. Vistoria
// ============================================================================
import { store, createDefaultInspection, syncVehicleToInspection } from '../store.js';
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
import { renderDamageMapSVG, bindDamageMapEvents, updateDamageMapMarkers } from '../components/damage-map.js';

const STEPS = [
  { id: 1, label: '1. Partes', icon: 'users' },
  { id: 2, label: '2. Veículo(s)', icon: 'car' },
  { id: 3, label: '3. Condições', icon: 'banknote' },
  { id: 4, label: '4. Condutores', icon: 'id-card' },
  { id: 5, label: '5. Vistoria', icon: 'clipboard-check' }
];

export function renderWizardView(container, { onFinishAndPrint }) {
  let currentStep = 1;
  let draft = store.getDraft();
  if (!draft.vistorias) draft.vistorias = {};
  let activeVehIdx = 0;

  const saveDraft = () => store.saveDraft(draft);

  const totalAluguel = () =>
    (draft.veiculos || []).reduce((acc, v) => acc + parseNumber(v.aluguel), 0);

  const needsConjuge = () => {
    if (!draft.temFiador) return false;
    const f = draft.fiador || {};
    return (f.estadoCivil === 'Casado(a)' && f.regimeBens !== 'Separação absoluta') || Boolean(f.uniaoEstavel);
  };

  const getActiveInspection = () => {
    if (activeVehIdx >= (draft.veiculos?.length || 0)) activeVehIdx = 0;
    const veh = draft.veiculos[activeVehIdx] || null;
    const key = veh?.uid || 'default';
    if (!draft.vistorias[key]) {
      draft.vistorias[key] = createDefaultInspection(veh || {}, draft.condutores?.[0] || {});
    } else if (veh) {
      syncVehicleToInspection(veh, draft.vistorias[key]);
    }
    return { key, veh: veh || {}, vist: draft.vistorias[key] };
  };

  const render = () => {
    const { fleet, clients, defaults } = store.getState();

    container.innerHTML = `
      <div class="space-y-5">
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
          ${currentStep === 2 ? renderStep2Vehicles(draft, fleet, totalAluguel()) : ''}
          ${currentStep === 3 ? renderStep3Conditions(draft, totalAluguel()) : ''}
          ${currentStep === 4 ? renderStep4Drivers(draft) : ''}
          ${currentStep === 5 ? renderStep5Inspection(draft, activeVehIdx, getActiveInspection(), defaults) : ''}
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
    if (currentStep === 2) bindStep2VehiclesEvents();
    if (currentStep === 3) bindStep3ConditionsEvents();
    if (currentStep === 4) bindStep4DriversEvents();
    if (currentStep === 5) bindStep5InspectionEvents();
  };

  const doSaveAndPrint = () => {
    const saved = store.saveContract(draft);
    showToast(`Contrato ${saved.numero} salvo no histórico!`, 'success');
    if (typeof onFinishAndPrint === 'function') onFinishAndPrint(saved.id);
  };

  const finishAndPrint = () => {
    if (!draft.locataria?.nome?.trim()) {
      showToast('Informe o nome ou razão social da Locatária(o) na etapa 1.', 'warning');
      currentStep = 1;
      render();
      return;
    }
    const missing = [];
    if (!draft.veiculos?.length) missing.push('nenhum veículo');
    if (!draft.condutores?.length) missing.push('nenhum condutor autorizado');
    if (missing.length > 0) {
      showModal({
        title: 'Contrato incompleto',
        body: `Você ainda não adicionou ${missing.join(' nem ')}. Deseja salvar e gerar o PDF assim mesmo (ex.: como modelo)?`,
        confirmText: 'Salvar mesmo assim',
        onConfirm: doSaveAndPrint
      });
      return;
    }
    doSaveAndPrint();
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
          activeVehIdx = 0;
          showToast('Novo rascunho iniciado.', 'info');
          render();
        }
      });
    });
  };

  // ---------------- STEP 1 EVENTS (PARTES) ----------------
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
      const viasWrap = container.querySelector('#wrap-numVias');
      if (viasWrap) viasWrap.classList.toggle('hidden', draft.tipoAssinatura === 'Eletrônica');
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

    ['nome', 'cpf', 'rg', 'enderecoEmailWhatsapp', 'conjugeNome', 'conjugeCpf']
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

  // ---------------- STEP 2 EVENTS (VEÍCULOS) ----------------
  const bindStep2VehiclesEvents = () => {
    container.querySelector('#btn-add-fleet-veh')?.addEventListener('click', () => {
      const sel = container.querySelector('#sel-fleet-veh');
      const v = store.getState().fleet.find((x) => x.id === sel?.value);
      if (!v) {
        showToast('Selecione um veículo da frota.', 'warning');
        return;
      }
      const cvUid = uid('cv');
      const cv = {
        uid: cvUid,
        fleetId: v.id,
        marcaModelo: v.marcaModelo,
        anoFabMod: v.anoFabMod,
        cor: v.cor,
        combustivel: v.combustivel || 'Flex',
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
        rastreador: Boolean(v.rastreador),
        bloqueador: Boolean(v.bloqueador),
        cameraVeicular: Boolean(v.cameraVeicular),
        kitGnv: Boolean(v.kitGnv),
        gnvCsvValidade: v.gnvCsvValidade || '',
        gnvRetesteCilindro: v.gnvRetesteCilindro || '',
        ultimaRevisao: v.ultimaRevisao || '',
        proximaRevisao: v.proximaRevisao || '',
        veiculoSubstituto: v.veiculoSubstituto || '',
        observacoes: ''
      };
      draft.veiculos.push(cv);
      draft.vistorias[cvUid] = createDefaultInspection(cv, draft.condutores?.[0] || {});
      saveDraft();
      render();
    });

    container.querySelector('#btn-add-blank-veh')?.addEventListener('click', () => {
      const cvUid = uid('cv');
      const cv = {
        uid: cvUid,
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
        cameraVeicular: false,
        kitGnv: false,
        gnvCsvValidade: '',
        gnvRetesteCilindro: '',
        ultimaRevisao: '',
        proximaRevisao: '',
        veiculoSubstituto: '',
        observacoes: ''
      };
      draft.veiculos.push(cv);
      draft.vistorias[cvUid] = createDefaultInspection(cv, draft.condutores?.[0] || {});
      saveDraft();
      render();
    });

    container.querySelectorAll('[data-rem-cv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.remCv);
        const removed = draft.veiculos.splice(idx, 1)[0];
        if (removed?.uid && draft.vistorias[removed.uid]) {
          delete draft.vistorias[removed.uid];
        }
        saveDraft();
        render();
      });
    });

    container.querySelectorAll('[data-cv-field]').forEach((el) => {
      const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        const idx = Number(el.dataset.cvIdx);
        const field = el.dataset.cvField;
        const cv = draft.veiculos[idx];
        if (!cv) return;
        cv[field] = el.type === 'checkbox' ? e.target.checked : e.target.value;
        // Keep kmEntrega & hodometroKm synchronized
        if (field === 'kmEntrega' && draft.vistorias[cv.uid]) {
          draft.vistorias[cv.uid].hodometroKm = cv.kmEntrega;
        }
        saveDraft();
        if (field === 'aluguel') {
          const sumEl = container.querySelector('#total-aluguel-display');
          const extEl = container.querySelector('#total-extenso-display');
          const tot = totalAluguel();
          if (sumEl) sumEl.textContent = formatCurrencyBRL(tot);
          if (extEl) extEl.textContent = valorPorExtenso(tot);
        }
      });
    });
  };

  // ---------------- STEP 3 EVENTS (CONDIÇÕES) ----------------
  const bindStep3ConditionsEvents = () => {
    const c = draft.condicoes;

    const updateDiariaAlertDOM = () => {
      const msgEl = container.querySelector('#diaria-alerta-msg');
      if (!msgEl) return;
      const tot = totalAluguel();
      const diariaProp = calcDiariaProporcional(tot, c.periodicidade);
      const limite2x = diariaProp * 2;
      const diariaInformada = parseNumber(c.diariaPosNotificacao);
      const excede2x = diariaProp > 0 && diariaInformada > limite2x + 0.001;
      if (diariaProp <= 0) {
        msgEl.innerHTML = 'Adicione um veículo na Etapa 2 para calcular a diária proporcional.';
        msgEl.style.color = 'var(--text-muted)';
        return;
      }
      msgEl.style.color = excede2x ? 'var(--danger)' : 'var(--text-muted)';
      msgEl.innerHTML = `Diária proporcional: ${formatCurrencyBRL(diariaProp)} • Limite 2×: ${formatCurrencyBRL(limite2x)}${excede2x ? ' <strong>⚠ Excede o dobro da diária proporcional (Cl. 16.4)!</strong>' : ''}`;
    };

    const bindC = (id, key, onChangeExtra) => {
      const el = container.querySelector(`#${id}`);
      if (!el) return;
      const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        c[key] = el.type === 'checkbox' ? e.target.checked : e.target.value;
        saveDraft();
        if (typeof onChangeExtra === 'function') onChangeExtra();
      });
    };

    bindC('c-prazoMeses', 'prazoMeses');
    bindC('c-dataInicio', 'dataInicio');
    bindC('c-periodicidade', 'periodicidade', updateDiariaAlertDOM);
    bindC('c-diaVencimento', 'diaVencimento');
    bindC('c-tipoVencimento', 'tipoVencimento');
    bindC('c-formaPagamento', 'formaPagamento');
    bindC('c-caucaoValor', 'caucaoValor');
    bindC('c-caucaoData', 'caucaoData');
    bindC('c-franquiaKm', 'franquiaKm');
    bindC('c-kmLivre', 'kmLivre', () => {
      const fk = container.querySelector('#c-franquiaKm');
      const ke = container.querySelector('#c-kmExcedente');
      if (fk) fk.disabled = Boolean(c.kmLivre);
      if (ke) ke.disabled = Boolean(c.kmLivre);
    });
    bindC('c-kmExcedente', 'kmExcedente');
    bindC('c-responsavelSeguro', 'responsavelSeguro');
    bindC('c-destinacao', 'destinacao');
    bindC('c-atividadePlataformas', 'atividadePlataformas');
    bindC('c-areaCirculacao', 'areaCirculacao');
    bindC('c-taxaAdm', 'taxaAdm');
    bindC('c-multaAntecipada', 'multaAntecipada');
    bindC('c-idadeMinima', 'idadeMinima');
    bindC('c-tempoCnhAnos', 'tempoCnhAnos');
    bindC('c-prazoManutencaoDias', 'prazoManutencaoDias');
    bindC('c-lavagemEspecial', 'lavagemEspecial');
    bindC('c-copiaChave', 'copiaChave');
    bindC('c-litroCombustivel', 'litroCombustivel');
    bindC('c-diariaPosNotificacao', 'diariaPosNotificacao', updateDiariaAlertDOM);
  };

  // ---------------- STEP 4 EVENTS (CONDUTORES) ----------------
  const bindStep4DriversEvents = () => {
    container.querySelector('#btn-copy-locataria')?.addEventListener('click', () => {
      if (!draft.locataria.nome?.trim()) {
        showToast('Preencha os dados da Locatária na etapa 1 primeiro.', 'warning');
        return;
      }
      const norm = (s) => String(s || '').trim().toLowerCase();
      const exists = draft.condutores.some(
        (d) =>
          (draft.locataria.cpfCnpj && norm(d.cpf) === norm(draft.locataria.cpfCnpj)) ||
          norm(d.nome) === norm(draft.locataria.nome)
      );
      if (exists) {
        showToast('A Locatária já está incluída na lista de condutores.', 'warning');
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

  // ---------------- STEP 5 EVENTS (VISTORIA SEM FLICKER) ----------------
  const bindStep5InspectionEvents = () => {
    const { veh, vist: v } = getActiveInspection();

    // Multi-vehicle tabs
    container.querySelectorAll('[data-vist-veh-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeVehIdx = Number(btn.dataset.vistVehIdx);
        render();
      });
    });

    // Simple fields
    container.querySelectorAll('[data-v-field]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        const field = el.dataset.vField;
        v[field] = e.target.value;
        if (field === 'hodometroKm' && veh && veh.uid) {
          veh.kmEntrega = e.target.value;
        }
        saveDraft();
        if (field === 'luzesAlerta') {
          const wrap = container.querySelector('#wrap-luzesAlertaDesc');
          if (wrap) wrap.classList.toggle('hidden', v.luzesAlerta !== 'acesa(s)');
        }
        if (field === 'kitGnv') {
          const wrap = container.querySelector('#wrap-vist-gnv');
          if (wrap) wrap.classList.toggle('hidden', v.kitGnv !== 'Sim');
        }
      });
    });

    // Fuel selector (in-place DOM update)
    container.querySelectorAll('[data-fuel-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        v.combustivel = btn.dataset.fuelBtn;
        saveDraft();
        container.querySelectorAll('[data-fuel-btn]').forEach((b) => {
          b.classList.toggle('active-neutral', b.dataset.fuelBtn === v.combustivel);
        });
      });
    });

    // Section 3: Docs & Accessories (in-place DOM update)
    const updateDocRowDOM = (key, val) => {
      container.querySelectorAll(`[data-doc-key="${key}"]`).forEach((b) => {
        b.classList.remove('active-good', 'active-bad');
        if (b.dataset.docVal === val) {
          b.classList.add(val === 'Sim' ? 'active-good' : 'active-bad');
        }
      });
      if (key === 'tapetes') {
        const qtyInp = container.querySelector('#v-tapetesQtd');
        if (qtyInp) qtyInp.classList.toggle('hidden', val !== 'Sim');
      }
    };

    container.querySelector('#btn-all-docs-sim')?.addEventListener('click', () => {
      VISTORIA_DOCS_ITEMS.forEach((it) => {
        v.docsAcessorios[it.key] = 'Sim';
        updateDocRowDOM(it.key, 'Sim');
      });
      saveDraft();
    });

    container.querySelectorAll('[data-doc-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.docKey;
        const val = btn.dataset.docVal;
        v.docsAcessorios[key] = val;
        saveDraft();
        updateDocRowDOM(key, val);
      });
    });

    container.querySelector('#v-tapetesQtd')?.addEventListener('input', (e) => {
      v.docsAcessorios.tapetesQtd = e.target.value;
      saveDraft();
    });

    // Sections 4, 6, 7: Status checklists (in-place DOM update)
    const statusClsMap = { Bom: 'active-good', Regular: 'active-warn', Avariado: 'active-bad', 'N/A': 'active-neutral' };

    const updateChecklistRowDOM = (groupKey, item, val) => {
      const row = container.querySelector(`[data-chk-row="${groupKey}::${CSS.escape(item)}"]`);
      if (!row) return;
      row.querySelectorAll('[data-chk-val]').forEach((b) => {
        b.classList.remove('active-good', 'active-warn', 'active-bad', 'active-neutral');
        if (b.dataset.chkVal === val && statusClsMap[val]) {
          b.classList.add(statusClsMap[val]);
        }
      });
      const obsInp = row.querySelector('[data-chk-obs-item]');
      if (obsInp) {
        obsInp.classList.toggle('hidden', val !== 'Regular' && val !== 'Avariado');
      }
    };

    const bindChecklistGroup = (groupKey, itemsList, allBtnId) => {
      container.querySelector(`#${allBtnId}`)?.addEventListener('click', () => {
        itemsList.forEach((label) => {
          v[groupKey][label] = { ...(v[groupKey][label] || {}), status: 'Bom' };
          updateChecklistRowDOM(groupKey, label, 'Bom');
        });
        saveDraft();
      });

      container.querySelectorAll(`[data-chk-group="${groupKey}"]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = btn.dataset.chkItem;
          const val = btn.dataset.chkVal;
          v[groupKey][item] = { ...(v[groupKey][item] || {}), status: val };
          saveDraft();
          updateChecklistRowDOM(groupKey, item, val);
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
              const isLow = e.target.value.trim() !== '' && sulcoNum <= 1.6;
              alertEl.classList.toggle('hidden', !isLow);
            }
          }
        }
      });
    });

    // Section 9: Interactive Damage Map SVG (in-place markers & list update)
    const svgEl = container.querySelector('#damage-map-svg');
    const avariasListEl = container.querySelector('#avarias-list-container');

    const renderAvariasListOnly = () => {
      if (!avariasListEl) return;
      avariasListEl.innerHTML = buildAvariasListHTML(v.avariasMapa);
      refreshIcons();

      avariasListEl.querySelectorAll('[data-avaria-field]').forEach((el) => {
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

      avariasListEl.querySelectorAll('[data-del-avaria]').forEach((btn) => {
        btn.addEventListener('click', () => {
          v.avariasMapa.splice(Number(btn.dataset.delAvaria), 1);
          saveDraft();
          updateDamageMapMarkers(svgEl, v.avariasMapa, true);
          renderAvariasListOnly();
        });
      });
    };

    renderAvariasListOnly();

    bindDamageMapEvents(svgEl, v.avariasMapa, {
      onAdd: (marker) => {
        v.avariasMapa.push(marker);
        saveDraft();
        updateDamageMapMarkers(svgEl, v.avariasMapa, true);
        renderAvariasListOnly();
      },
      onMove: () => {
        saveDraft();
      }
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
  const isEletronica = draft.tipoAssinatura === 'Eletrônica';

  return `
    <div class="space-y-5">
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">Identificação do Contrato</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label class="field-label">Nº do Contrato</label>
            <input id="f-numero" class="input-field tabular-nums" value="${escapeHtml(draft.numero)}" />
          </div>
          <div>
            <label class="field-label">Tipo de Assinatura (Cl. 22.8)</label>
            <select id="f-tipoAssinatura" class="select-field">
              <option value="Eletrônica" ${isEletronica ? 'selected' : ''}>Eletrônica (sem testemunhas)</option>
              <option value="Física" ${!isEletronica ? 'selected' : ''}>Física (com testemunhas)</option>
            </select>
          </div>
          <div id="wrap-numVias" class="${isEletronica ? 'hidden' : ''}">
            <label class="field-label">Nº de Vias</label>
            <input id="f-numVias" type="number" min="1" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(draft.numVias)}" />
          </div>
          <div>
            <label class="field-label">Cidade/UF de Emissão</label>
            <input id="f-cidadeUf" class="input-field" value="${escapeHtml(draft.cidadeUf)}" placeholder="Ex.: São Paulo/SP" />
          </div>
          <div>
            <label class="field-label">Foro (Comarca — Cl. 23.1)</label>
            <input id="f-foro" class="input-field" value="${escapeHtml(draft.foro)}" placeholder="Ex.: São Paulo/SP" />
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
            <div class="sm:col-span-2 lg:col-span-3">
              <label class="field-label">Nome completo do fiador</label>
              <input id="fia-nome" class="input-field" value="${escapeHtml(f.nome)}" />
            </div>
            <div>
              <label class="field-label">CPF do fiador</label>
              <input id="fia-cpf" class="input-field tabular-nums" value="${escapeHtml(f.cpf)}" />
            </div>
            <div>
              <label class="field-label">RG do fiador</label>
              <input id="fia-rg" class="input-field tabular-nums" value="${escapeHtml(f.rg)}" />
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

function renderStep2Vehicles(draft, fleet, totalAluguel) {
  const combustiveis = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'Híbrido', 'Elétrico'];
  return `
    <div class="space-y-5">
      <div class="card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-base">Veículo(s) do Contrato (Anexo I)</h3>
            <p class="text-xs" style="color: var(--text-muted);">Selecione 1 ou mais veículos da frota. Uma folha do Anexo I e uma Ficha de Vistoria serão geradas por veículo.</p>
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
              <input data-cv-idx="${idx}" data-cv-field="kmEntrega" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(v.kmEntrega)}" placeholder="Ex.: 42500" />
            </div>
            <div>
              <label class="field-label">Aluguel deste veículo (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="aluguel" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(v.aluguel)}" />
            </div>
            <div>
              <label class="field-label">Valor FIPE (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="fipeValor" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(v.fipeValor)}" />
            </div>
            <div>
              <label class="field-label">Participação obrigatória (R$)</label>
              <input data-cv-idx="${idx}" data-cv-field="participacaoObrigatoria" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(v.participacaoObrigatoria)}" />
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

          <details class="card-elevated p-3">
            <summary class="text-xs font-semibold cursor-pointer" style="color: var(--accent);">Mais dados do veículo, seguro e equipamentos</summary>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
              <div>
                <label class="field-label">Ano fab./modelo</label>
                <input data-cv-idx="${idx}" data-cv-field="anoFabMod" class="input-field tabular-nums" value="${escapeHtml(v.anoFabMod)}" />
              </div>
              <div>
                <label class="field-label">Cor</label>
                <input data-cv-idx="${idx}" data-cv-field="cor" class="input-field" value="${escapeHtml(v.cor)}" />
              </div>
              <div>
                <label class="field-label">Combustível</label>
                <select data-cv-idx="${idx}" data-cv-field="combustivel" class="select-field">
                  ${combustiveis.map((cm) => `<option value="${cm}" ${(v.combustivel || 'Flex') === cm ? 'selected' : ''}>${cm}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">Renavam</label>
                <input data-cv-idx="${idx}" data-cv-field="renavam" class="input-field tabular-nums" value="${escapeHtml(v.renavam)}" />
              </div>
              <div>
                <label class="field-label">Chassi</label>
                <input data-cv-idx="${idx}" data-cv-field="chassi" class="input-field tabular-nums uppercase" value="${escapeHtml(v.chassi)}" />
              </div>
              <div>
                <label class="field-label">Proprietário registral</label>
                <input data-cv-idx="${idx}" data-cv-field="proprietarioNome" class="input-field" value="${escapeHtml(v.proprietarioNome)}" />
              </div>
              <div>
                <label class="field-label">CPF/CNPJ proprietário</label>
                <input data-cv-idx="${idx}" data-cv-field="proprietarioDoc" class="input-field tabular-nums" value="${escapeHtml(v.proprietarioDoc)}" />
              </div>
              <div>
                <label class="field-label">Código e mês FIPE</label>
                <input data-cv-idx="${idx}" data-cv-field="fipeCodigoMes" class="input-field" value="${escapeHtml(v.fipeCodigoMes)}" />
              </div>
              <div>
                <label class="field-label">Franquia km</label>
                <input data-cv-idx="${idx}" data-cv-field="franquiaKm" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(v.franquiaKm)}" />
              </div>
              <div>
                <label class="field-label">Km excedente (R$)</label>
                <input data-cv-idx="${idx}" data-cv-field="kmExcedente" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(v.kmExcedente)}" />
              </div>
              <div>
                <label class="field-label">Natureza da cobertura</label>
                <select data-cv-idx="${idx}" data-cv-field="naturezaCobertura" class="select-field">
                  <option value="Seguro" ${(v.naturezaCobertura || 'Seguro') === 'Seguro' ? 'selected' : ''}>Seguro</option>
                  <option value="Proteção associativa" ${v.naturezaCobertura === 'Proteção associativa' ? 'selected' : ''}>Proteção associativa</option>
                </select>
              </div>
              <div>
                <label class="field-label">Apólice / contrato</label>
                <input data-cv-idx="${idx}" data-cv-field="apolice" class="input-field tabular-nums" value="${escapeHtml(v.apolice)}" />
              </div>
              <div class="sm:col-span-2">
                <label class="field-label">Coberturas e limites terceiros</label>
                <input data-cv-idx="${idx}" data-cv-field="coberturasTerceiros" class="input-field" value="${escapeHtml(v.coberturasTerceiros)}" />
              </div>
              <div class="sm:col-span-2">
                <label class="field-label">APP (seguradora, limite, quem custeia)</label>
                <input data-cv-idx="${idx}" data-cv-field="appInfo" class="input-field" value="${escapeHtml(v.appInfo)}" />
              </div>
              <div class="sm:col-span-2">
                <label class="field-label">Veículo substituto</label>
                <input data-cv-idx="${idx}" data-cv-field="veiculoSubstituto" class="input-field" value="${escapeHtml(v.veiculoSubstituto)}" />
              </div>
              <div>
                <label class="field-label">Última revisão</label>
                <input data-cv-idx="${idx}" data-cv-field="ultimaRevisao" class="input-field" value="${escapeHtml(v.ultimaRevisao)}" />
              </div>
              <div>
                <label class="field-label">Próxima revisão</label>
                <input data-cv-idx="${idx}" data-cv-field="proximaRevisao" class="input-field" value="${escapeHtml(v.proximaRevisao)}" />
              </div>
              <div class="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-4 pt-1">
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" data-cv-idx="${idx}" data-cv-field="rastreador" ${v.rastreador ? 'checked' : ''} /> Rastreador</label>
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" data-cv-idx="${idx}" data-cv-field="bloqueador" ${v.bloqueador ? 'checked' : ''} /> Bloqueador</label>
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" data-cv-idx="${idx}" data-cv-field="cameraVeicular" ${v.cameraVeicular ? 'checked' : ''} /> Câmera veicular</label>
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" data-cv-idx="${idx}" data-cv-field="kitGnv" ${v.kitGnv ? 'checked' : ''} /> Kit GNV</label>
              </div>
            </div>
          </details>
        </div>
      `).join('')}
    </div>
  `;
}

function renderStep3Conditions(draft, totalAluguel) {
  const c = draft.condicoes;
  const diariaProp = calcDiariaProporcional(totalAluguel, c.periodicidade);
  const limite2x = diariaProp * 2;
  const diariaInformada = parseNumber(c.diariaPosNotificacao);
  const excede2x = diariaProp > 0 && diariaInformada > limite2x + 0.001;

  return `
    <div class="card p-5 sm:p-6 space-y-5">
      <h3 class="font-bold text-base">Condições Comerciais e Parâmetros</h3>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label class="field-label">Prazo da locação (meses)</label>
          <input id="c-prazoMeses" type="number" min="1" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.prazoMeses)}" />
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
          <input id="c-caucaoValor" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.caucaoValor)}" placeholder="1500,00" />
        </div>
        <div>
          <label class="field-label">Data pagamento caução</label>
          <input id="c-caucaoData" type="date" class="input-field tabular-nums" value="${escapeHtml(c.caucaoData)}" />
        </div>

        <div>
          <label class="field-label">Franquia de km/mês por veículo</label>
          <input id="c-franquiaKm" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.franquiaKm)}" ${c.kmLivre ? 'disabled' : ''} />
        </div>
        <div class="flex items-end pb-2">
          <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input id="c-kmLivre" type="checkbox" ${c.kmLivre ? 'checked' : ''} />
            <span>Quilometragem livre</span>
          </label>
        </div>
        <div>
          <label class="field-label">Km excedente (R$/km)</label>
          <input id="c-kmExcedente" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.kmExcedente)}" ${c.kmLivre ? 'disabled' : ''} />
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
          <input id="c-taxaAdm" type="number" step="0.5" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.taxaAdm)}" />
        </div>
        <div>
          <label class="field-label">Multa devolução antecipada (%)</label>
          <input id="c-multaAntecipada" type="number" step="1" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.multaAntecipada)}" />
        </div>
        <div>
          <label class="field-label">Diária pós-notificação (R$/veículo - Cl. 16.4)</label>
          <input id="c-diariaPosNotificacao" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.diariaPosNotificacao)}" placeholder="${diariaProp > 0 ? formatCurrencyBRL(limite2x) : '0,00'}" />
          <p id="diaria-alerta-msg" class="text-xs mt-1 tabular-nums" style="color: ${excede2x ? 'var(--danger)' : 'var(--text-muted)'};">
            ${diariaProp > 0
              ? `Diária proporcional: ${formatCurrencyBRL(diariaProp)} • Limite 2×: ${formatCurrencyBRL(limite2x)}${excede2x ? ' <strong>⚠ Excede o dobro da diária proporcional (Cl. 16.4)!</strong>' : ''}`
              : 'Adicione um veículo na Etapa 2 para calcular a diária proporcional.'}
          </p>
        </div>
        <div>
          <label class="field-label">Lavagem especial (R$)</label>
          <input id="c-lavagemEspecial" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.lavagemEspecial)}" />
        </div>
        <div>
          <label class="field-label">Cópia de chave (R$)</label>
          <input id="c-copiaChave" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.copiaChave)}" />
        </div>
        <div>
          <label class="field-label">Litro combustível faltante (R$)</label>
          <input id="c-litroCombustivel" inputmode="decimal" class="input-field tabular-nums" value="${escapeHtml(c.litroCombustivel)}" />
        </div>
        <div>
          <label class="field-label">Idade mínima condutor (Cl. 5.1)</label>
          <input id="c-idadeMinima" type="number" min="18" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.idadeMinima)}" />
        </div>
        <div>
          <label class="field-label">Tempo mín. CNH definitiva (anos - Cl. 5.1)</label>
          <input id="c-tempoCnhAnos" type="number" min="0" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.tempoCnhAnos)}" />
        </div>
        <div>
          <label class="field-label">Prazo manutenção (dias úteis - Cl. 7.7)</label>
          <input id="c-prazoManutencaoDias" type="number" min="0" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(c.prazoManutencaoDias)}" />
        </div>
      </div>
    </div>
  `;
}

function renderStep4Drivers(draft) {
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
            <div class="card-elevated p-3 space-y-2" data-chk-row="${groupKey}::${escapeHtml(label)}">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <span class="text-sm font-medium">${escapeHtml(label)}</span>
                <div class="grid grid-cols-4 gap-1.5 sm:w-80">
                  ${opts.map((o) => `
                    <button type="button" data-chk-group="${groupKey}" data-chk-item="${escapeHtml(label)}" data-chk-val="${o.val}"
                      class="seg-btn text-xs ${entry.status === o.val ? o.cls : ''}">${o.val}</button>
                  `).join('')}
                </div>
              </div>
              <input data-chk-obs-group="${groupKey}" data-chk-obs-item="${escapeHtml(label)}"
                class="input-field text-xs ${showObs ? '' : 'hidden'}" value="${escapeHtml(entry.obs || '')}"
                placeholder="Observação e nº da foto..." />
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function buildAvariasListHTML(avariasMapa) {
  if (!avariasMapa || avariasMapa.length === 0) {
    return `<p class="text-xs text-center" style="color: var(--text-muted);">Nenhuma avaria marcada no desenho.</p>`;
  }
  return `
    <div class="space-y-2">
      ${avariasMapa.map((av, idx) => `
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
          <div class="sm:col-span-3">
            <input data-avaria-idx="${idx}" data-avaria-field="descricao" class="input-field text-xs" value="${escapeHtml(av.descricao)}" placeholder="Descrição e tamanho" />
          </div>
          <div class="sm:col-span-2">
            <input data-avaria-idx="${idx}" data-avaria-field="foto" class="input-field text-xs" value="${escapeHtml(av.foto)}" placeholder="Foto nº" />
          </div>
          <div class="sm:col-span-1 flex justify-end">
            <button type="button" data-del-avaria="${idx}" class="btn btn-danger btn-sm p-1.5" aria-label="Remover avaria"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderStep5Inspection(draft, activeVehIdx, { veh, vist: v }, defaults) {
  const isEletricoOuHibrido = ['Híbrido', 'Elétrico'].includes(veh.combustivel);
  const fuelLevels = ['reserva', '1/4', '1/2', '3/4', 'cheio'];
  const vistoriadoresList = String(defaults?.vistoriadores || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return `
    <div class="space-y-5">
      ${draft.veiculos.length > 1 ? `
        <div class="card p-2 flex items-center gap-1 overflow-x-auto">
          ${draft.veiculos.map((cv, i) => `
            <button type="button" data-vist-veh-idx="${i}" class="nav-tab ${i === activeVehIdx ? 'active' : ''}">
              <i data-lucide="car" class="w-4 h-4"></i>
              <span>Veículo ${i + 1}: ${escapeHtml(cv.placa || cv.marcaModelo || 'Sem placa')}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <!-- Seção 1: Identificação -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">1. Identificação da Vistoria ${veh.placa ? `— ${escapeHtml(veh.placa)}` : ''}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
            <input data-v-field="responsavelVistoria" list="vistoriadores-datalist" class="input-field" value="${escapeHtml(v.responsavelVistoria)}" />
            ${vistoriadoresList.length ? `<datalist id="vistoriadores-datalist">${vistoriadoresList.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('')}</datalist>` : ''}
          </div>
          <div>
            <label class="field-label">Condutor vinculado</label>
            <select data-v-field="condutorUid" class="select-field">
              <option value="">Padrão (1º condutor)</option>
              ${(draft.condutores || []).map((d) => `<option value="${d.uid}" ${v.condutorUid === d.uid ? 'selected' : ''}>${escapeHtml(d.nome || 'Sem nome')}</option>`).join('')}
            </select>
          </div>
        </div>
      </section>

      <!-- Seção 2: Hodômetro, combustível e revisão -->
      <section class="card p-5 space-y-4">
        <h3 class="font-bold text-base">2. Quilometragem, Combustível e Revisão</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="field-label">Hodômetro (km)</label>
            <input data-v-field="hodometroKm" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(v.hodometroKm)}" />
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
              <input data-v-field="bateriaPct" type="number" min="0" max="100" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(v.bateriaPct)}" />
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
            <input data-v-field="ultimaRevisao" class="input-field" value="${escapeHtml(v.ultimaRevisao)}" />
          </div>
          <div>
            <label class="field-label">Próxima revisão (data ou km)</label>
            <input data-v-field="proximaRevisao" class="input-field" value="${escapeHtml(v.proximaRevisao)}" />
          </div>
          <div>
            <label class="field-label">Luzes de alerta no painel</label>
            <select data-v-field="luzesAlerta" class="select-field">
              <option value="nenhuma" ${v.luzesAlerta === 'nenhuma' ? 'selected' : ''}>Nenhuma</option>
              <option value="acesa(s)" ${v.luzesAlerta === 'acesa(s)' ? 'selected' : ''}>Acesa(s)</option>
            </select>
          </div>
          <div id="wrap-luzesAlertaDesc" class="${v.luzesAlerta === 'acesa(s)' ? '' : 'hidden'}">
            <label class="field-label">Quais luzes acesas?</label>
            <input data-v-field="luzesAlertaDesc" class="input-field" value="${escapeHtml(v.luzesAlertaDesc)}" />
          </div>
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
            const val = v.docsAcessorios[it.key] || '';
            return `
              <div class="card-elevated p-3 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium">${escapeHtml(it.label)}</span>
                  ${it.hasQty ? `<input id="v-tapetesQtd" inputmode="numeric" class="input-field w-14 py-1 px-2 text-xs tabular-nums ${val === 'Sim' ? '' : 'hidden'}" value="${escapeHtml(v.docsAcessorios.tapetesQtd || '')}" placeholder="Qtd" />` : ''}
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
            const isLow = String(p.sulco || '').trim() !== '' && sulcoNum <= 1.6;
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
                  <input data-tire-idx="${idx}" data-tire-field="sulco" inputmode="decimal" class="input-field text-xs tabular-nums" value="${escapeHtml(p.sulco)}" placeholder="Sulco (mm)" />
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
        <div id="wrap-vist-gnv" class="grid grid-cols-1 sm:grid-cols-2 gap-4 ${v.kitGnv === 'Sim' ? '' : 'hidden'}">
          <div>
            <label class="field-label">Inspeção (CSV) válida até</label>
            <input data-v-field="gnvCsvValidade" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvCsvValidade)}" />
          </div>
          <div>
            <label class="field-label">Reteste do cilindro até</label>
            <input data-v-field="gnvRetesteCilindro" type="date" class="input-field tabular-nums" value="${escapeHtml(v.gnvRetesteCilindro)}" />
          </div>
        </div>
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
            Toque rápido em qualquer ponto do desenho para adicionar um marcador numerado. Arraste o marcador para reposicionar (deslizar sobre o fundo rola a página normalmente).
            Códigos: <strong>R</strong> risco; <strong>A</strong> amassado; <strong>T</strong> trinca; <strong>Q</strong> quebrado; <strong>F</strong> falta; <strong>M</strong> mancha, rasgo ou queimadura.
          </p>
        </div>

        <div class="damage-svg-wrap">
          ${renderDamageMapSVG(v.avariasMapa, { interactive: true, svgId: 'damage-map-svg' })}
        </div>

        <div id="avarias-list-container"></div>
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
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <div>
            <label class="field-label">Total de fotos</label>
            <input data-v-field="totalFotos" inputmode="numeric" class="input-field tabular-nums" value="${escapeHtml(v.totalFotos)}" />
          </div>
          <div>
            <label class="field-label">Duração do vídeo</label>
            <input data-v-field="duracaoVideo" class="input-field" value="${escapeHtml(v.duracaoVideo)}" placeholder="Ex.: 2 min 15 s" />
          </div>
          <div>
            <label class="field-label">Local de armazenamento</label>
            <input data-v-field="localArmazenamento" class="input-field" value="${escapeHtml(v.localArmazenamento)}" placeholder="Ex.: Google Drive" />
          </div>
          <div>
            <label class="field-label">Enviado à Locatária por</label>
            <select data-v-field="enviadoPor" class="select-field">
              <option value="WhatsApp" ${v.enviadoPor === 'WhatsApp' ? 'selected' : ''}>WhatsApp</option>
              <option value="e-mail" ${v.enviadoPor === 'e-mail' ? 'selected' : ''}>E-mail</option>
            </select>
          </div>
          <div>
            <label class="field-label">Data e hora do envio</label>
            <input data-v-field="enviadoDataHora" type="datetime-local" class="input-field tabular-nums" value="${escapeHtml(v.enviadoDataHora)}" />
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
