// ============================================================================
// View: Minha Empresa (Locadora, Padrões do Contrato & Backup JSON)
// ============================================================================
import { store } from '../store.js';
import { escapeHtml, refreshIcons, showToast, showModal } from '../utils.js';

export function renderCompanyView(container, { onSaved }) {
  const { company, defaults, lastBackupAt } = store.getState();
  const anoAtual = String(new Date().getFullYear());
  const seqAtual = defaults.seqPorAno?.[anoAtual] || 0;
  const daysSinceBackup = lastBackupAt
    ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const backupStale = daysSinceBackup !== null && daysSinceBackup >= 30;

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold tracking-tight">Minha Empresa &amp; Padrões</h2>
          <p class="text-sm" style="color: var(--text-secondary);">
            Os dados ficam salvos apenas localmente neste navegador. Nenhum dado é enviado a servidores externos.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button id="btn-export-backup" class="btn btn-secondary btn-sm">
            <i data-lucide="download" class="w-4 h-4"></i> Exportar JSON
          </button>
          <label class="btn btn-secondary btn-sm cursor-pointer">
            <i data-lucide="upload" class="w-4 h-4"></i> Restaurar JSON
            <input id="input-import-backup" type="file" accept="application/json" class="hidden" />
          </label>
        </div>
      </div>

      <form id="company-form" class="space-y-6">
        <!-- Dados da Locadora -->
        <section class="card p-5 sm:p-6 space-y-5">
          <div class="flex items-center gap-2 pb-2 border-b" style="border-color: var(--border-hairline);">
            <i data-lucide="building-2" class="w-5 h-5" style="color: var(--accent);"></i>
            <h3 class="font-bold text-base">Dados da Locadora</h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="md:col-span-2">
              <label class="field-label">Nome empresarial / Razão social *</label>
              <input name="nomeEmpresarial" class="input-field" value="${escapeHtml(company.nomeEmpresarial)}" placeholder="Ex.: Sua Locadora Ltda" required />
            </div>
            <div>
              <label class="field-label">Natureza jurídica</label>
              <input name="naturezaJuridica" class="input-field" value="${escapeHtml(company.naturezaJuridica)}" placeholder="Ex.: Empresário individual / LTDA" />
            </div>
            <div>
              <label class="field-label">CNPJ *</label>
              <input name="cnpj" class="input-field tabular-nums" value="${escapeHtml(company.cnpj)}" placeholder="00.000.000/0000-00" required />
            </div>
            <div class="md:col-span-2">
              <label class="field-label">Endereço completo</label>
              <input name="endereco" class="input-field" value="${escapeHtml(company.endereco)}" placeholder="Rua, nº, bairro, cidade/UF, CEP" />
            </div>
          </div>

          <div class="pt-2">
            <p class="text-xs font-semibold uppercase tracking-wider mb-3" style="color: var(--text-muted);">Titular / Representante</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div class="sm:col-span-2">
                <label class="field-label">Nome completo do titular</label>
                <input name="titularNome" class="input-field" value="${escapeHtml(company.titularNome)}" />
              </div>
              <div>
                <label class="field-label">Nacionalidade</label>
                <input name="titularNacionalidade" class="input-field" value="${escapeHtml(company.titularNacionalidade)}" placeholder="Brasileiro(a)" />
              </div>
              <div>
                <label class="field-label">Estado civil</label>
                <input name="titularEstadoCivil" class="input-field" value="${escapeHtml(company.titularEstadoCivil)}" />
              </div>
              <div>
                <label class="field-label">RG</label>
                <input name="titularRg" class="input-field tabular-nums" value="${escapeHtml(company.titularRg)}" />
              </div>
              <div>
                <label class="field-label">CPF</label>
                <input name="titularCpf" class="input-field tabular-nums" value="${escapeHtml(company.titularCpf)}" placeholder="000.000.000-00" />
              </div>
              <div>
                <label class="field-label">E-mail</label>
                <input name="email" type="email" class="input-field" value="${escapeHtml(company.email)}" />
              </div>
              <div>
                <label class="field-label">Telefone</label>
                <input name="telefone" class="input-field tabular-nums" value="${escapeHtml(company.telefone)}" placeholder="(00) 00000-0000" />
              </div>
              <div class="sm:col-span-2">
                <label class="field-label">WhatsApp para comunicações</label>
                <input name="whatsapp" class="input-field tabular-nums" value="${escapeHtml(company.whatsapp)}" placeholder="(00) 00000-0000" />
              </div>
            </div>
          </div>

          <div class="pt-2">
            <p class="text-xs font-semibold uppercase tracking-wider mb-3" style="color: var(--text-muted);">Dados Bancários para Pagamento</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label class="field-label">Banco</label>
                <input name="banco" class="input-field" value="${escapeHtml(company.banco)}" />
              </div>
              <div>
                <label class="field-label">Agência</label>
                <input name="agencia" class="input-field tabular-nums" value="${escapeHtml(company.agencia)}" />
              </div>
              <div>
                <label class="field-label">Conta</label>
                <input name="conta" class="input-field tabular-nums" value="${escapeHtml(company.conta)}" />
              </div>
              <div>
                <label class="field-label">Chave Pix</label>
                <input name="chavePix" class="input-field" value="${escapeHtml(company.chavePix)}" />
              </div>
              <div>
                <label class="field-label">Titular da conta</label>
                <input name="titularConta" class="input-field" value="${escapeHtml(company.titularConta)}" />
              </div>
            </div>
          </div>

          <!-- Logo opcional -->
          <div class="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <div>
              <label class="field-label">Logo opcional (cabeçalho do PDF)</label>
              <input id="input-logo-file" type="file" accept="image/*" class="text-xs" />
            </div>
            <div id="logo-preview-wrap" class="flex items-center gap-3">
              ${company.logoBase64 ? `
                <img src="${company.logoBase64}" alt="Logo" class="h-12 object-contain rounded border p-1 bg-white" />
                <button type="button" id="btn-remove-logo" class="btn btn-danger btn-sm">Remover logo</button>
              ` : '<span class="text-xs" style="color: var(--text-muted);">Nenhuma logo selecionada</span>'}
            </div>
          </div>
        </section>

        <!-- Padrões do Contrato -->
        <section class="card p-5 sm:p-6 space-y-5">
          <div class="flex items-center gap-2 pb-2 border-b" style="border-color: var(--border-hairline);">
            <i data-lucide="sliders-horizontal" class="w-5 h-5" style="color: var(--accent);"></i>
            <h3 class="font-bold text-base">Padrões do Contrato</h3>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label class="field-label">Cidade/UF de emissão</label>
              <input name="cidadeUf" class="input-field" value="${escapeHtml(defaults.cidadeUf)}" placeholder="Ex.: São Paulo/SP" />
            </div>
            <div>
              <label class="field-label">Foro padrão (Comarca)</label>
              <input name="foro" class="input-field" value="${escapeHtml(defaults.foro)}" placeholder="Ex.: São Paulo/SP" />
            </div>
            <div>
              <label class="field-label">Taxa adm. reembolsos (%)</label>
              <input name="taxaAdm" type="number" step="0.5" class="input-field tabular-nums" value="${escapeHtml(defaults.taxaAdm)}" />
            </div>
            <div>
              <label class="field-label">Multa devolução antecipada (%)</label>
              <input name="multaAntecipada" type="number" step="1" class="input-field tabular-nums" value="${escapeHtml(defaults.multaAntecipada)}" />
            </div>
            <div>
              <label class="field-label">Idade mínima condutor (Cl. 5.1)</label>
              <input name="idadeMinima" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.idadeMinima)}" />
            </div>
            <div>
              <label class="field-label">Tempo mín. CNH definitiva (anos)</label>
              <input name="tempoCnhAnos" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.tempoCnhAnos)}" />
            </div>
            <div>
              <label class="field-label">Prazo manutenção (dias úteis - Cl. 7.7)</label>
              <input name="prazoManutencaoDias" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.prazoManutencaoDias)}" />
            </div>
            <div>
              <label class="field-label">Tipo de assinatura padrão</label>
              <select name="tipoAssinatura" class="select-field">
                <option value="Eletrônica" ${defaults.tipoAssinatura === 'Eletrônica' ? 'selected' : ''}>Eletrônica (sem testemunhas - Cl. 22.8)</option>
                <option value="Física" ${defaults.tipoAssinatura === 'Física' ? 'selected' : ''}>Física (com 2 testemunhas)</option>
              </select>
            </div>
            <div>
              <label class="field-label">Lavagem especial padrão (R$)</label>
              <input name="lavagemEspecial" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.lavagemEspecial)}" />
            </div>
            <div>
              <label class="field-label">Cópia de chave padrão (R$)</label>
              <input name="copiaChave" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.copiaChave)}" />
            </div>
            <div>
              <label class="field-label">Litro combustível faltante (R$)</label>
              <input name="litroCombustivel" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.litroCombustivel)}" />
            </div>
            <div>
              <label class="field-label">Último nº sequencial (${anoAtual})</label>
              <input name="seqAnoAtual" type="number" min="0" inputmode="numeric" class="input-field tabular-nums" value="${seqAtual}" />
            </div>
            <div class="sm:col-span-2 lg:col-span-4">
              <label class="field-label">Vistoriadores padrão (separados por vírgula — sugestão na vistoria)</label>
              <input name="vistoriadores" class="input-field" value="${escapeHtml(defaults.vistoriadores || '')}" placeholder="Ex.: João Silva, Maria Souza" />
            </div>
          </div>
          ${backupStale ? `
            <p class="text-xs font-semibold" style="color: var(--warning);">
              <i data-lucide="alert-triangle" class="w-4 h-4 inline mr-1"></i>
              Seu último backup JSON foi há ${daysSinceBackup} dias. Recomendamos exportar um novo backup.
            </p>
          ` : ''}
        </section>

        <div class="flex justify-end">
          <button type="submit" class="btn btn-primary px-6">
            <i data-lucide="save" class="w-4 h-4"></i> Salvar Configurações
          </button>
        </div>
      </form>
    </div>
  `;

  refreshIcons();

  let currentLogo = company.logoBase64 || '';

  container.querySelector('#input-logo-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      currentLogo = String(reader.result || '');
      const wrap = container.querySelector('#logo-preview-wrap');
      if (wrap) {
        wrap.innerHTML = `
          <img src="${currentLogo}" alt="Logo" class="h-12 object-contain rounded border p-1 bg-white" />
          <button type="button" id="btn-remove-logo" class="btn btn-danger btn-sm">Remover logo</button>
        `;
        wrap.querySelector('#btn-remove-logo')?.addEventListener('click', () => {
          currentLogo = '';
          wrap.innerHTML = '<span class="text-xs" style="color: var(--text-muted);">Nenhuma logo selecionada</span>';
        });
      }
    };
    reader.readAsDataURL(file);
  });

  container.querySelector('#btn-remove-logo')?.addEventListener('click', () => {
    currentLogo = '';
    const wrap = container.querySelector('#logo-preview-wrap');
    if (wrap) wrap.innerHTML = '<span class="text-xs" style="color: var(--text-muted);">Nenhuma logo selecionada</span>';
  });

  container.querySelector('#company-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const get = (k) => String(fd.get(k) || '').trim();

    const companyData = {
      nomeEmpresarial: get('nomeEmpresarial'),
      naturezaJuridica: get('naturezaJuridica'),
      cnpj: get('cnpj'),
      titularNome: get('titularNome'),
      titularNacionalidade: get('titularNacionalidade'),
      titularEstadoCivil: get('titularEstadoCivil'),
      titularRg: get('titularRg'),
      titularCpf: get('titularCpf'),
      endereco: get('endereco'),
      email: get('email'),
      telefone: get('telefone'),
      whatsapp: get('whatsapp'),
      banco: get('banco'),
      agencia: get('agencia'),
      conta: get('conta'),
      chavePix: get('chavePix'),
      titularConta: get('titularConta'),
      logoBase64: currentLogo
    };

    const seqNum = Math.max(0, parseInt(get('seqAnoAtual') || '0', 10));
    const defaultsData = {
      cidadeUf: get('cidadeUf'),
      foro: get('foro'),
      taxaAdm: Number(get('taxaAdm')) || 15,
      multaAntecipada: Number(get('multaAntecipada')) || 30,
      idadeMinima: Number(get('idadeMinima')) || 21,
      tempoCnhAnos: Number(get('tempoCnhAnos')) || 2,
      prazoManutencaoDias: Number(get('prazoManutencaoDias')) || 3,
      tipoAssinatura: get('tipoAssinatura') || 'Eletrônica',
      lavagemEspecial: Number(get('lavagemEspecial')) || 0,
      copiaChave: Number(get('copiaChave')) || 0,
      litroCombustivel: Number(get('litroCombustivel')) || 0,
      vistoriadores: get('vistoriadores'),
      seqPorAno: { ...(defaults.seqPorAno || {}), [anoAtual]: seqNum }
    };

    store.saveCompany(companyData, defaultsData);
    showToast('Configurações da Locadora salvas com sucesso!', 'success');
    if (typeof onSaved === 'function') onSaved();
  });

  // Export JSON
  container.querySelector('#btn-export-backup')?.addEventListener('click', () => {
    const json = store.exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-locacao-pwa-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado.', 'success');
  });

  // Import JSON
  container.querySelector('#input-import-backup')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      showModal({
        title: 'Restaurar Backup JSON',
        body: 'Isso substituirá os dados atuais (empresa, frota, clientes e histórico de contratos) pelos dados do arquivo selecionado. Deseja continuar?',
        confirmText: 'Restaurar agora',
        danger: true,
        onConfirm: () => {
          try {
            store.importBackupJSON(String(reader.result || ''));
            showToast('Backup restaurado com sucesso!', 'success');
            if (typeof onSaved === 'function') onSaved();
            renderCompanyView(container, { onSaved });
          } catch (err) {
            showToast('Arquivo JSON inválido: ' + err.message, 'danger');
          }
        }
      });
    };
    reader.readAsText(file);
  });
}
