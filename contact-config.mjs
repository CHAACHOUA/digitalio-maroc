export const recipient='contact@digitalio.fr'
export const subject='[DIGITALIO MAROC]'
export function contactReady(env=process.env){
 return env.CONTACT_APPROVED==='true'&&env.VERCEL_ENV==='production'&&
  /^[a-z0-9][a-z0-9.-]+$/i.test(env.SMTP_HOST||'')&&['465','587'].includes(env.SMTP_PORT)&&
  !!env.SMTP_USER&&!!env.SMTP_PASS&&/^[a-z0-9._+-]+@digitalio\.fr$/i.test(env.SMTP_FROM||'')
}
