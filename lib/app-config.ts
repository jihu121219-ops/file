import fs from "node:fs";
import path from "node:path";

export type AppConfig = {
  supabaseUrl?: string;
  supabaseServiceRoleKey?: string;
  supabaseBucket?: string;
};

let cached: AppConfig | undefined;

export function getAppConfig(): AppConfig {
  if (cached) return cached;

  const candidates = [
    process.env.CRUX_CONFIG_FILE,
    "/etc/secrets/config.json",
    path.join(process.cwd(), "config.json")
  ].filter((value): value is string => Boolean(value));

  let fileConfig: AppConfig = {};
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        fileConfig = JSON.parse(fs.readFileSync(file, "utf8")) as AppConfig;
        break;
      }
    } catch (error) {
      console.error(`Could not read CRUX config at ${file}`, error);
    }
  }

  cached = {
    supabaseUrl: fileConfig.supabaseUrl || process.env.SUPABASE_URL,
    supabaseServiceRoleKey: fileConfig.supabaseServiceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY,
    supabaseBucket: fileConfig.supabaseBucket || process.env.SUPABASE_BUCKET || "crux-files"
  };
  return cached;
}
