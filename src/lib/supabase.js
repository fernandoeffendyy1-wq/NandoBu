import { createClient } from "@supabase/supabase-js";

// The publishable key is intended for browser use. Database access is protected by RLS.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://zfwpyexvifehrhvuhlmz.supabase.co";
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_vLhBeqFOhm3G6yhoYAshbQ_SFEsCPdl";

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
