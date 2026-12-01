import { createClient } from "@supabase/supabase-js";
import { getAppConfig } from "@/lib/app-config";

const config = getAppConfig();

if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
  console.warn("CRUX: Supabase storage is not configured. Add supabaseUrl and supabaseServiceRoleKey to config.json.");
}

export const supabaseAdmin = config.supabaseUrl && config.supabaseServiceRoleKey
  ? createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })
  : null;

export const storageBucket = config.supabaseBucket || "crux-files";
