export const config = {
  demo: process.env.VENUE_DEMO === "1",
  data: process.env.VENUE_DATA || ".data",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};
