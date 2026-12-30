// ============================================================================
// View: Minha Empresa (Locadora, Padrões, Backup JSON & Nuvem Supabase)
// ============================================================================
import { store } from '../store.js';
import { escapeHtml, refreshIcons, showToast, showModal } from '../utils.js';
import {
  getSyncStatus,
  signIn,
  signOut,
  syncNow,
  uploadAllLocalToCloud
} from '../sync.js';

function formatLastSync(iso) {
  if (!iso) return 'Ainda não sincronizado';
  try {
    return new Date(iso).toLocaleString('pt-BR');
  } catch (_) {
    return iso;
  }
}

export function renderCompanyView(container, { onSaved }) {
  const { company, defaults, lastBackupAt } = store.getState();
  const syncStatus = getSyncStatus();
  const isStaffReadOnly = syncStatus.loggedIn && syncStatus.role === 'staff';
  const anoAtual = String(new Date().getFullYear());
  const seqAtual = defaults.seqPorAno?.[anoAtual] || 0;
  const daysSinceBackup = lastBackupAt
    ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const backupStale = daysSinceBackup !== null && daysSinceBackup >= 30;
  const dis = isStaffReadOnly ? 'disabled' : '';

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold tracking-tight">Minha Empresa &amp; Padrões</h2>
          <p class="text-sm" style="color: var(--text-secondary);">
            Os dados ficam salvos localmente (offline-first) e podem sincronizar com sua conta Supabase.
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

      <!-- Seção: Nuvem e Sincronização (Supabase) -->
      <section class="card p-5 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--border-hairline);">
          <div class="flex items-center gap-2">
            <i data-lucide="cloud" class="w-5 h-5" style="color: var(--accent);"></i>
            <h3 class="font-bold text-base">Nuvem e Sincronização (Supabase)</h3>
          </div>
          <span class="badge ${syncStatus.state === 'synced' ? 'badge-success' : syncStatus.state === 'pending' ? 'badge-warning' : 'badge-accent'}">
            ${escapeHtml(syncStatus.label)}
          </span>
        </div>

        ${!syncStatus.configured ? `
          <div class="card-elevated p-4 text-sm space-y-1" style="color: var(--text-secondary);">
            <p class="font-semibold" style="color: var(--text-primary);">Modo Só Local ativo</p>
            <p>Para ativar a sincronização em nuvem entre celular e computador, preencha <code>SUPABASE_URL</code> e <code>SUPABASE_ANON_KEY</code> no arquivo <code>js/config.js</code>.</p>
          </div>
        ` : !syncStatus.loggedIn ? `
          <form id="supabase-login-form" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label class="field-label">E-mail</label>
              <input name="email" type="email" class="input-field" required placeholder="seu@email.com" />
            </div>
            <div>
              <label class="field-label">Senha</label>
              <input name="password" type="password" class="input-field" required placeholder="••••••••" />
            </div>
            <div>
              <button id="btn-sb-login" type="submit" class="btn btn-primary w-full">
                <i data-lucide="log-in" class="w-4 h-4"></i> Entrar e Sincronizar
              </button>
            </div>
          </form>
        ` : `
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div class="card-elevated p-3">
                <span class="text-xs" style="color: var(--text-muted);">Conta conectada</span>
                <p class="font-semibold truncate">${escapeHtml(syncStatus.email || '—')}</p>
                <span class="badge badge-accent mt-1">${escapeHtml(syncStatus.role || 'membro')}</span>
              </div>
              <div class="card-elevated p-3">
                <span class="text-xs" style="color: var(--text-muted);">Última sincronização</span>
                <p class="font-semibold tabular-nums">${escapeHtml(formatLastSync(syncStatus.lastSyncedAt))}</p>
              </div>
              <div class="card-elevated p-3">
                <span class="text-xs" style="color: var(--text-muted);">Itens pendentes</span>
                <p class="font-semibold tabular-nums">${syncStatus.pendingCount} registro(s)</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button id="btn-sync-now" type="button" class="btn btn-primary btn-sm">
                <i data-lucide="refresh-cw" class="w-4 h-4"></i> Sincronizar agora
              </button>
              <button id="btn-upload-all" type="button" class="btn btn-secondary btn-sm">
                <i data-lucide="cloud-upload" class="w-4 h-4"></i> Enviar dados locais para a nuvem
              </button>
              <button id="btn-sb-logout" type="button" class="btn btn-danger btn-sm">
                <i data-lucide="log-out" class="w-4 h-4"></i> Sair
              </button>
            </div>
          </div>
        `}
      </section>

      ${isStaffReadOnly ? `
        <div class="card p-4 text-sm font-semibold" style="color: var(--warning); border-color: var(--warning);">
          <i data-lucide="lock" class="w-4 h-4 inline mr-1"></i>
          Seu perfil é <strong>staff</strong> (somente leitura para dados da empresa e padrões). Apenas <strong>owner</strong> ou <strong>admin</strong> podem editar esta seção.
        </div>
      ` : ''}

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
              <input name="nomeEmpresarial" class="input-field" value="${escapeHtml(company.nomeEmpresarial)}" placeholder="Ex.: Sua Locadora Ltda" required ${dis} />
            </div>
            <div>
              <label class="field-label">Natureza jurídica</label>
              <input name="naturezaJuridica" class="input-field" value="${escapeHtml(company.naturezaJuridica)}" placeholder="Ex.: Empresário individual / LTDA" ${dis} />
            </div>
            <div>
              <label class="field-label">CNPJ *</label>
              <input name="cnpj" class="input-field tabular-nums" value="${escapeHtml(company.cnpj)}" placeholder="00.000.000/0000-00" required ${dis} />
            </div>
            <div class="md:col-span-2">
              <label class="field-label">Endereço completo</label>
              <input name="endereco" class="input-field" value="${escapeHtml(company.endereco)}" placeholder="Rua, nº, bairro, cidade/UF, CEP" ${dis} />
            </div>
          </div>

          <div class="pt-2">
            <p class="text-xs font-semibold uppercase tracking-wider mb-3" style="color: var(--text-muted);">Titular / Representante</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div class="sm:col-span-2">
                <label class="field-label">Nome completo do titular</label>
                <input name="titularNome" class="input-field" value="${escapeHtml(company.titularNome)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Nacionalidade</label>
                <input name="titularNacionalidade" class="input-field" value="${escapeHtml(company.titularNacionalidade)}" placeholder="Brasileiro(a)" ${dis} />
              </div>
              <div>
                <label class="field-label">Estado civil</label>
                <input name="titularEstadoCivil" class="input-field" value="${escapeHtml(company.titularEstadoCivil)}" ${dis} />
              </div>
              <div>
                <label class="field-label">RG</label>
                <input name="titularRg" class="input-field tabular-nums" value="${escapeHtml(company.titularRg)}" ${dis} />
              </div>
              <div>
                <label class="field-label">CPF</label>
                <input name="titularCpf" class="input-field tabular-nums" value="${escapeHtml(company.titularCpf)}" placeholder="000.000.000-00" ${dis} />
              </div>
              <div>
                <label class="field-label">E-mail</label>
                <input name="email" type="email" class="input-field" value="${escapeHtml(company.email)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Telefone</label>
                <input name="telefone" class="input-field tabular-nums" value="${escapeHtml(company.telefone)}" placeholder="(00) 00000-0000" ${dis} />
              </div>
              <div class="sm:col-span-2">
                <label class="field-label">WhatsApp para comunicações</label>
                <input name="whatsapp" class="input-field tabular-nums" value="${escapeHtml(company.whatsapp)}" placeholder="(00) 00000-0000" ${dis} />
              </div>
            </div>
          </div>

          <div class="pt-2">
            <p class="text-xs font-semibold uppercase tracking-wider mb-3" style="color: var(--text-muted);">Dados Bancários para Pagamento</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label class="field-label">Banco</label>
                <input name="banco" class="input-field" value="${escapeHtml(company.banco)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Agência</label>
                <input name="agencia" class="input-field tabular-nums" value="${escapeHtml(company.agencia)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Conta</label>
                <input name="conta" class="input-field tabular-nums" value="${escapeHtml(company.conta)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Chave Pix</label>
                <input name="chavePix" class="input-field" value="${escapeHtml(company.chavePix)}" ${dis} />
              </div>
              <div>
                <label class="field-label">Titular da conta</label>
                <input name="titularConta" class="input-field" value="${escapeHtml(company.titularConta)}" ${dis} />
              </div>
            </div>
          </div>

          <!-- Logo opcional -->
          <div class="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <div>
              <label class="field-label">Logo opcional (cabeçalho do PDF)</label>
              <input id="input-logo-file" type="file" accept="image/*" class="text-xs" ${dis} />
            </div>
            <div id="logo-preview-wrap" class="flex items-center gap-3">
              ${company.logoBase64 ? `
                <img src="${company.logoBase64}" alt="Logo" class="h-12 object-contain rounded border p-1 bg-white" />
                ${!isStaffReadOnly ? '<button type="button" id="btn-remove-logo" class="btn btn-danger btn-sm">Remover logo</button>' : ''}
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
              <input name="cidadeUf" class="input-field" value="${escapeHtml(defaults.cidadeUf)}" placeholder="Ex.: São Paulo/SP" ${dis} />
            </div>
            <div>
              <label class="field-label">Foro padrão (Comarca)</label>
              <input name="foro" class="input-field" value="${escapeHtml(defaults.foro)}" placeholder="Ex.: São Paulo/SP" ${dis} />
            </div>
            <div>
              <label class="field-label">Taxa adm. reembolsos (%)</label>
              <input name="taxaAdm" type="number" step="0.5" class="input-field tabular-nums" value="${escapeHtml(defaults.taxaAdm)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Multa devolução antecipada (%)</label>
              <input name="multaAntecipada" type="number" step="1" class="input-field tabular-nums" value="${escapeHtml(defaults.multaAntecipada)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Idade mínima condutor (Cl. 5.1)</label>
              <input name="idadeMinima" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.idadeMinima)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Tempo mín. CNH definitiva (anos)</label>
              <input name="tempoCnhAnos" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.tempoCnhAnos)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Prazo manutenção (dias úteis - Cl. 7.7)</label>
              <input name="prazoManutencaoDias" type="number" class="input-field tabular-nums" value="${escapeHtml(defaults.prazoManutencaoDias)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Tipo de assinatura padrão</label>
              <select name="tipoAssinatura" class="select-field" ${dis}>
                <option value="Eletrônica" ${defaults.tipoAssinatura === 'Eletrônica' ? 'selected' : ''}>Eletrônica (sem testemunhas - Cl. 22.8)</option>
                <option value="Física" ${defaults.tipoAssinatura === 'Física' ? 'selected' : ''}>Física (com 2 testemunhas)</option>
              </select>
            </div>
            <div>
              <label class="field-label">Lavagem especial padrão (R$)</label>
              <input name="lavagemEspecial" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.lavagemEspecial)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Cópia de chave padrão (R$)</label>
              <input name="copiaChave" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.copiaChave)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Litro combustível faltante (R$)</label>
              <input name="litroCombustivel" type="number" step="0.01" class="input-field tabular-nums" value="${escapeHtml(defaults.litroCombustivel)}" ${dis} />
            </div>
            <div>
              <label class="field-label">Último nº sequencial (${anoAtual})</label>
              <input name="seqAnoAtual" type="number" min="0" inputmode="numeric" class="input-field tabular-nums" value="${seqAtual}" ${dis} />
            </div>
            <div class="sm:col-span-2 lg:col-span-4">
              <label class="field-label">Vistoriadores padrão (separados por vírgula — sugestão na vistoria)</label>
              <input name="vistoriadores" class="input-field" value="${escapeHtml(defaults.vistoriadores || '')}" placeholder="Ex.: João Silva, Maria Souza" ${dis} />
            </div>
          </div>
          ${backupStale ? `
            <p class="text-xs font-semibold" style="color: var(--warning);">
              <i data-lucide="alert-triangle" class="w-4 h-4 inline mr-1"></i>
              Seu último backup JSON foi há ${daysSinceBackup} dias. Recomendamos exportar um novo backup.
            </p>
          ` : ''}
        </section>

        ${!isStaffReadOnly ? `
          <div class="flex justify-end">
            <button type="submit" class="btn btn-primary px-6">
              <i data-lucide="save" class="w-4 h-4"></i> Salvar Configurações
            </button>
          </div>
        ` : ''}
      </form>
    </div>
  `;

  refreshIcons();

  // ---------------- Supabase Auth & Sync Handlers ----------------
  container.querySelector('#supabase-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');
    const btn = container.querySelector('#btn-sb-login');
    if (btn) btn.disabled = true;
    try {
      await signIn(email, password);
      showToast('Conectado e sincronizado com o Supabase!', 'success');
      if (typeof onSaved === 'function') onSaved();
      renderCompanyView(container, { onSaved });
    } catch (err) {
      showToast('Erro no login: ' + (err?.message || 'verifique e-mail e senha'), 'danger');
      if (btn) btn.disabled = false;
    }
  });

  container.querySelector('#btn-sync-now')?.addEventListener('click', async () => {
    const res = await syncNow();
    if (res?.ok) {
      showToast('Sincronização concluída!', 'success');
      if (typeof onSaved === 'function') onSaved();
      renderCompanyView(container, { onSaved });
    } else if (res?.error) {
      showToast('Erro ao sincronizar: ' + res.error, 'danger');
    } else {
      showToast('Sem conexão com a internet no momento.', 'warning');
    }
  });

  container.querySelector('#btn-upload-all')?.addEventListener('click', () => {
    showModal({
      title: 'Enviar dados locais para a nuvem',
      body: 'Todos os dados atuais deste aparelho (empresa, frota, clientes e contratos) serão marcados como pendentes e enviados para o Supabase. Deseja continuar?',
      confirmText: 'Enviar agora',
      onConfirm: async () => {
        const res = await uploadAllLocalToCloud();
        if (res?.ok) {
          showToast('Dados locais enviados para a nuvem!', 'success');
          renderCompanyView(container, { onSaved });
        } else if (res?.error) {
          showToast('Erro ao enviar: ' + res.error, 'danger');
        }
      }
    });
  });

  container.querySelector('#btn-sb-logout')?.addEventListener('click', () => {
    showModal({
      title: 'Sair da conta Supabase',
      body: `
        <p class="mb-3">Escolha o que fazer com os dados salvos neste aparelho:</p>
        <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input id="chk-clear-local-logout" type="checkbox" />
          <span><strong>Limpar dados locais</strong> deste aparelho (recomendado se for trocar ou emprestar o celular)</span>
        </label>
      `,
      confirmText: 'Sair',
      danger: true,
      onConfirm: async () => {
        const clearLocal = Boolean(document.getElementById('chk-clear-local-logout')?.checked);
        await signOut({ clearLocal });
        showToast(clearLocal ? 'Sessão encerrada e dados locais limpos.' : 'Sessão encerrada (dados mantidos neste aparelho).', 'info');
        if (typeof onSaved === 'function') onSaved();
        renderCompanyView(container, { onSaved });
      }
    });
  });

  // ---------------- Company Form & Logo ----------------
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
    if (isStaffReadOnly) return;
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

  // Import JSON (with optional cloud upload mark)
  container.querySelector('#input-import-backup')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      showModal({
        title: 'Restaurar Backup JSON',
        body: `
          <p class="mb-3">Isso substituirá os dados atuais (empresa, frota, clientes e histórico de contratos) pelos dados do arquivo selecionado.</p>
          ${syncStatus.loggedIn ? `
            <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input id="chk-import-push-cloud" type="checkbox" checked />
              <span>Marcar registros importados para subir para a nuvem (Supabase)</span>
            </label>
          ` : ''}
        `,
        confirmText: 'Restaurar agora',
        danger: true,
        onConfirm: async () => {
          try {
            const markPending = Boolean(document.getElementById('chk-import-push-cloud')?.checked);
            store.importBackupJSON(String(reader.result || ''), { markPending });
            showToast('Backup restaurado com sucesso!', 'success');
            if (markPending && syncStatus.loggedIn) {
              await syncNow();
            }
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
