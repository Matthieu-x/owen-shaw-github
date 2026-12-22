// Copia los datos de Turso a Supabase. Ejecutar UNA vez, antes de iniciar el bot.
// npm i @libsql/client@0.14 --no-save && npm run migrar
import { createClient } from '@libsql/client/web'
import { insertar, rpc } from './lib/db.js'

const turso = createClient({
  url: 'libsql://xd-edward-oficial.aws-us-east-1.turso.io',
  authToken: 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTc5MDc2NTAsImlkIjoiMDFhMDEzMmMtOWQwMS03NDk1LTk4ODEtZjdiZGRkZjY2NDMyIiwia2lkIjoiTmZrcUg0a2FFRFlTNmxIMDhsc01Uc2VUQWdocDV4eUVBVEdIdHhKWVViMCIsInJpZCI6IjE3YmUxYmIzLTJiZGMtNDhiYi1iZDUwLWUzNTUzNjJlOTU5NSJ9.Vtg3zRR5iNV3uytlCeC49gBZmjGOkmuMI9x_M3RDdcSorurli8oK08nuXxH_rsJamp0EtEa3_h_Om6szissSCw'
})

for (const t of ['os_saldos', 'os_usuarios', 'os_pasos', 'os_cuentas', 'os_prestamos', 'os_movimientos', 'os_banco', 'os_ahorro']) {
  const { rows, columns } = await turso.execute(`SELECT * FROM ${t}`)
  const filas = rows.map(r => Object.fromEntries(columns.map(c => [c, typeof r[c] === 'bigint' ? Number(r[c]) : r[c]])))
  for (let i = 0; i < filas.length; i += 500) await insertar(t, filas.slice(i, i + 500))
  console.log(`${t}: ${filas.length}`)
}
await rpc('os_ajustar_secuencia')
console.log('Migración lista')
