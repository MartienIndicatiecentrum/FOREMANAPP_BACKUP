// src/lib/supabaseClient.ts
import { createClient } from '@supabase/supabase-js'

// Gebruik de waarden uit je .env.local bestand
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Controle voor debugging
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Supabase environment variables not found. Check your .env.local file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
