// ============================================================================
// Configuração do Supabase (preencha localmente com sua Project URL e anon key)
// NUNCA coloque a chave service_role / secret aqui.
// ============================================================================

export const SUPABASE_URL = 'https://yzhbnidtlvxrcgwcwfws.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_FlDMs9JqXdJMCfrZyZ21uw_Cujx2yep';

export const isSupabaseConfigured = () =>
  Boolean(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('COLE_AQUI') &&
    !SUPABASE_ANON_KEY.includes('COLE_AQUI')
  );
