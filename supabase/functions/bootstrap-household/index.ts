// Links the calling authenticated user to a household as admin/family_member/
// kiosk, but ONLY if their email appears in household_invites.
//
// Before this, any authenticated stranger could either claim an empty
// household or -- if none was claimable -- get a brand-new household of
// their own created on the spot. That never exposed this household's data,
// but it left the app fully open to anyone who found the URL and signed up:
// no gatekeeping, and every sign-up silently consumed real Supabase
// resources. Now the only path in is an explicit allow-list entry mapping a
// known email to an existing profile in this household; anyone else is
// rejected outright and no household/profile is ever created for them.
//
// household_invites has no RLS policies (default deny), so only this
// service-role function can read it.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return json({ error: 'Missing Authorization header' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

    // Verify the caller's JWT using the anon client (respects the token).
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } }
    })
    const { data: userData, error: userError } = await callerClient.auth.getUser()
    if (userError || !userData.user) {
      return json({ error: 'Invalid or expired session' }, 401)
    }
    const userId = userData.user.id
    const email = userData.user.email?.trim().toLowerCase()
    if (!email) {
      return json({ error: 'This account has no email on file.' }, 403)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey)

    const { data: existingMembership } = await admin
      .from('user_profiles')
      .select('household_id')
      .eq('user_id', userId)
      .maybeSingle()

    if (existingMembership) {
      return json({ household_id: existingMembership.household_id, status: 'already_member' })
    }

    const { data: invite } = await admin
      .from('household_invites')
      .select('household_id, profile_id, role')
      .eq('email', email)
      .maybeSingle()

    if (!invite) {
      return json({ error: 'This app is invite-only. Ask your household admin to add your email.' }, 403)
    }

    const { error: mappingError } = await admin
      .from('user_profiles')
      .insert({ user_id: userId, profile_id: invite.profile_id, household_id: invite.household_id, role: invite.role })

    if (mappingError) {
      return json({ error: mappingError.message }, 500)
    }

    return json({ household_id: invite.household_id, status: 'claimed' })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}
