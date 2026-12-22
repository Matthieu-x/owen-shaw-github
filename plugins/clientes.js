import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { conBanco } from '../lib/base-banco.js'

export default {
  command: ['clientes'],
  categoria: 'Banco Internacional',
  descripcion: 'Quién tiene dinero guardado',
  run: conBanco(async ({ decir, ver }) => {
    const filas = await Promise.all((await B.clientes()).map(async (x, i) => `> ${i + 1}. ${x.nombre}: ${await ver(x.banco)}`))
    await decir('Clientes del banco', filas.length ? filas : ['> Nadie ha guardado dinero todavía'], S.brillo)
  })
}
