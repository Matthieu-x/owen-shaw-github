import config from '../config.js'
import * as db from './db.js'
import * as B from './banco.js'
import { S, bloque } from './style.js'

export const conBanco = fn => async ctx => {
  const { sock, chat, sender, m, args } = ctx
  const decir = (titulo, lineas, icono = S.ok, menciones = [sender]) => sock.sendMessage(chat, { text: bloque(titulo, lineas, icono), mentions: menciones }, { quoted: m })
  try {
    const u = await db.usuario(sender)
    const c = await B.abrirCuenta(sender, u.pais)
    await fn({ ...ctx, c, decir, ver: x => B.mostrar(x, c.pais), cantidad: maximo => {
      if (!args[0]) throw new B.Aviso(`Indica la cantidad, ejemplo: ${config.prefijo}${ctx.comando} 100`)
      return B.aCentavos(args[0], c.pais, maximo)
    } })
  } catch (e) {
    if (!(e instanceof B.Aviso)) console.error('Banco:', e)
    await decir('No se pudo', [`> ${e instanceof B.Aviso ? e.message : 'Intenta de nuevo'}`], S.x)
  }
}
