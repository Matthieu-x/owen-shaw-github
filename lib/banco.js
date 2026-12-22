import config from '../config.js'
import { api, rpc, una, insertar, saldo as saldoViejo } from './db.js'
import { bono, tasa, buscarPais } from './economia.js'

const centavos = usd => Math.round(usd * 100)

export class Aviso extends Error {}

const operar = (fn, args) => rpc(fn, args).catch(e => {
  if (e.code === 'P0001') throw new Aviso(e.message)
  throw e
})

export async function iniciarBanco() {
  await insertar('os_banco', { id: 1, fondo: centavos(config.banco.fondoInicialUSD) }, 'ignore')
}

const monedaDe = pais => buscarPais(pais)?.moneda || 'USD'

export async function mostrar(monto, pais) {
  const m = monedaDe(pais)
  const t = await tasa(m)
  const valor = (Number(monto) / 100) * (t || 1)
  return `${valor.toLocaleString('es-HN', { maximumFractionDigits: t >= 5 && Math.abs(valor) >= 20 ? 0 : 2 })} ${t ? m : 'USD'}`
}

export async function aCentavos(texto, pais, maximo) {
  if (texto?.toLowerCase() === 'todo') return Number(maximo)
  const n = Number(String(texto).replace(/,/g, ''))
  if (!Number.isFinite(n) || n <= 0) throw new Aviso('Escribe una cantidad válida o *todo*')
  const c = Math.round((n / ((await tasa(monedaDe(pais))) || 1)) * 100)
  if (c - maximo > 0 && c - maximo <= 1) return Number(maximo)
  if (c < 1) throw new Aviso('La cantidad es demasiado pequeña')
  return c
}

export const deuda = jid => una('os_prestamos', 'jid', jid)

export async function abrirCuenta(jid, pais) {
  let inicial = null
  if (!(await una('os_cuentas', 'jid', jid))) {
    const previo = (await saldoViejo(jid)) || (await bono(pais))
    inicial = centavos(Number(previo.saldo) / ((await tasa(previo.moneda)) || 1))
  }
  const { interesAhorroDiario, interesMora, dias } = config.banco
  return operar('os_abrir', { p_jid: jid, p_pais: pais, p_inicial: inicial, p_numero: 'OS-' + Math.random().toString(36).slice(2, 10).toUpperCase(), p_ahorro: interesAhorroDiario, p_mora: interesMora, p_dias: dias })
}

export const mover = (jid, monto, hacia) => operar('os_mover', { p_jid: jid, p_monto: monto, p_hacia: hacia })
export const transferir = (de, para, monto) => operar('os_transferir', { p_de: de, p_para: para, p_monto: monto })
export const prestar = async (jid, monto) => {
  if (monto > centavos(config.banco.prestamoMaximoUSD)) throw new Aviso('Supera el préstamo máximo')
  return operar('os_prestar', { p_jid: jid, p_monto: monto, p_interes: config.banco.interes, p_dias: config.banco.dias })
}
export const pagar = (jid, monto) => operar('os_pagar', { p_jid: jid, p_monto: monto })
export const historial = async jid => (await api(`os_movimientos?jid=eq.${encodeURIComponent(jid)}&order=id.desc&limit=10`)).datos
export const resumen = () => rpc('os_resumen')
export const clientes = () => rpc('os_clientes')
