const SUPABASE_URL="https://vapnlqelftzkupzztyob.supabase.co";
const SUPABASE_KEY ="sb_publishable_tVIBtyFHFLbYTvjrYtiOwQ_Auo8bviz";

window.mazaroDB = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);