import config from '../config.js'
import { publicar } from '../lib/canal.js'
import { alerta } from '../lib/canvas.js'
import { S, bloque } from '../lib/style.js'

export default {
  categoria: 'Dueño',
  descripcion: 'Probar el canal',
  command: ['probarcanal'],
  async run({ sock, chat, sender, m, canalJid }) {
    const decir = t => sock.sendMessage(chat, { text: t }, { quoted: m })
    const numero = sender.split('@')[0]
    if (!config.duenos.includes(numero)) return decir(bloque('Solo el dueño', [`> Agrega '${numero}' en duenos, dentro de config.js`], S.x))
    try {
      const modo = await publicar(sock, canalJid(), bloque('Prueba del canal', ['> Mensaje de prueba']), alerta('Prueba'))
      await decir(bloque('Enviado', [`> ${modo}`], S.ok))
    } catch (e) {
      await decir(bloque('Falló', [`> ${e.message}`], S.x))
    }
  }
}
