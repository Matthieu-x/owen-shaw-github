import config from '../config.js'

export async function api(ruta, { method = 'GET', body, prefer } = {}) {
  const r = await fetch(`${config.supabase.url}/rest/v1/${ruta}`, {
    method,
    headers: { apikey: config.supabase.key, 'Content-Type': 'application/json', ...(prefer && { Prefer: prefer }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  })
  const texto = await r.text()
  const datos = texto ? JSON.parse(texto) : null
  if (!r.ok) throw Object.assign(new Error(datos?.message || `Supabase ${r.status}`), { code: datos?.code })
  return { datos, rango: r.headers.get('content-range') }
}

export const rpc = async (fn, args = {}) => (await api(`rpc/${fn}`, { method: 'POST', body: args })).datos
export const una = async (tabla, col, valor) => (await api(`${tabla}?${col}=eq.${encodeURIComponent(valor)}&limit=1`)).datos[0]
const poner = (tabla, fila, modo = 'merge') => api(tabla, { method: 'POST', body: fila, prefer: `resolution=${modo}-duplicates` })
const borrar = (tabla, jid) => api(`${tabla}?jid=eq.${encodeURIComponent(jid)}`, { method: 'DELETE' })

export async function iniciarDB() {
  await api('os_usuarios?limit=1')
}

export const saldo = jid => una('os_saldos', 'jid', jid)
export const crearSaldo = (jid, s) => poner('os_saldos', { jid, saldo: s.saldo, moneda: s.moneda }, 'ignore')
export const usuario = jid => una('os_usuarios', 'jid', jid)
export const paso = jid => una('os_pasos', 'jid', jid)
export const borrarPaso = jid => borrar('os_pasos', jid)
export const guardarPaso = p => poner('os_pasos', { jid: p.jid, chat: p.chat, paso: p.paso, nombre: p.nombre ?? null, edad: p.edad ?? null, pais: p.pais ?? null })
export const registrar = u => poner('os_usuarios', { jid: u.jid, nombre: u.nombre, edad: u.edad, pais: u.pais, fecha: new Date().toISOString() })
export const borrarUsuario = jid => borrar('os_usuarios', jid)
export const total = async () => Number((await api('os_usuarios?select=jid&limit=1', { prefer: 'count=exact' })).rango.split('/')[1])
export const lista = async (limite, desde = 0) => (await api(`os_usuarios?select=nombre&order=fecha.asc&limit=${limite}&offset=${desde}`)).datos
export const insertar = poner
