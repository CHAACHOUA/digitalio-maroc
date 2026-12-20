// Verify sessions with Supabase Auth before consulting any authorization data.
// No service-role key and no browser-controlled role are accepted here.
const EXPECTED_ISSUER = 'https://vtnchsjrrwkbunketenm.supabase.co/auth/v1'

export async function verifySession(token, publishableKey, request = fetch, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 8192 || !publishableKey) return null
  const parts = token.split('.')
  if (parts.length !== 3 || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return null
  let claims
  try {
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (claims.iss !== EXPECTED_ISSUER || typeof claims.sub !== 'string' ||
      typeof claims.session_id !== 'string' || !Number.isFinite(claims.exp) ||
      claims.exp * 1000 <= now || claims.aud !== 'authenticated' ||
      !['aal1', 'aal2'].includes(claims.aal)) return null
  try {
    const response = await request(EXPECTED_ISSUER + '/user', {
      method: 'GET',
      headers: { apikey: publishableKey, Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(6000),
      redirect: 'error'
    })
    if (!response.ok) return null
    const user = await response.json()
    if (user.id !== claims.sub || user.is_anonymous === true || user.banned_until && Date.parse(user.banned_until) > now) return null
    return { id: user.id, aal: claims.aal, sessionId: claims.session_id }
  } catch {
    return null
  }
}
