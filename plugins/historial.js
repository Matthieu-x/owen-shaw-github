import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['historial'],
  categoria: 'Banco Internacional',
  descripcion: 'Tus movimientos',
  run: conBanco(async ({ sender, decir, ver }) => {
    const filas = await Promise.all((await B.historial(sender)).map(async x => `> ${x.fecha.slice(0, 10)} ${x.tipo}: ${await ver(x.monto)}`))
    await decir('Historial', filas, S.nota)
  })
}
