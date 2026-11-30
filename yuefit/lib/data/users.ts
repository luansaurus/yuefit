import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export type UserProfileInfo = {
  name: string | null
  partnerId: string | null
}

export async function getUserProfile(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<UserProfileInfo> {
  const { data } = await supabase
    .from('users')
    .select('name, partner_id')
    .eq('id', userId)
    .single()

  return {
    name: data?.name ?? null,
    partnerId: data?.partner_id ?? null,
  }
}