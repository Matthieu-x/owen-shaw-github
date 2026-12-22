import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { aJid, tag } from '../lib/jid.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['saldo', 'bal', 'dinero'],
  categoria: 'Banco Internacional',
  descripcion: 'Tu cuenta',
  run: conBanco(async ({ sender, c, decir, ver }) => {
    const d = await B.deuda(sender)
    const lineas = [`${S.nota} ${tag(sender)}`, `${S.alt} Cuenta: ${c.numero}`, `${S.rombo} Cartera: *${await ver(c.cartera)}*`, `${S.rombo} Banco: *${await ver(c.banco)}*`]
    if (d) lineas.push(`${S.x} Deuda: ${await ver(d.deuda)} (vence ${new Date(Number(d.vence)).toLocaleDateString('es-HN')})`)
    await decir('Tu cuenta', [...lineas, '', '> Tasas: exchangerate-api.com'], S.alt)
  })
}
