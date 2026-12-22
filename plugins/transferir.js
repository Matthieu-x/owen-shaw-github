import * as db from '../lib/db.js'
import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { aJid, tag } from '../lib/jid.js'
import { conBanco } from '../lib/base-banco.js'

function destino(m) {
  const info = m.message?.extendedTextMessage?.contextInfo || m.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo
  return info?.mentionedJid?.[0] || info?.participant
}

export default {
  command: ['transferir'],
  categoria: 'Banco Internacional',
  descripcion: 'Enviar dinero',
  uso: '(cantidad) @usuario',
  run: conBanco(async ({ sock, chat, sender, m, c, decir, ver, cantidad }) => {
    const quien = destino(m)
    const para = quien && await aJid(sock, quien, null, chat)
    const otro = para && await db.usuario(para)
    if (!otro || para === sender) throw new B.Aviso('Menciona a otra persona registrada')
    const monto = await cantidad(c.cartera)
    await B.abrirCuenta(para, otro.pais)
    await B.transferir(sender, para, monto)
    await decir('Transferencia', [`> ${tag(sender)} envió ${await ver(monto)} a ${tag(para)}`, `> Recibe: ${await B.mostrar(monto, otro.pais)}`], S.ok, [sender, para])
  })
}
