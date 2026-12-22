import config from '../config.js'
import * as B from '../lib/banco.js'
import { S, bloque } from '../lib/style.js'
import { conBanco } from '../lib/base-banco.js'

const p = config.prefijo

export default {
  command: ['banco', 'infobanco'],
  categoria: 'Banco Internacional',
  descripcion: 'Información del banco',
  run: conBanco(async ({ decir, ver }) => {
    const r = await B.resumen()
    await decir(config.banco.nombre, [`${S.nota} Cuentas: ${r.cuentas}`, `${S.rombo} En custodia: ${await ver(r.custodia)}`, `${S.rombo} Fondo para préstamos: ${await ver(r.fondo)}`, `${S.alt} Préstamo máximo: ${await ver(config.banco.prestamoMaximoUSD * 100)}`, '', `${S.ok} Tu ahorro gana ${config.banco.interesAhorroDiario * 100}% al día`, `${S.x} Préstamo: ${config.banco.interes * 100}% de interés, plazo ${config.banco.dias} días`, `${S.x} Mora: ${config.banco.interesMora * 100}% si no pagas a tiempo`, '', `> ${p}meter 100 para guardar`, `> ${p}sacar 100 para retirar`, `> ${p}prestamo 100 para pedir`, `> ${p}pagar todo para saldar`], S.flor)
  })
}
