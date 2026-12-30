// ============================================================================
// Configuração do Supabase (preencha localmente com sua Project URL e anon key)
// NUNCA coloque a chave service_role / secret aqui.
// ============================================================================

export const SUPABASE_URL = 'COLE_AQUI_SUA_URL_DO_SUPABASE';
export const SUPABASE_ANON_KEY = 'COLE_AQUI_SUA_CHAVE_ANON';

export const isSupabaseConfigured = () =>
  Boolean(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('COLE_AQUI') &&
    !SUPABASE_ANON_KEY.includes('COLE_AQUI')
  );
