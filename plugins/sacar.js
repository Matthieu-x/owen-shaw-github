import * as B from '../lib/banco.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['sacar', 'retirar'],
  categoria: 'Banco Internacional',
  descripcion: 'Retirar del banco',
  uso: '(cantidad)',
  run: conBanco(async ({ sender, c, decir, ver, cantidad }) => {
    const monto = await cantidad(c.banco)
    await B.mover(sender, monto, 'cartera')
    await decir('Retiro listo', [`> ${await ver(monto)}`])
  })
}
