import * as db from '../lib/db.js'
import { S, bloque } from '../lib/style.js'
import { deuda } from '../lib/banco.js'
import { alerta } from '../lib/canvas.js'

export default {
  categoria: 'Cuenta',
  descripcion: 'Eliminar tu cuenta',
  command: ['borrar'],
  async run({ sock, chat, sender, m }) {
    const u = await db.usuario(sender)
    if (await deuda(sender)) return sock.sendMessage(chat, { text: bloque('No se puede', ['> Tienes un préstamo pendiente, págalo primero'], S.x) }, { quoted: m })
    await db.guardarPaso({ jid: sender, chat, paso: 'borrar' })
    await sock.sendMessage(chat, {
      image: alerta(u.nombre),
      caption: bloque('ADVERTENCIA', ['> Se eliminará tu registro', '', `${S.x} Escribe *confirmar* para borrar`, `${S.ok} Escribe *cancelar* para conservarlo`], S.x),
      buttons: [{ text: 'Confirmar', id: 'confirmar' }, { text: 'Cancelar', id: 'cancelar' }]
    }, { quoted: m })
  }
}
