import * as pkg from 'baileys'

const B = pkg.default?.jidNormalizedUser ? pkg.default : pkg
const limpio = j => (j ? B.jidNormalizedUser(j) : '')
const esPN = j => !!j && j.endsWith('@s.whatsapp.net')

export async function aJid(sock, jid, alt, chat) {
  if (esPN(jid)) return limpio(jid)
  if (esPN(alt)) return limpio(alt)
  if (!jid?.endsWith('@lid')) return limpio(jid)
  try {
    const pn = await sock.signalRepository.lidMapping.getPNForLID(jid)
    if (pn) return limpio(pn)
  } catch {}
  if (chat?.endsWith('@g.us')) {
    try {
      const meta = await sock.groupMetadata(chat)
      const p = meta.participants.find(x => limpio(x.id) === limpio(jid) || limpio(x.lid) === limpio(jid))
      const pn = p?.phoneNumber || (esPN(p?.id) ? p.id : null)
      if (pn) return limpio(pn)
    } catch {}
  }
  return limpio(jid)
}

export const tag = jid => '@' + jid.split('@')[0]
