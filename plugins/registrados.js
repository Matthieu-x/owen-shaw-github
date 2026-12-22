import * as db from '../lib/db.js'
import { S, bloque } from '../lib/style.js'

export default {
  categoria: 'General',
  descripcion: 'Lista de usuarios',
  command: ['registrados'],
  async run({ sock, chat, args, m }) {
    const desde = (Math.max(1, parseInt(args[0]) || 1) - 1) * 50
    const filas = (await db.lista(50, desde)).map((u, i) => `> ${desde + i + 1}. ${u.nombre}`)
    await sock.sendMessage(chat, { text: bloque(`Registrados: ${await db.total()}`, filas.length ? filas : ['> No hay más'], S.brillo) }, { quoted: m })
  }
}
