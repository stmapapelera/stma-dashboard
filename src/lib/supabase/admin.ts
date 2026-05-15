import "server-only";
import { createClient } from "@supabase/supabase-js";

// Cliente con service_role: bypassa RLS. SOLO usar en server actions
// que ya validaron que el caller es admin.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
