import * as B from '../lib/banco.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['pagar'],
  categoria: 'Banco Internacional',
  descripcion: 'Pagar tu deuda',
  uso: '(cantidad)',
  run: conBanco(async ({ sender, decir, ver, cantidad }) => {
    const d = await B.deuda(sender)
    if (!d) throw new B.Aviso('No debes nada')
    const pagado = await B.pagar(sender, await cantidad(d.deuda))
    await decir('Pago recibido', [`> ${await ver(pagado)}`])
  })
}
