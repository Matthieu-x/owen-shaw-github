import config from '../config.js'
import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['prestamo'],
  categoria: 'Banco Internacional',
  descripcion: 'Pedir prestado',
  uso: '(cantidad)',
  run: conBanco(async ({ sender, decir, ver, cantidad }) => {
    const monto = await cantidad(config.banco.prestamoMaximoUSD * 100)
    const total = await B.prestar(sender, monto)
    await decir('Préstamo aprobado', [`${S.rombo} Recibes: ${await ver(monto)}`, `${S.x} Debes: ${await ver(total)}`, `> Tienes ${config.banco.dias} días, luego se descuenta solo`])
  })
}
