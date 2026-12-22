import * as B from '../lib/banco.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['meter', 'depositar'],
  categoria: 'Banco Internacional',
  descripcion: 'Guardar en el banco',
  uso: '(cantidad)',
  run: conBanco(async ({ sender, c, decir, ver, cantidad }) => {
    const monto = await cantidad(c.cartera)
    await B.mover(sender, monto, 'banco')
    await decir('Depósito listo', [`> ${await ver(monto)}`])
  })
}
