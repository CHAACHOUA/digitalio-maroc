// Centralisation des permissions. L'identité et les rôles doivent provenir
// d'une session vérifiée côté serveur et de la base, jamais du navigateur.
const staffRoles = new Set(['super_admin', 'rh', 'commercial', 'editor'])
const staffPermissions = {
  super_admin: new Set(['dashboard', 'candidates', 'applications', 'jobs', 'companies', 'requests', 'opportunities', 'content', 'users']),
  rh: new Set(['dashboard', 'candidates', 'applications', 'jobs']),
  commercial: new Set(['dashboard', 'companies', 'requests', 'opportunities']),
  editor: new Set(['content'])
}

export function resolveAccess(identity, profile, roles, memberships, flags) {
  if (!identity?.id || !profile || profile.id !== identity.id || profile.disabled) return { ok: false }
  const trustedRoles = Array.isArray(roles) ? roles.filter(r => staffRoles.has(r)) : []
  const elevated = identity.aal === 'aal2'
  const permissions = elevated
    ? [...new Set(trustedRoles.flatMap(role => [...staffPermissions[role]]))]
    : []
  const activeMemberships = Array.isArray(memberships)
    ? memberships.filter(m => m.profile_id === identity.id && m.status === 'active' && m.company_id)
    : []
  return {
    ok: true,
    userId: identity.id,
    staff: trustedRoles.length > 0,
    requiresMfa: trustedRoles.length > 0 && !elevated,
    permissions,
    candidate: flags?.candidate_accounts === true,
    companyIds: flags?.company_accounts === true ? activeMemberships.map(m => m.company_id) : []
  }
}

export function mayAccess(access, space, resource = {}) {
  if (!access?.ok) return false
  if (space === 'admin') return access.permissions.includes(resource.permission)
  if (space === 'candidate') return access.candidate && resource.ownerId === access.userId
  if (space === 'company') return Boolean(resource.companyId) && access.companyIds.includes(resource.companyId)
  return false
}
