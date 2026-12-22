import config from '../config.js'
import * as db from '../lib/db.js'
import { S, bloque, conFoto } from '../lib/style.js'
import { tag } from '../lib/jid.js'

export default {
  command: ['menu', 'help', 'ayuda'],
  categoria: 'General',
  descripcion: 'Este menú',
  async run({ sock, chat, sender, m, comandos }) {
    const p = config.prefijo
    const dueno = config.duenos.includes(sender.split('@')[0])
    const grupos = {}
    for (const plugin of new Set(comandos.values())) {
      const nombre = plugin.categoria || 'Otros'
      if (nombre === 'Dueño' && !dueno) continue
      grupos[nombre] ||= []
      grupos[nombre].push([[plugin.command[0], plugin.uso].filter(Boolean).join(' '), plugin.descripcion || 'Sin descripción'])
    }
    const n = await db.total()
    const nombres = (await db.lista(30)).map((u, i) => `> ${i + 1}. ${u.nombre}`)
    if (n > 30) nombres.push(`> Y ${n - 30} más: ${p}registrados 2`)
    const texto = [
      bloque(config.nombre.toUpperCase(), [`${S.brillo} Hola ${tag(sender)}`, `${S.nota} Creador: ${config.creador}`, `${S.nota} Registrados: ${n}`], S.alt),
      bloque('CANAL OFICIAL', [config.canal.link], S.ok),
      ...Object.entries(grupos).map(([g, lista]) => bloque(g.toUpperCase(), lista.map(([c, d]) => `${S.flor} *${p}${c}*\n> ${d}`), S.alt)),
      bloque('REGISTRADOS', nombres, S.brillo)
    ].join('\n\n╌╌╌╌╌╌╌╌╌╌╌╌╌╌\n\n')
    await conFoto(sock, chat, config.fotos.menu, texto, {
      mentions: [sender],
      footer: `${config.nombre} by ${config.creador}`,
      buttons: [{ text: 'Seguir canal', url: config.canal.link }, { text: 'Mi saldo', id: `${p}saldo` }]
    }, m)
  }
}
