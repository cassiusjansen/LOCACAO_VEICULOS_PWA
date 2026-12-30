// ============================================================================
// Offline-First Cloud Sync Module (Supabase, Multi-User Ready via locadora_id)
// ============================================================================
import { SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from './config.js';
import { store, SCHEMA_VERSION } from './store.js';

let client = null;
let currentSession = null;
let isSyncing = false;
let debounceTimer = null;
let lastVisibilitySyncMs = 0;
let lastError = null;

const statusListeners = new Set();

function getClient() {
  if (client) return client;
  if (!isSupabaseConfigured()) return null;
  if (typeof window === 'undefined' || !window.supabase?.createClient) return null;
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  });
  return client;
}

export function getSyncStatus() {
  const configured = isSupabaseConfigured();
  const meta = store.getSyncMeta();
  const pendingCount = store.getPendingCount();
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;

  let state = 'local';
  let label = 'Só local';

  if (!configured || !currentSession) {
    state = 'local';
    label = 'Só local';
  } else if (isSyncing) {
    state = 'syncing';
    label = 'Sincronizando...';
  } else if (!online) {
    state = pendingCount > 0 ? 'pending' : 'offline';
    label = pendingCount > 0 ? `Pendente (${pendingCount})` : 'Offline';
  } else if (pendingCount > 0) {
    state = 'pending';
    label = `Pendente (${pendingCount})`;
  } else {
    state = 'synced';
    label = 'Sincronizado';
  }

  return {
    configured,
    loggedIn: Boolean(currentSession),
    email: currentSession?.user?.email || null,
    locadoraId: meta.locadoraId,
    role: meta.role,
    lastSyncedAt: meta.lastSyncedAt,
    pendingCount,
    online,
    isSyncing,
    lastError,
    state,
    label
  };
}

function notifyStatus() {
  const status = getSyncStatus();
  statusListeners.forEach((fn) => {
    try { fn(status); } catch (_) {}
  });
}

export function onSyncStatusChange(fn) {
  statusListeners.add(fn);
  fn(getSyncStatus());
  return () => statusListeners.delete(fn);
}

async function ensureTenant(sb) {
  const userId = currentSession?.user?.id;
  if (!userId) return null;

  const { data: members, error: mErr } = await sb
    .from('locadora_members')
    .select('locadora_id, role')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1);

  if (mErr) throw mErr;

  if (members && members.length > 0) {
    store.updateSyncMeta({
      locadoraId: members[0].locadora_id,
      role: members[0].role
    });
    return { locadoraId: members[0].locadora_id, role: members[0].role };
  }

  // First login: bootstrap locadora via idempotent RPC
  const companyName = store.getState().company?.nomeEmpresarial || 'Minha Locadora';
  const { data: newLocId, error: rpcErr } = await sb.rpc('bootstrap_locadora', {
    p_name: companyName
  });
  if (rpcErr) throw rpcErr;

  const { data: afterMembers, error: m2Err } = await sb
    .from('locadora_members')
    .select('locadora_id, role')
    .eq('user_id', userId)
    .limit(1);

  if (m2Err) throw m2Err;

  const locadoraId = afterMembers?.[0]?.locadora_id || newLocId;
  const role = afterMembers?.[0]?.role || 'owner';
  store.updateSyncMeta({ locadoraId, role });
  return { locadoraId, role };
}

async function pullTablePaginated(sb, table, locadoraId, lastSyncedAt) {
  const PAGE_SIZE = 500;
  let from = 0;
  const allRows = [];

  while (true) {
    let q = sb
      .from(table)
      .select('id, data, updated_at, deleted_at')
      .eq('locadora_id', locadoraId)
      .order('updated_at', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (lastSyncedAt) {
      q = q.gte('updated_at', lastSyncedAt);
    }

    const { data, error } = await q;
    if (error) throw error;
    if (!data || data.length === 0) break;

    allRows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return allRows;
}

export async function syncNow({ onDataUpdated } = {}) {
  const sb = getClient();
  if (!sb || !currentSession || !navigator.onLine) {
    notifyStatus();
    return { skipped: true };
  }
  if (isSyncing) return { skipped: true };

  isSyncing = true;
  lastError = null;
  notifyStatus();

  try {
    const tenant = await ensureTenant(sb);
    if (!tenant?.locadoraId) {
      throw new Error('Não foi possível identificar a locadora.');
    }

    const { locadoraId, role } = tenant;
    const state = store.getState();
    const meta = store.getSyncMeta();

    // ---------------- 1. PUSH FIRST ----------------
    if (meta.pending.settings && (role === 'owner' || role === 'admin')) {
      const { error } = await sb.from('locadora_settings').upsert(
        {
          locadora_id: locadoraId,
          company: state.company,
          defaults: state.defaults,
          schema_version: SCHEMA_VERSION
        },
        { onConflict: 'locadora_id' }
      );
      if (!error) {
        store.clearPendingSettings();
      } else {
        console.warn('Erro ao enviar locadora_settings:', error.message);
      }
    } else if (meta.pending.settings && role === 'staff') {
      // Staff não pode editar settings (RLS bloqueia)
      store.clearPendingSettings();
    }

    const pushCollection = async (colName) => {
      const pendingIds = [...store.getSyncMeta().pending[colName]];
      const tombstoneSet = new Set(store.getSyncMeta().tombstones[colName]);
      const localList = store.getState()[colName] || [];

      for (const id of pendingIds) {
        const isDeleted = tombstoneSet.has(id);
        let payload;

        if (isDeleted) {
          payload = {
            locadora_id: locadoraId,
            id,
            data: {},
            schema_version: SCHEMA_VERSION,
            deleted_at: new Date().toISOString()
          };
          if (colName === 'contracts') {
            payload.status = 'excluido';
          }
        } else {
          const item = localList.find((x) => x.id === id);
          if (!item) {
            store.clearPendingItem(colName, id);
            continue;
          }
          payload = {
            locadora_id: locadoraId,
            id,
            data: item,
            schema_version: SCHEMA_VERSION,
            deleted_at: null
          };
          if (colName === 'contracts') {
            payload.numero = item.numero || null;
            payload.status = item.status || 'ativo';
          }
        }

        const { error } = await sb
          .from(colName)
          .upsert(payload, { onConflict: 'locadora_id,id' });

        if (!error) {
          store.clearPendingItem(colName, id);
        } else {
          console.warn(`Erro ao enviar ${colName}/${id}:`, error.message);
        }
      }
    };

    await pushCollection('fleet');
    await pushCollection('clients');
    await pushCollection('contracts');

    // ---------------- 2. PULL INCREMENTAL ----------------
    const cursor = store.getSyncMeta().lastSyncedAt;

    let settingsQuery = sb
      .from('locadora_settings')
      .select('company, defaults, updated_at')
      .eq('locadora_id', locadoraId)
      .limit(1);
    if (cursor) {
      settingsQuery = settingsQuery.gte('updated_at', cursor);
    }

    const [settingsRes, fleetRows, clientRows, contractRows] = await Promise.all([
      settingsQuery,
      pullTablePaginated(sb, 'fleet', locadoraId, cursor),
      pullTablePaginated(sb, 'clients', locadoraId, cursor),
      pullTablePaginated(sb, 'contracts', locadoraId, cursor)
    ]);

    if (settingsRes.error) throw settingsRes.error;
    const settingsRow = settingsRes.data?.[0] || null;

    // Cursor oficial: maior updated_at retornado pelo servidor (nunca relógio local)
    const timestamps = [
      settingsRow?.updated_at,
      ...fleetRows.map((r) => r.updated_at),
      ...clientRows.map((r) => r.updated_at),
      ...contractRows.map((r) => r.updated_at)
    ].filter(Boolean);

    let maxUpdatedAt = cursor;
    for (const ts of timestamps) {
      if (!maxUpdatedAt || ts > maxUpdatedAt) {
        maxUpdatedAt = ts;
      }
    }

    const hasRemoteChanges =
      Boolean(settingsRow) ||
      fleetRows.length > 0 ||
      clientRows.length > 0 ||
      contractRows.length > 0;

    store.applyRemoteBatch({
      settingsRow,
      fleetRows,
      clientRows,
      contractRows,
      maxUpdatedAt
    });

    if (hasRemoteChanges && typeof onDataUpdated === 'function') {
      onDataUpdated();
    }

    return { ok: true, hasRemoteChanges };
  } catch (err) {
    lastError = err?.message || 'Erro ao sincronizar';
    console.error('Erro no syncNow:', err);
    return { ok: false, error: lastError };
  } finally {
    isSyncing = false;
    notifyStatus();
  }
}

export function scheduleSync(delayMs = 1500) {
  if (!isSupabaseConfigured() || !currentSession) {
    notifyStatus();
    return;
  }
  notifyStatus();
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    syncNow();
  }, delayMs);
}

export async function uploadAllLocalToCloud() {
  store.markAllPending();
  notifyStatus();
  return syncNow();
}

export async function signIn(email, password) {
  const sb = getClient();
  if (!sb) throw new Error('Supabase não configurado em js/config.js.');
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentSession = data.session;
  // Reset cursor on fresh login so all remote records are pulled cleanly
  store.updateSyncMeta({ lastSyncedAt: null });
  notifyStatus();
  await syncNow();
  return data.session;
}

export async function signOut({ clearLocal = false } = {}) {
  const sb = getClient();
  if (sb) {
    await sb.auth.signOut().catch(() => {});
  }
  currentSession = null;
  if (clearLocal) {
    store.clearLocalData();
  } else {
    store.updateSyncMeta({ locadoraId: null, role: null, lastSyncedAt: null });
  }
  notifyStatus();
}

export async function initSync({ onDataUpdated } = {}) {
  // Listen to local store mutations -> debounced sync
  store.onMutation(() => scheduleSync(1500));

  window.addEventListener('online', () => {
    notifyStatus();
    syncNow({ onDataUpdated });
  });
  window.addEventListener('offline', () => notifyStatus());

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const now = Date.now();
      if (now - lastVisibilitySyncMs >= 30000) {
        lastVisibilitySyncMs = now;
        syncNow({ onDataUpdated });
      }
    }
  });

  const sb = getClient();
  if (!sb) {
    notifyStatus();
    return;
  }

  const { data } = await sb.auth.getSession();
  currentSession = data?.session || null;
  notifyStatus();

  sb.auth.onAuthStateChange((_event, session) => {
    currentSession = session || null;
    notifyStatus();
  });

  if (currentSession && navigator.onLine) {
    await syncNow({ onDataUpdated });
  }
}
