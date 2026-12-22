import { S, bloque } from '../lib/style.js'

export default {
  categoria: 'General',
  descripcion: 'Velocidad',
  command: ['ping'],
  async run({ sock, chat, m }) {
    const lag = Math.max(0, Date.now() - Number(m.messageTimestamp) * 1000)
    await sock.sendMessage(chat, { text: bloque('Pong', [`> ${lag} ms`], S.brillo) }, { quoted: m })
  }
}
