// ============================================================================
// View: Prévia A4 & Impressão / PDF (@media print) — Schema v2 Multi-Vehicle
// ============================================================================
import { store } from '../store.js';
import {
  escapeHtml,
  formatCurrencyBRL,
  formatDateBR,
  formatDateExtensoParts,
  parseNumber,
  valorPorExtenso,
  refreshIcons
} from '../utils.js';
import {
  renderClausulasHTML,
  DECLARACAO_ANEXO_III,
  DECLARACAO_ANEXO_IIIA,
  DECLARACAO_ANEXO_IV,
  DECLARACAO_VISTORIA_12,
  VISTORIA_DOCS_ITEMS,
  VISTORIA_EXTERNA_ITEMS,
  VISTORIA_INTERIOR_ITEMS,
  VISTORIA_MECANICA_ITEMS,
  VISTORIA_MIDIA_ITEMS
} from '../templates/contrato-texto.js';
import { renderDamageMapSVG } from '../components/damage-map.js';

export function renderPrintPreviewView(container, contractId, initialScope = 'completo', { onBack, onScopeChange }) {
  const contract = store.getContract(contractId);
  const { company } = store.getState();

  if (!contract) {
    container.innerHTML = `<div class="card p-6">Contrato não encontrado.</div>`;
    return;
  }

  let scope = initialScope;

  const render = () => {
    const scopes = [
      { id: 'completo', label: 'Pacote Completo' },
      { id: 'contrato', label: 'Só Contrato (Cl. 1–23)' },
      { id: 'anexo1', label: 'Só Anexo I' },
      { id: 'vistoria', label: 'Só Ficha de Vistoria' },
      { id: 'anexo3a', label: 'Só Anexo III-A' },
      { id: 'anexo4', label: 'Só Anexo IV (Devolução)' }
    ];

    container.innerHTML = `
      <div class="space-y-4">
        <div class="card p-4 space-y-3 no-print">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button id="btn-print-back" class="btn btn-secondary btn-sm"><i data-lucide="arrow-left" class="w-4 h-4"></i> Voltar</button>
              <div class="flex flex-wrap gap-1">
                ${scopes.map((s) => `
                  <button data-scope="${s.id}" class="btn btn-sm ${scope === s.id ? 'btn-primary' : 'btn-secondary'}">${s.label}</button>
                `).join('')}
              </div>
            </div>
            <button id="btn-do-print" class="btn btn-primary w-full lg:w-auto">
              <i data-lucide="printer" class="w-4 h-4"></i> Imprimir / Salvar PDF (A4)
            </button>
          </div>
          <p class="text-xs" style="color: var(--text-muted);">
            <strong>Dica para iPhone (iOS):</strong> ao tocar em <em>Imprimir / Salvar PDF</em>, na tela de impressão do iOS toque no ícone de <strong>Compartilhar</strong> (ou faça zoom com dois dedos na miniatura) para salvar em <em>Arquivos</em> ou enviar o PDF no WhatsApp.
          </p>
        </div>

        <div id="print-document" class="print-sheet">
          ${buildDocumentHTML(contract, company, scope)}
        </div>
      </div>
    `;

    refreshIcons();

    container.querySelector('#btn-print-back')?.addEventListener('click', () => onBack?.());
    container.querySelector('#btn-do-print')?.addEventListener('click', () => window.print());
    container.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        scope = btn.dataset.scope;
        onScopeChange?.(scope);
        render();
      });
    });
  };

  render();
}

function chk(cond) {
  return cond ? '(X)' : '( )';
}

function renderSafeLogo(comp) {
  const logo = comp?.logoBase64;
  if (typeof logo === 'string' && logo.startsWith('data:image/')) {
    return `<div style="text-align:center;margin-bottom:8pt;"><img src="${logo}" alt="Logo da Locadora" style="max-height:48pt;margin:0 auto;" /></div>`;
  }
  return '';
}

function formatVencimentoText(cond) {
  const dia = escapeHtml(cond.diaVencimento || '____');
  const mod = `${chk(cond.tipoVencimento === 'antecipado')} antecipado ${chk(cond.tipoVencimento === 'vencido')} vencido`;
  if (cond.periodicidade === 'semana') return `Toda ${dia} ${mod}`;
  if (cond.periodicidade === 'dia') return `${cond.diaVencimento ? `Diariamente (${dia})` : 'Diariamente'} ${mod}`;
  return `Todo dia ${dia} ${mod}`;
}

function formatDateTimeBR(val) {
  if (!val) return '—';
  if (val.includes('T')) {
    const [d, t] = val.split('T');
    return `${formatDateBR(d)} ${t}`;
  }
  return val;
}

function buildDocumentHTML(c, company, scope) {
  const parts = [];
  const showAll = scope === 'completo';

  if (showAll || scope === 'contrato') {
    parts.push(renderContratoPrincipal(c, company));
  }
  if (showAll || scope === 'anexo1') {
    parts.push(renderAnexoI(c, parts.length > 0));
  }
  if (showAll) {
    parts.push(renderAnexoIIAll(c, true));
    parts.push(renderAnexoIII(c, true));
  }
  if (showAll || scope === 'anexo3a') {
    parts.push(renderAnexoIIIA(c, parts.length > 0));
  }
  if (showAll || scope === 'vistoria') {
    parts.push(renderFichasVistoriaAll(c, company, parts.length > 0));
  }
  if (showAll || scope === 'anexo4') {
    parts.push(renderAnexoIVAll(c, parts.length > 0));
  }

  return parts.join('');
}

function renderContratoPrincipal(c, comp) {
  const l = c.locataria || {};
  const f = c.fiador || {};
  const cond = c.condicoes || {};
  const totalAluguel = (c.veiculos || []).reduce((acc, v) => acc + parseNumber(v.aluguel), 0);
  const dt = formatDateExtensoParts(c.dataAssinatura);
  const showConjuge = c.temFiador && ((f.estadoCivil === 'Casado(a)' && f.regimeBens !== 'Separação absoluta') || f.uniaoEstavel);
  const isFisica = c.tipoAssinatura === 'Física';
  const fiadorDoc = [f.cpf ? `CPF ${f.cpf}` : '', f.rg ? `RG ${f.rg}` : ''].filter(Boolean).join(' • ') || f.cpfRg || '—';

  const titularLine = [
    comp.titularNome,
    comp.titularNacionalidade ? `nacionalidade ${comp.titularNacionalidade}` : '',
    comp.titularEstadoCivil ? `estado civil ${comp.titularEstadoCivil}` : '',
    comp.titularRg ? `RG nº ${comp.titularRg}` : '',
    comp.titularCpf ? `CPF nº ${comp.titularCpf}` : ''
  ].filter(Boolean).join(', ');

  const contaLine = [
    comp.banco ? `Banco ${comp.banco}` : '',
    comp.agencia ? `agência ${comp.agencia}` : '',
    comp.conta ? `conta ${comp.conta}` : '',
    comp.chavePix ? `chave Pix ${comp.chavePix}` : '',
    comp.titularConta ? `titular ${comp.titularConta}` : ''
  ].filter(Boolean).join(', ');

  return `
    <div>
      ${renderSafeLogo(comp)}
      <h1>CONTRATO DE LOCAÇÃO DE VEÍCULOS AUTOMOTORES SEM CONDUTOR</h1>
      <p style="text-align:center;margin-bottom:10pt;">Contrato nº <strong>${escapeHtml(c.numero || '____/____')}</strong></p>

      <h2>Quadro-resumo</h2>
      <h3>Locadora</h3>
      <table class="doc-table">
        <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
        <tr><td class="label-col">Nome empresarial</td><td>${escapeHtml(comp.nomeEmpresarial || '—')}</td></tr>
        <tr><td class="label-col">Natureza jurídica</td><td>${escapeHtml(comp.naturezaJuridica || '—')}</td></tr>
        <tr><td class="label-col">CNPJ</td><td>${escapeHtml(comp.cnpj || '—')}</td></tr>
        <tr><td class="label-col">Titular</td><td>${escapeHtml(titularLine || '—')}</td></tr>
        <tr><td class="label-col">Endereço</td><td>${escapeHtml(comp.endereco || '—')}</td></tr>
        <tr><td class="label-col">E-mail e telefone</td><td class="break-anywhere">${escapeHtml([comp.email, comp.telefone].filter(Boolean).join(' • ') || '—')}</td></tr>
        <tr><td class="label-col">WhatsApp para comunicações</td><td>${escapeHtml(comp.whatsapp || '—')}</td></tr>
        <tr><td class="label-col">Conta para pagamento</td><td class="break-anywhere">${escapeHtml(contaLine || '—')}</td></tr>
      </table>

      <h3>Locatária(o)</h3>
      <table class="doc-table">
        <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
        <tr><td class="label-col">Nome ou razão social</td><td>${escapeHtml(l.nome || '—')}</td></tr>
        <tr><td class="label-col">CPF ou CNPJ</td><td>${escapeHtml(l.cpfCnpj || '—')}</td></tr>
        <tr><td class="label-col">RG ou inscrição estadual</td><td>${escapeHtml(l.rgIe || '—')}</td></tr>
        ${l.tipo === 'PF' ? `<tr><td class="label-col">Estado civil e profissão</td><td>${escapeHtml(l.estadoCivilProfissao || '—')}</td></tr>` : ''}
        <tr><td class="label-col">Endereço</td><td>${escapeHtml(l.endereco || '—')}</td></tr>
        ${l.tipo === 'PJ' ? `<tr><td class="label-col">Representante legal</td><td>Nome ${escapeHtml(l.repNome || '—')}, CPF ${escapeHtml(l.repCpf || '—')}, cargo ${escapeHtml(l.repCargo || '—')}</td></tr>` : ''}
        <tr><td class="label-col">E-mail</td><td class="break-anywhere">${escapeHtml(l.email || '—')}</td></tr>
        <tr><td class="label-col">Telefone e WhatsApp</td><td>${escapeHtml(l.telefoneWhatsapp || '—')}</td></tr>
      </table>

      ${c.temFiador ? `
        <h3>Fiador(a) e devedor(a) solidário(a)</h3>
        <table class="doc-table">
          <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
          <tr><td class="label-col">Nome</td><td>${escapeHtml(f.nome || '—')}</td></tr>
          <tr><td class="label-col">CPF e RG</td><td>${escapeHtml(fiadorDoc)}</td></tr>
          <tr><td class="label-col">Estado civil e regime de bens</td><td>${escapeHtml([f.estadoCivil, f.regimeBens, f.uniaoEstavel ? 'União estável' : ''].filter(Boolean).join(' — '))}</td></tr>
          <tr><td class="label-col">Endereço, e-mail e WhatsApp</td><td class="break-anywhere">${escapeHtml(f.enderecoEmailWhatsapp || '—')}</td></tr>
          ${showConjuge ? `<tr><td class="label-col">Cônjuge ou companheiro(a)</td><td>${escapeHtml(f.conjugeNome || '—')} — CPF: ${escapeHtml(f.conjugeCpf || '—')}</td></tr>` : ''}
        </table>
      ` : ''}

      <h3>Condições comerciais</h3>
      <table class="doc-table">
        <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
        <tr><td class="label-col">Prazo da locação</td><td>${escapeHtml(cond.prazoMeses || '____')} meses por veículo, contados da assinatura do termo de entrega (início previsto: ${formatDateBR(cond.dataInicio)})</td></tr>
        <tr><td class="label-col">Aluguel periódico (total dos veículos)</td><td><strong>${formatCurrencyBRL(totalAluguel)}</strong> (${escapeHtml(valorPorExtenso(totalAluguel))}) por ${chk(cond.periodicidade === 'dia')} dia ${chk(cond.periodicidade === 'semana')} semana ${chk(cond.periodicidade === 'mês')} mês</td></tr>
        <tr><td class="label-col">Vencimento</td><td>${formatVencimentoText(cond)}</td></tr>
        <tr><td class="label-col">Forma de pagamento</td><td>${chk(cond.formaPagamento === 'Pix')} Pix ${chk(cond.formaPagamento === 'boleto')} boleto ${chk(cond.formaPagamento === 'transferência')} transferência ${chk(cond.formaPagamento === 'cartão')} cartão</td></tr>
        <tr><td class="label-col">Caução</td><td>${cond.caucaoValor ? formatCurrencyBRL(cond.caucaoValor) : 'R$ _______'}, paga em ${formatDateBR(cond.caucaoData)}</td></tr>
        <tr><td class="label-col">Franquia de quilometragem</td><td>${cond.kmLivre ? '(X) quilometragem livre' : `${escapeHtml(cond.franquiaKm || '____')} km por mês e por veículo ( ) quilometragem livre`}</td></tr>
        <tr><td class="label-col">Quilômetro excedente</td><td>${cond.kmLivre ? 'N/A' : `${formatCurrencyBRL(cond.kmExcedente)} por km`}</td></tr>
        <tr><td class="label-col">Seguro ou proteção</td><td>${chk(cond.responsavelSeguro === 'Locadora')} contratado pela Locadora ${chk(cond.responsavelSeguro === 'Locatária')} contratado pela Locatária, conforme Anexo I</td></tr>
        <tr><td class="label-col">Destinação do veículo</td><td>${escapeHtml(cond.destinacao || '—')}</td></tr>
        <tr><td class="label-col">Atividade e plataformas utilizadas</td><td>${escapeHtml(cond.atividadePlataformas || '—')}</td></tr>
        <tr><td class="label-col">Área de circulação</td><td>${chk(cond.areaCirculacao === 'Estado de São Paulo')} Estado de São Paulo ${chk(cond.areaCirculacao === 'Território Nacional')} território nacional</td></tr>
        <tr><td class="label-col">Taxa de administração sobre reembolsos</td><td>${escapeHtml(cond.taxaAdm ?? 15)}%</td></tr>
        <tr><td class="label-col">Multa por devolução antecipada</td><td>${escapeHtml(cond.multaAntecipada ?? 30)}% dos aluguéis vincendos</td></tr>
        <tr><td class="label-col">Diária após notificação para devolução (cláusula 16.4)</td><td>${cond.diariaPosNotificacao ? formatCurrencyBRL(cond.diariaPosNotificacao) : 'R$ _______'} por veículo (até o dobro da diária proporcional)</td></tr>
        <tr><td class="label-col">Lavagem especial, cópia de chave e litro de combustível faltante</td><td>${formatCurrencyBRL(cond.lavagemEspecial)} | ${formatCurrencyBRL(cond.copiaChave)} | ${formatCurrencyBRL(cond.litroCombustivel)}</td></tr>
      </table>

      ${renderClausulasHTML({
        idadeMinima: cond.idadeMinima,
        tempoCnhAnos: cond.tempoCnhAnos,
        prazoManutencaoDias: cond.prazoManutencaoDias,
        municipioDevolucao: c.cidadeUf || '________________',
        foro: c.foro || c.cidadeUf || '________________'
      })}

      <div class="avoid-break" style="margin-top:12pt;">
        <p>E, por estarem de acordo, assinam este instrumento ${isFisica ? `em ${escapeHtml(c.numVias || 2)} vias de igual teor, na presença das testemunhas abaixo.` : 'eletronicamente (cláusula 22.8, dispensadas as testemunhas).'}</p>
        <p>${escapeHtml(c.cidadeUf || '________________')}, ${dt.dia} de ${dt.mes} de ${dt.ano}.</p>

        <div class="sig-grid">
          <div class="sig-box">
            <strong>Locadora: ${escapeHtml(comp.nomeEmpresarial || '________________')}</strong><br/>
            CNPJ: ${escapeHtml(comp.cnpj || '________________')}
          </div>
          <div class="sig-box">
            <strong>Locatária(o)</strong><br/>
            Nome: ${escapeHtml(l.nome || '________________')}<br/>
            CPF/CNPJ: ${escapeHtml(l.cpfCnpj || '________________')}
          </div>
          ${c.temFiador ? `
            <div class="sig-box">
              <strong>Fiador(a) e devedor(a) solidário(a)</strong><br/>
              Nome: ${escapeHtml(f.nome || '________________')}<br/>
              ${escapeHtml(fiadorDoc)}
            </div>
          ` : ''}
          ${showConjuge ? `
            <div class="sig-box">
              <strong>Cônjuge ou companheiro(a) do fiador (outorga ou anuência)</strong><br/>
              Nome: ${escapeHtml(f.conjugeNome || '________________')}<br/>
              CPF: ${escapeHtml(f.conjugeCpf || '________________')}
            </div>
          ` : ''}
          ${isFisica ? `
            <div class="sig-box"><strong>Testemunha 1</strong><br/>Nome e CPF:</div>
            <div class="sig-box"><strong>Testemunha 2</strong><br/>Nome e CPF:</div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderAnexoI(c, pageBreakFirst) {
  const veiculos = c.veiculos?.length ? c.veiculos : [{}];
  return veiculos.map((v, idx) => `
    <div class="${(idx > 0 || pageBreakFirst) ? 'page-break' : ''}">
      <h2>${idx === 0 ? 'Anexo I: identificação dos veículos e condições específicas' : `Anexo I (continuação): veículo ${idx + 1}`}</h2>
      <p>Contrato nº <strong>${escapeHtml(c.numero || '____/____')}</strong> — Uma folha para cada veículo.</p>
      <table class="doc-table">
        <colgroup><col style="width:32%;"><col style="width:68%;"></colgroup>
        <tr><th colspan="2">Veículo ${idx + 1}</th></tr>
        <tr><td class="label-col">Marca, modelo e versão</td><td>${escapeHtml(v.marcaModelo || '—')}</td></tr>
        <tr><td class="label-col">Ano de fabricação e modelo</td><td>${escapeHtml(v.anoFabMod || '—')}</td></tr>
        <tr><td class="label-col">Cor e combustível</td><td>${escapeHtml([v.cor, v.combustivel].filter(Boolean).join(' / ') || '—')}</td></tr>
        <tr><td class="label-col">Placa</td><td>${escapeHtml(v.placa || '—')}</td></tr>
        <tr><td class="label-col">Renavam</td><td>${escapeHtml(v.renavam || '—')}</td></tr>
        <tr><td class="label-col">Chassi</td><td class="break-anywhere">${escapeHtml(v.chassi || '—')}</td></tr>
        <tr><td class="label-col">Proprietário registral</td><td>${escapeHtml([v.proprietarioNome, v.proprietarioDoc].filter(Boolean).join(' — ') || '—')}</td></tr>
        <tr><td class="label-col">Quilometragem na entrega</td><td>${escapeHtml(v.kmEntrega ? `${v.kmEntrega} km` : '—')}</td></tr>
        <tr><td class="label-col">Valor de mercado (FIPE, código e mês)</td><td>${v.fipeValor ? formatCurrencyBRL(v.fipeValor) : '—'} ${escapeHtml(v.fipeCodigoMes ? `(${v.fipeCodigoMes})` : '')}</td></tr>
        <tr><td class="label-col">Aluguel do veículo (R$)</td><td>${v.aluguel ? formatCurrencyBRL(v.aluguel) : '—'}</td></tr>
        <tr><td class="label-col">Franquia de km e valor excedente</td><td>${c.condicoes?.kmLivre ? 'Quilometragem livre' : `${escapeHtml(v.franquiaKm || c.condicoes?.franquiaKm || '—')} km • Exc.: ${formatCurrencyBRL(v.kmExcedente || c.condicoes?.kmExcedente)}/km`}</td></tr>
        <tr><td class="label-col">Seguradora ou associação e apólice</td><td>${escapeHtml([v.seguradora, v.apolice ? `Apólice ${v.apolice}` : ''].filter(Boolean).join(' — ') || '—')}</td></tr>
        <tr><td class="label-col">Natureza da cobertura</td><td>${chk(v.naturezaCobertura !== 'Proteção associativa')} seguro ${chk(v.naturezaCobertura === 'Proteção associativa')} proteção associativa, que não se confunde automaticamente com seguro</td></tr>
        <tr><td class="label-col">Coberturas e limites para terceiros</td><td>${escapeHtml(v.coberturasTerceiros || '—')}</td></tr>
        <tr><td class="label-col">APP (seguradora, limite e quem custeia)</td><td>${escapeHtml(v.appInfo || '—')}</td></tr>
        <tr><td class="label-col">Participação obrigatória (R$)</td><td>${v.participacaoObrigatoria ? formatCurrencyBRL(v.participacaoObrigatoria) : '—'}</td></tr>
        <tr><td class="label-col">Rastreador e bloqueador</td><td>Rastreador: ${v.rastreador ? 'Sim' : 'Não'} • Bloqueador: ${v.bloqueador ? 'Sim' : 'Não'}</td></tr>
        <tr><td class="label-col">Veículo substituto</td><td>${escapeHtml(v.veiculoSubstituto || '—')}</td></tr>
        <tr><td class="label-col">Observações</td><td>${escapeHtml(v.observacoes || '—')}</td></tr>
      </table>
      <p>Os signatários aprovam os dados e condições deste quadro.</p>
      <div class="sig-grid avoid-break">
        <div class="sig-box"><strong>Locadora</strong></div>
        <div class="sig-box"><strong>Locatária(o)</strong></div>
        ${c.temFiador ? '<div class="sig-box"><strong>Fiador(a)</strong></div>' : ''}
      </div>
    </div>
  `).join('');
}

function renderAnexoIIAll(c, pageBreakFirst) {
  const veiculos = c.veiculos?.length ? c.veiculos : [{ uid: 'default' }];
  return veiculos.map((v, idx) => {
    const vist = c.vistorias?.[v.uid || 'default'] || {};
    return `
      <div class="${(idx > 0 || pageBreakFirst) ? 'page-break' : ''}">
        <h2>Anexo II: termo de entrega e vistoria (resumo)${veiculos.length > 1 ? ` — Veículo ${idx + 1}` : ''}</h2>
        <table class="doc-table">
          <colgroup><col style="width:32%;"><col style="width:68%;"></colgroup>
          <tr><td class="label-col">Contrato nº</td><td>${escapeHtml(c.numero || '____/____')}</td></tr>
          <tr><td class="label-col">Veículo e placa</td><td>${escapeHtml([v.marcaModelo, v.placa].filter(Boolean).join(' — ') || '—')}</td></tr>
          <tr><td class="label-col">Data e hora da entrega</td><td>${formatDateBR(vist.dataVistoria)} às ${escapeHtml(vist.horaVistoria || '__:__')}</td></tr>
          <tr><td class="label-col">Local</td><td>${escapeHtml(vist.localVistoria || '—')}</td></tr>
          <tr><td class="label-col">Quilometragem</td><td>${escapeHtml(vist.hodometroKm || v.kmEntrega || '—')} km</td></tr>
          <tr><td class="label-col">Combustível</td><td>${['reserva', '1/4', '1/2', '3/4', 'cheio'].map((fl) => `${chk(vist.combustivel === fl)} ${fl}`).join(' ')}</td></tr>
          <tr><td class="label-col">Fotografias ou vídeo</td><td>${escapeHtml([vist.totalFotos ? `${vist.totalFotos} fotos` : '', vist.duracaoVideo ? `Vídeo: ${vist.duracaoVideo}` : ''].filter(Boolean).join(' • ') || 'Conforme Ficha de Vistoria detalhada')}</td></tr>
          <tr><td class="label-col">Ressalvas</td><td>${escapeHtml([vist.ressalvaLocadora, vist.ressalvaLocataria].filter(Boolean).join(' | ') || 'Sem ressalvas')}</td></tr>
        </table>
        <p>A Locatária declara ter conferido o veículo e recebê-lo no estado acima descrito, detalhado na Ficha de Vistoria anexa.</p>
        <div class="sig-grid avoid-break">
          <div class="sig-box"><strong>Locadora</strong></div>
          <div class="sig-box"><strong>Locatária(o) ou condutor autorizado</strong></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderAnexoIII(c, pageBreak) {
  const condutores = c.condutores?.length ? c.condutores : [{}];
  const dt = formatDateExtensoParts(c.dataAssinatura);
  return `
    <div class="${pageBreak ? 'page-break' : ''}">
      <h2>Anexo III: condutores autorizados e termo de responsabilidade</h2>
      <p>Contrato nº <strong>${escapeHtml(c.numero || '____/____')}</strong>.</p>
      <table class="doc-table">
        <colgroup><col style="width:28%;"><col style="width:18%;"><col style="width:28%;"><col style="width:26%;"></colgroup>
        <tr><th>Nome completo</th><th>CPF</th><th>CNH, categoria e validade</th><th>Assinatura</th></tr>
        ${condutores.map((d) => `
          <tr>
            <td>${escapeHtml(d.nome || '')}</td>
            <td>${escapeHtml(d.cpf || '')}</td>
            <td>${escapeHtml([d.cnh, d.categoria ? `Cat. ${d.categoria}` : '', d.validade ? `Val. ${formatDateBR(d.validade)}` : ''].filter(Boolean).join(' • '))}</td>
            <td style="height:36pt;"></td>
          </tr>
        `).join('')}
      </table>
      <p>${DECLARACAO_ANEXO_III}</p>
      <p>${escapeHtml(c.cidadeUf || '________________')}, ${dt.dia} de ${dt.mes} de ${dt.ano}.</p>
      <div class="sig-grid avoid-break">
        <div class="sig-box"><strong>Locadora</strong></div>
        <div class="sig-box"><strong>Locatária(o)</strong></div>
      </div>
    </div>
  `;
}

function renderAnexoIIIA(c, pageBreakFirst) {
  const condutores = c.condutores?.length ? c.condutores : [{}];
  const veiculos = c.veiculos?.length ? c.veiculos : [{}];
  const pairs = [];
  condutores.forEach((d) => veiculos.forEach((v) => pairs.push({ d, v })));

  return pairs.map(({ d, v }, idx) => `
    <div class="${(idx > 0 || pageBreakFirst) ? 'page-break' : ''}">
      <h2>Anexo III-A: responsabilidade por infrações de trânsito</h2>
      <p>Preencher um termo para cada condutor e veículo, antes da entrega. Contrato nº <strong>${escapeHtml(c.numero || '____/____')}</strong>.</p>
      <table class="doc-table">
        <colgroup><col style="width:32%;"><col style="width:68%;"></colgroup>
        <tr><td class="label-col">Veículo (marca e modelo)</td><td>${escapeHtml(v.marcaModelo || '—')}</td></tr>
        <tr><td class="label-col">Placa e Renavam</td><td>${escapeHtml([v.placa, v.renavam ? `Renavam ${v.renavam}` : ''].filter(Boolean).join(' — ') || '—')}</td></tr>
        <tr><td class="label-col">Proprietário registral e CPF ou CNPJ</td><td>${escapeHtml([v.proprietarioNome, v.proprietarioDoc].filter(Boolean).join(' — ') || '—')}</td></tr>
        <tr><td class="label-col">Condutor e CPF</td><td>${escapeHtml([d.nome, d.cpf].filter(Boolean).join(' — ') || '—')}</td></tr>
        <tr><td class="label-col">CNH nº, categoria e validade</td><td>${escapeHtml([d.cnh, d.categoria ? `Cat. ${d.categoria}` : '', d.validade ? `Val. ${formatDateBR(d.validade)}` : ''].filter(Boolean).join(' • ') || '—')}</td></tr>
        <tr><td class="label-col">Início da posse</td><td>${formatDateBR(d.inicioPosseData)} às ${escapeHtml(d.inicioPosseHora || '__:__')}</td></tr>
        <tr><td class="label-col">Fim da posse</td><td>___/___/_____ às ___:___, ou até a devolução registrada em termo assinado pelo condutor</td></tr>
      </table>
      <p>${DECLARACAO_ANEXO_IIIA}</p>
      <div class="sig-grid avoid-break">
        <div class="sig-box"><strong>Condutor</strong><br/>${escapeHtml(d.nome || '')}</div>
        <div class="sig-box"><strong>Locatária(o)</strong><br/>${escapeHtml(c.locataria?.nome || '')}</div>
        <div class="sig-box"><strong>Locadora</strong></div>
      </div>
    </div>
  `).join('');
}

function renderFichasVistoriaAll(c, comp, pageBreakFirst) {
  const veiculos = c.veiculos?.length ? c.veiculos : [{ uid: 'default' }];
  return veiculos.map((v, idx) => {
    const vist = c.vistorias?.[v.uid || 'default'] || {};
    const d = (c.condutores || []).find((x) => x.uid === vist.condutorUid) || c.condutores?.[0] || {};
    return renderSingleFichaVistoria(c, comp, v, vist, d, idx > 0 || pageBreakFirst, idx);
  }).join('');
}

function renderSingleFichaVistoria(c, comp, v, vist, d, pageBreak, vIdx) {
  const dt = formatDateExtensoParts(vist.dataVistoria);
  const isEletricoOuHibrido = ['Híbrido', 'Elétrico'].includes(v.combustivel);
  const isFisica = c.tipoAssinatura === 'Física';
  const halfDocs = Math.ceil(VISTORIA_DOCS_ITEMS.length / 2);

  const renderStatusRows = (items, mapObj) =>
    items.map((label) => {
      const e = mapObj?.[label] || {};
      return `
        <tr>
          <td>${escapeHtml(label)}</td>
          <td style="text-align:center;">${chk(e.status === 'Bom')}</td>
          <td style="text-align:center;">${chk(e.status === 'Regular')}</td>
          <td style="text-align:center;">${chk(e.status === 'Avariado')}</td>
          <td style="text-align:center;">${chk(e.status === 'N/A')}</td>
          <td>${escapeHtml(e.obs || '')}</td>
        </tr>
      `;
    }).join('');

  return `
    <div class="${pageBreak ? 'page-break' : ''}">
      ${renderSafeLogo(comp)}
      <h1>Ficha de vistoria para entrega de veículo${(c.veiculos?.length || 0) > 1 ? ` — Veículo ${vIdx + 1}` : ''}</h1>
      <p>Locadora: <strong>${escapeHtml(comp.nomeEmpresarial || '________________')}</strong>, CNPJ ${escapeHtml(comp.cnpj || '________________')}. Esta ficha detalha o termo de entrega do Anexo II e integra o contrato de locação nº <strong>${escapeHtml(c.numero || '____/____')}</strong> (cláusula 4).</p>

      <h3>1. Identificação</h3>
      <table class="doc-table">
        <colgroup><col style="width:18%;"><col style="width:32%;"><col style="width:18%;"><col style="width:32%;"></colgroup>
        <tr><td class="label-col">Locatária(o)</td><td colspan="3">${escapeHtml(c.locataria?.nome || '—')}</td></tr>
        <tr><td class="label-col">CPF ou CNPJ</td><td>${escapeHtml(c.locataria?.cpfCnpj || '—')}</td><td class="label-col">Telefone</td><td>${escapeHtml(c.locataria?.telefoneWhatsapp || '—')}</td></tr>
        <tr><td class="label-col">Condutor</td><td colspan="3">${escapeHtml(d.nome || '—')}</td></tr>
        <tr><td class="label-col">CPF</td><td>${escapeHtml(d.cpf || '—')}</td><td class="label-col">CNH nº</td><td>${escapeHtml(d.cnh || '—')}</td></tr>
        <tr><td class="label-col">Categoria</td><td>${escapeHtml(d.categoria || '—')}</td><td class="label-col">Validade</td><td>${formatDateBR(d.validade)}</td></tr>
        <tr><td class="label-col">EAR na CNH</td><td>${chk(d.ear)} sim ${chk(!d.ear)} não</td><td class="label-col">Plataforma</td><td>${escapeHtml(d.plataforma || '—')}</td></tr>
        <tr><td class="label-col">Marca, modelo</td><td colspan="3">${escapeHtml(v.marcaModelo || '—')}</td></tr>
        <tr><td class="label-col">Placa</td><td>${escapeHtml(v.placa || '—')}</td><td class="label-col">Renavam</td><td>${escapeHtml(v.renavam || '—')}</td></tr>
        <tr><td class="label-col">Chassi</td><td class="break-anywhere">${escapeHtml(v.chassi || '—')}</td><td class="label-col">Cor / Comb.</td><td>${escapeHtml([v.cor, v.combustivel].filter(Boolean).join(' / ') || '—')}</td></tr>
        <tr><td class="label-col">Data e hora</td><td>${formatDateBR(vist.dataVistoria)} às ${escapeHtml(vist.horaVistoria || '__:__')}</td><td class="label-col">Local</td><td>${escapeHtml(vist.localVistoria || '—')}</td></tr>
        <tr><td class="label-col">Vistoriador</td><td colspan="3">${escapeHtml(vist.responsavelVistoria || '—')}</td></tr>
      </table>

      <h3>2. Quilometragem, combustível e revisão</h3>
      <table class="doc-table">
        <colgroup><col style="width:18%;"><col style="width:32%;"><col style="width:18%;"><col style="width:32%;"></colgroup>
        <tr><td class="label-col">Hodômetro (km)</td><td>${escapeHtml(vist.hodometroKm || v.kmEntrega || '—')}</td><td class="label-col">Foto nº</td><td>${escapeHtml(vist.hodometroFoto || '—')}</td></tr>
        <tr><td class="label-col">Combustível</td><td colspan="3">${['reserva', '1/4', '1/2', '3/4', 'cheio'].map((fl) => `${chk(vist.combustivel === fl)} ${fl}`).join(' ')}</td></tr>
        ${isEletricoOuHibrido ? `
          <tr><td class="label-col">Carga bateria</td><td>${escapeHtml(vist.bateriaPct || '___')} %</td><td class="label-col">Cabo recarga</td><td>${escapeHtml(vist.caboRecarga || 'N/A')}</td></tr>
        ` : ''}
        <tr><td class="label-col">Última revisão</td><td>${escapeHtml(vist.ultimaRevisao || '—')}</td><td class="label-col">Próxima revisão</td><td>${escapeHtml(vist.proximaRevisao || '—')}</td></tr>
        <tr><td class="label-col">Luzes de alerta</td><td colspan="3">${chk(vist.luzesAlerta === 'nenhuma')} nenhuma ${chk(vist.luzesAlerta === 'acesa(s)')} acesa(s): ${escapeHtml(vist.luzesAlertaDesc || '')}</td></tr>
      </table>

      <h3>3. Documentos, chaves e acessórios</h3>
      <table class="doc-table">
        <colgroup>
          <col style="width:38%;"><col style="width:6%;"><col style="width:6%;">
          <col style="width:38%;"><col style="width:6%;"><col style="width:6%;">
        </colgroup>
        <tr><th>Item</th><th style="text-align:center;">Sim</th><th style="text-align:center;">Não</th><th>Item</th><th style="text-align:center;">Sim</th><th style="text-align:center;">Não</th></tr>
        ${Array.from({ length: halfDocs }).map((_, i) => {
          const a = VISTORIA_DOCS_ITEMS[i];
          const b = VISTORIA_DOCS_ITEMS[i + halfDocs];
          const va = a ? vist.docsAcessorios?.[a.key] : '';
          const vb = b ? vist.docsAcessorios?.[b.key] : '';
          return `
            <tr>
              <td>${a ? escapeHtml(a.label) : ''}</td>
              <td style="text-align:center;">${a ? chk(va === 'Sim') : ''}</td>
              <td style="text-align:center;">${a ? chk(va === 'Não') : ''}</td>
              <td>${b ? `${escapeHtml(b.label)}${b.hasQty && vb === 'Sim' ? ` (qtd: ${escapeHtml(vist.docsAcessorios?.tapetesQtd || '__')})` : ''}` : ''}</td>
              <td style="text-align:center;">${b ? chk(vb === 'Sim') : ''}</td>
              <td style="text-align:center;">${b ? chk(vb === 'Não') : ''}</td>
            </tr>
          `;
        }).join('')}
      </table>

      <h3>4. Parte externa</h3>
      <table class="doc-table">
        <colgroup><col style="width:36%;"><col style="width:6%;"><col style="width:6%;"><col style="width:8%;"><col style="width:6%;"><col style="width:38%;"></colgroup>
        <tr><th>Item</th><th style="text-align:center;">Bom</th><th style="text-align:center;">Reg.</th><th style="text-align:center;">Avar.</th><th style="text-align:center;">N/A</th><th>Observação e foto nº</th></tr>
        ${renderStatusRows(VISTORIA_EXTERNA_ITEMS, vist.externa)}
      </table>

      <h3>5. Pneus e rodas</h3>
      <table class="doc-table">
        <colgroup><col style="width:20%;"><col style="width:16%;"><col style="width:18%;"><col style="width:14%;"><col style="width:16%;"><col style="width:16%;"></colgroup>
        <tr><th>Posição</th><th>Marca</th><th>Medida</th><th>Sulco (mm)</th><th>Estado</th><th>Roda/calota</th></tr>
        ${(vist.pneus || []).map((p) => {
          const sulcoNum = parseNumber(p.sulco);
          const isLow = String(p.sulco || '').trim() !== '' && sulcoNum <= 1.6;
          return `
            <tr>
              <td>${escapeHtml(p.pos)}</td>
              <td>${escapeHtml(p.marca || '')}</td>
              <td>${escapeHtml(p.medida || '')}</td>
              <td class="${isLow ? 'twi-danger' : ''}">${escapeHtml(p.sulco || '')}${isLow ? ' (TWI!)' : ''}</td>
              <td>${escapeHtml(p.estado || '')}</td>
              <td>${escapeHtml(p.roda || '')}</td>
            </tr>
          `;
        }).join('')}
      </table>

      <h3>6. Interior</h3>
      <table class="doc-table">
        <colgroup><col style="width:36%;"><col style="width:6%;"><col style="width:6%;"><col style="width:8%;"><col style="width:6%;"><col style="width:38%;"></colgroup>
        <tr><th>Item</th><th style="text-align:center;">Bom</th><th style="text-align:center;">Reg.</th><th style="text-align:center;">Avar.</th><th style="text-align:center;">N/A</th><th>Observação e foto nº</th></tr>
        ${renderStatusRows(VISTORIA_INTERIOR_ITEMS, vist.interior)}
      </table>

      <h3>7. Mecânica, elétrica e segurança</h3>
      <table class="doc-table">
        <colgroup><col style="width:36%;"><col style="width:6%;"><col style="width:6%;"><col style="width:8%;"><col style="width:6%;"><col style="width:38%;"></colgroup>
        <tr><th>Item</th><th style="text-align:center;">Bom</th><th style="text-align:center;">Reg.</th><th style="text-align:center;">Avar.</th><th style="text-align:center;">N/A</th><th>Observação e foto nº</th></tr>
        ${renderStatusRows(VISTORIA_MECANICA_ITEMS, vist.mecanica)}
      </table>

      <h3>8. Rastreador, bloqueador e kit GNV</h3>
      <table class="doc-table">
        <colgroup><col style="width:22%;"><col style="width:28%;"><col style="width:22%;"><col style="width:28%;"></colgroup>
        <tr><td class="label-col">Rastreador instalado</td><td>${escapeHtml(vist.rastreadorInstalado || 'Não')}</td><td class="label-col">Posição conferida</td><td>${escapeHtml(vist.posicaoConferida || 'Não')}</td></tr>
        <tr><td class="label-col">Bloqueador</td><td>${escapeHtml(vist.bloqueador || 'Não')}</td><td class="label-col">Câmera veicular</td><td>${escapeHtml(vist.cameraVeicular || 'Não')}</td></tr>
        ${vist.kitGnv === 'Sim' ? `
          <tr><td class="label-col">Kit GNV — CSV até</td><td>${formatDateBR(vist.gnvCsvValidade)}</td><td class="label-col">Reteste cilindro até</td><td>${formatDateBR(vist.gnvRetesteCilindro)}</td></tr>
        ` : ''}
        ${vist.equipObs ? `<tr><td class="label-col">Observação</td><td colspan="3">${escapeHtml(vist.equipObs)}</td></tr>` : ''}
      </table>

      <div class="avoid-break">
        <h3>9. Mapa de avarias preexistentes</h3>
        <p style="font-size:9pt;">Códigos: R risco; A amassado; T trinca; Q quebrado; F falta; M mancha, rasgo ou queimadura.</p>
        <div style="border:1px solid #999;padding:6pt;margin:6pt 0;background:#FFF;">
          ${renderDamageMapSVG(vist.avariasMapa || [], { interactive: false, svgId: `print-damage-svg-${vIdx}` })}
        </div>
      </div>
      <table class="doc-table">
        <colgroup><col style="width:6%;"><col style="width:24%;"><col style="width:10%;"><col style="width:46%;"><col style="width:14%;"></colgroup>
        <tr><th>Nº</th><th>Local</th><th>Código</th><th>Descrição e tamanho aproximado</th><th>Foto nº</th></tr>
        ${(vist.avariasMapa?.length ? vist.avariasMapa : [{ local: 'Sem avarias anotadas', codigo: '—', descricao: '—', foto: '—' }]).map((av, idx) => `
          <tr>
            <td style="text-align:center;">${vist.avariasMapa?.length ? idx + 1 : '—'}</td>
            <td>${escapeHtml(av.local || '')}</td>
            <td style="text-align:center;">${escapeHtml(av.codigo || '')}</td>
            <td>${escapeHtml(av.descricao || '')}</td>
            <td>${escapeHtml(av.foto || '')}</td>
          </tr>
        `).join('')}
      </table>

      <h3>10. Registro fotográfico e em vídeo</h3>
      <table class="doc-table">
        <colgroup><col style="width:65%;"><col style="width:10%;"><col style="width:25%;"></colgroup>
        <tr><th>Registro obrigatório</th><th style="text-align:center;">Feito</th><th>Arquivo ou nº</th></tr>
        ${VISTORIA_MIDIA_ITEMS.map((lbl) => {
          const m = vist.registrosMidia?.[lbl] || {};
          return `<tr><td>${escapeHtml(lbl)}</td><td style="text-align:center;">${chk(m.feito)}</td><td>${escapeHtml(m.arquivo || '')}</td></tr>`;
        }).join('')}
      </table>
      <table class="doc-table">
        <colgroup><col style="width:20%;"><col style="width:30%;"><col style="width:20%;"><col style="width:30%;"></colgroup>
        <tr><td class="label-col">Total de fotos</td><td>${escapeHtml(vist.totalFotos || '—')}</td><td class="label-col">Duração do vídeo</td><td>${escapeHtml(vist.duracaoVideo || '—')}</td></tr>
        <tr><td class="label-col">Armazenamento</td><td>${escapeHtml(vist.localArmazenamento || '—')}</td><td class="label-col">Enviado por</td><td>${escapeHtml(vist.enviadoPor || '—')}</td></tr>
        <tr><td class="label-col">Data/hora envio</td><td colspan="3">${escapeHtml(formatDateTimeBR(vist.enviadoDataHora))}</td></tr>
      </table>

      <h3>11. Ressalvas e observações</h3>
      <table class="doc-table">
        <colgroup><col style="width:28%;"><col style="width:72%;"></colgroup>
        <tr><td class="label-col">Da Locadora</td><td>${escapeHtml(vist.ressalvaLocadora || 'Nenhuma')}</td></tr>
        <tr><td class="label-col">Da Locatária ou condutor</td><td>${escapeHtml(vist.ressalvaLocataria || 'Nenhuma')}</td></tr>
      </table>

      <div class="avoid-break">
        <h3>12. Declaração e assinaturas</h3>
        ${DECLARACAO_VISTORIA_12.map((p) => `<p>${p}</p>`).join('')}
        <p>${escapeHtml(c.cidadeUf || '________________')}, ${dt.dia} de ${dt.mes} de ${dt.ano}, às ${escapeHtml(vist.horaVistoria || '__:__')}.</p>
        <div class="sig-grid">
          <div class="sig-box"><strong>Locadora ou vistoriador</strong><br/>Nome: ${escapeHtml(vist.responsavelVistoria || comp.titularNome || '')}</div>
          <div class="sig-box"><strong>Locatária(o)</strong><br/>Nome: ${escapeHtml(c.locataria?.nome || '')}<br/>CPF/CNPJ: ${escapeHtml(c.locataria?.cpfCnpj || '')}</div>
          <div class="sig-box"><strong>Condutor autorizado</strong><br/>Nome: ${escapeHtml(d.nome || '')}<br/>CPF: ${escapeHtml(d.cpf || '')}</div>
          ${c.temFiador ? `<div class="sig-box"><strong>Fiador(a)</strong><br/>Nome: ${escapeHtml(c.fiador?.nome || '')}</div>` : ''}
          ${isFisica ? `
            <div class="sig-box"><strong>Testemunha 1</strong><br/>Nome e CPF:</div>
            <div class="sig-box"><strong>Testemunha 2</strong><br/>Nome e CPF:</div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderAnexoIVAll(c, pageBreakFirst) {
  const veiculos = c.veiculos?.length ? c.veiculos : [{ uid: 'default' }];
  return veiculos.map((v, idx) => {
    const dev = c.devolucoes?.[v.uid || 'default'] || {};
    const r = dev.resumoCalculado || null;
    return `
      <div class="${(idx > 0 || pageBreakFirst) ? 'page-break' : ''}">
        <h2>Anexo IV: termo de devolução e vistoria final${veiculos.length > 1 ? ` — Veículo ${idx + 1}` : ''}</h2>
        <table class="doc-table">
          <colgroup><col style="width:32%;"><col style="width:68%;"></colgroup>
          <tr><td class="label-col">Contrato nº</td><td>${escapeHtml(c.numero || '____/____')}</td></tr>
          <tr><td class="label-col">Veículo e placa</td><td>${escapeHtml([v.marcaModelo, v.placa].filter(Boolean).join(' — ') || '—')}</td></tr>
          <tr><td class="label-col">Data, hora e local</td><td style="height:28pt;">${escapeHtml([dev.dataHora, dev.local].filter(Boolean).join(' — ') || '')}</td></tr>
          <tr><td class="label-col">Quilometragem final e excedente</td><td style="height:28pt;">${dev.kmFinal ? `${escapeHtml(dev.kmFinal)} km${r ? ` (Rodados: ${r.kmRodados} km • Exc.: ${r.kmExcedente} km — ${formatCurrencyBRL(r.valKmExc)})` : ''}` : ''}</td></tr>
          <tr><td class="label-col">Combustível</td><td>${['reserva', '1/4', '1/2', '3/4', 'cheio'].map((fl) => `${chk(dev.combustivelFinal === fl)} ${fl}`).join(' ')}${r && r.valComb > 0 ? ` — Faltante: ${dev.litrosFaltantes}L (${formatCurrencyBRL(r.valComb)})` : ''}</td></tr>
          <tr><td class="label-col">Avarias constatadas</td><td style="height:36pt;">${escapeHtml(dev.avariasConstatadas || '')}</td></tr>
          <tr><td class="label-col">Itens, chaves e documentos faltantes</td><td style="height:32pt;">${escapeHtml(dev.itensFaltantes || '')}${r && r.valChaves > 0 ? ` — Chaves faltantes: ${dev.chavesFaltantes} (${formatCurrencyBRL(r.valChaves)})` : ''}</td></tr>
          <tr><td class="label-col">Limpeza</td><td>${chk(dev.limpeza === 'regular')} regular ${chk(dev.limpeza === 'especial')} necessita lavagem especial${r && r.valLimpeza > 0 ? ` (${formatCurrencyBRL(r.valLimpeza)})` : ''}</td></tr>
          <tr><td class="label-col">Multas e pedágios conhecidos</td><td style="height:32pt;">${escapeHtml(dev.multasPedagios || '')}</td></tr>
          <tr><td class="label-col">Observações da Locatária</td><td style="height:36pt;">${escapeHtml(dev.observacoesLocataria || '')}</td></tr>
          ${r ? `<tr><td class="label-col">Total de encargos apurados na devolução</td><td><strong>${formatCurrencyBRL(r.totalEncargos)}</strong></td></tr>` : ''}
        </table>
        <p>${DECLARACAO_ANEXO_IV}</p>
        <div class="sig-grid avoid-break">
          <div class="sig-box"><strong>Locadora</strong></div>
          <div class="sig-box"><strong>Locatária(o)</strong></div>
        </div>
        <p style="margin-top:14pt;font-size:9.5pt;">Se a Locatária não comparecer ou se recusar a assinar (cláusula 16.2):</p>
        <div class="sig-grid avoid-break" style="margin-top:16pt;">
          <div class="sig-box"><strong>Testemunha 1 (nome e CPF)</strong></div>
          <div class="sig-box"><strong>Testemunha 2 (nome e CPF)</strong></div>
        </div>
      </div>
    `;
  }).join('');
}
