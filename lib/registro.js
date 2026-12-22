import config from '../config.js'
import * as db from './db.js'
import { S, bloque, conFoto } from './style.js'
import { tag } from './jid.js'
import { bienvenida } from './canvas.js'
import { buscarPais } from './economia.js'
import { abrirCuenta, mostrar } from './banco.js'
import { publicar } from './canal.js'

export async function empezar(ctx) {
  const { sock, chat, sender, m } = ctx
  await db.guardarPaso({ jid: sender, chat, paso: 'nombre' })
  await conFoto(sock, chat, config.fotos.nombre, bloque('Registro 1 de 4', [`${S.brillo} Hola ${tag(sender)}, soy *${config.nombre}*`, '', `${S.nota} *¿Cómo te llamas?*`, `> Ejemplo: ${config.creador}`, '', `${S.x} Escribe *cancelar* para salir`]), { mentions: [sender] }, m)
}

export async function continuar(ctx, p) {
  const { sock, chat, sender, text, m, canalJid } = ctx
  const decir = t => sock.sendMessage(chat, { text: t, mentions: [sender] }, { quoted: m })
  const error = t => decir(bloque('Dato inválido', [`> ${t}`], S.x))
  const v = text.trim().replace(/\s+/g, ' ')
  const r = v.toLowerCase().replace('í', 'i')

  if (r === 'cancelar') {
    await db.borrarPaso(sender)
    return decir(bloque('Cancelado', ['> No se hizo ningún cambio'], S.ok))
  }

  if (p.paso === 'borrar') {
    if (r !== 'confirmar') return decir(bloque('Advertencia', ['> Escribe *confirmar* o *cancelar*'], S.x))
    await db.borrarUsuario(sender)
    await db.borrarPaso(sender)
    return decir(bloque('Cuenta eliminada', [`> ${tag(sender)}, tu registro fue borrado`], S.ok))
  }

  if (p.paso === 'nombre') {
    if (!/^[\p{L} .'-]{2,30}$/u.test(v)) return error('Usa solo letras, de 2 a 30')
    await db.guardarPaso({ ...p, paso: 'edad', nombre: v })
    return conFoto(sock, chat, config.fotos.edad, bloque('Registro 2 de 4', [`${S.brillo} Mucho gusto, *${v}*`, '', `${S.nota} *¿Cuál es tu edad?*`], S.alt), {}, m)
  }

  if (p.paso === 'edad') {
    const edad = Number(v)
    if (!Number.isInteger(edad) || edad < 1 || edad > 99) return error('Escribe tu edad solo en números')
    if (edad < 13) {
      await db.borrarPaso(sender)
      return decir(bloque('Registro no permitido', ['> Debes tener 13 años o más'], S.x))
    }
    await db.guardarPaso({ ...p, paso: 'pais', edad })
    return conFoto(sock, chat, config.fotos.pais, bloque('Registro 3 de 4', [`${S.nota} *¿De qué país eres?*`, '> Ejemplo: Honduras'], S.rombo), {}, m)
  }

  if (p.paso === 'pais') {
    const pais = buscarPais(v)
    if (!pais) return error('No reconozco ese país, escribe su nombre completo')
    await db.guardarPaso({ ...p, paso: 'canal', pais: pais.nombre })
    const opciones = Number(p.edad) >= 18
      ? [`${S.ok} Escribe *si* cuando lo sigas: tu foto, nombre, edad y país se publicarán en el canal`, `${S.alt} Escribe *privado* si no quieres publicarte`]
      : [`${S.ok} Escribe *si* cuando lo sigas`, '> Por ser menor de edad no se publica tu ficha']
    return decir(bloque('Registro 4 de 4', [`${S.brillo} Sigue nuestro canal`, config.canal.link, '', ...opciones]))
  }

  if (!['si', 'privado'].includes(r)) return decir(bloque('Falta un paso', ['> Sigue el canal y escribe *si* o *privado*'], S.alt))

  const u = { jid: sender, nombre: p.nombre, edad: Number(p.edad), pais: p.pais }
  await db.registrar(u)
  const cuenta = await abrirCuenta(sender, u.pais)
  await db.borrarPaso(sender)

  const foto = await sock.profilePictureUrl(sender, 'image').catch(() => null)
  const tarjeta = await bienvenida(foto, { nombre: u.nombre, detalle: `${u.edad} años  |  ${u.pais}` }).catch(e => (console.error(e), null))
  const datos = [`${S.nota} Nombre: ${u.nombre}`, `${S.nota} Edad: ${u.edad}`, `${S.nota} País: ${u.pais}`]
  const texto = bloque('Bienvenido', [`${tag(sender)} ya estás registrado`, '', ...datos, `${S.rombo} Cartera: ${await mostrar(cuenta.cartera, cuenta.pais)}`, `${S.alt} Cuenta: ${cuenta.numero}`, '', `> Escribe *${config.prefijo}menu*`], S.ok)
  await sock.sendMessage(chat, tarjeta ? { image: tarjeta, caption: texto, mentions: [sender] } : { text: texto, mentions: [sender] }, { quoted: m })

  if (r === 'si' && u.edad >= 18) {
    const ficha = bloque('Nuevo registrado', [...datos, '', `${S.brillo} Total: ${await db.total()}`])
    await publicar(sock, canalJid(), ficha, tarjeta).catch(e => console.error('Canal:', e.message))
  }
}
