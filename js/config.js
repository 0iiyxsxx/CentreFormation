// ============================================================================
// CentreFormation Online - Supabase configuration
// ============================================================================
// Fill these two values with your own Supabase project's URL and PUBLISHABLE
// (anon) key. Find them in Supabase → Project Settings → API.
//
// This is the ONLY place a key appears. It is the public "anon" key, which is
// designed to be shipped in frontend code - it has no privileges on its own;
// every permission is enforced by the Row Level Security policies in
// sql/001_schema.sql. NEVER put a service_role / secret key here or anywhere
// in this repository.
// ============================================================================

window.SUPABASE_CONFIG = {
  url: 'https://slkaruoyobpwkpvgwhtl.supabase.co',
  publishableKey: 'sb_publishable_mX3aP7SSt2aVHN_spSIfXg_azSTGVvh',
};
