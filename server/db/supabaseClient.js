/**
 * Server-side Supabase client singleton with automatic bucket provisioning and
 * schema-readiness detection. When Supabase tables aren't created yet, Cadence
 * automatically falls back to the local SQLite database so the frontend and
 * backend remain fully usable while you build your custom database.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseServiceKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

export const REQUIRED_SUPABASE_TABLES = [
  'users',
  'artists',
  'admins',
  'songs',
  'playlists',
  'playlist_songs',
  'likes',
  'play_history',
  'app_settings',
];

let supabaseSchemaReady = false;

export function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

/**
 * Returns true only when Supabase credentials are present AND the required
 * tables actually exist in the project.
 */
export function useSupabase() {
  return Boolean(isSupabaseConfigured && supabase && supabaseSchemaReady);
}

export function getDatabaseMode() {
  return useSupabase() ? 'supabase' : 'sqlite';
}

export async function ensureSupabaseBuckets() {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { data: existing, error } = await supabase.storage.listBuckets();
    if (error) return;
    const existingNames = new Set((existing || []).map((b) => b.name));
    for (const bucketName of ['audio', 'posters']) {
      if (!existingNames.has(bucketName)) {
        await supabase.storage.createBucket(bucketName, { public: false });
      }
    }
  } catch {
    // Non-fatal; app continues on SQLite fallback when needed.
  }
}

export async function checkSupabaseSchema() {
  if (!isSupabaseConfigured || !supabase) {
    supabaseSchemaReady = false;
    return { ready: false, configured: false, missingTables: [] };
  }
  const missingTables = [];
  for (const table of REQUIRED_SUPABASE_TABLES) {
    const col = table === 'app_settings' ? 'key' : 'id';
    const { error } = await supabase.from(table).select(col).limit(1);
    if (error) {
      if (isMissingTableError(error)) {
        missingTables.push(table);
      } else {
        supabaseSchemaReady = false;
        return {
          ready: false,
          configured: true,
          missingTables,
          errorMessage: error.message || 'Unable to reach Supabase tables.',
        };
      }
    }
  }
  supabaseSchemaReady = missingTables.length === 0;
  return { ready: supabaseSchemaReady, configured: true, missingTables };
}
