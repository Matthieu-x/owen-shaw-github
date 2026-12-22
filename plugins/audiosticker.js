import * as baileysPkg from 'baileys'
import config from '../config.js'
import { S, bloque } from '../lib/style.js'
import { crearSticker, crearAudio, enviarSticker, MAXIMO } from '../lib/sticker.js'

const B = baileysPkg.default?.downloadContentFromMessage ? baileysPkg.default : baileysPkg
const sesiones = new Map()

const abrir = x => x?.ephemeralMessage?.message || x?.viewOnceMessage?.message || x?.viewOnceMessageV2?.message || x || {}
const visual = x => ['image', 'video', 'sticker'].map(t => ({ tipo: t, media: abrir(x)[`${t}Message`] })).find(v => v.media)
const sonido = x => ['audio', 'video'].map(t => ({ tipo: t, media: abrir(x)[`${t}Message`] })).find(v => v.media)
const citado = m => Object.values(abrir(m.message)).find(v => v?.contextInfo?.quotedMessage)?.contextInfo.quotedMessage

async function bajar({ tipo, media }) {
  const partes = []
  for await (const p of await B.downloadContentFromMessage(media, tipo)) partes.push(p)
  return Buffer.concat(partes)
}

const decir = ({ sock, chat, m }, titulo, lineas, icono) => sock.sendMessage(chat, { text: bloque(titulo, lineas, icono) }, { quoted: m })

async function unir(ctx, sticker, audio) {
  const listo = await crearAudio(ctx.sock, await bajar(audio), audio.media.seconds)
  await enviarSticker(ctx.sock, ctx.chat, sticker, listo)
}

export default {
  command: ['saudio', 'audiosticker'],
  categoria: 'Stickers',
  descripcion: 'Sticker con sonido',
  uso: '(nombre)',

  async antes(ctx) {
    const clave = `${ctx.chat}:${ctx.sender}`
    const sesion = sesiones.get(clave)
    const audio = abrir(ctx.m.message).audioMessage
    if (!sesion || !audio) return false
    clearTimeout(sesion.reloj)
    sesiones.delete(clave)
    try {
      await unir(ctx, sesion.sticker, { tipo: 'audio', media: audio })
    } catch (e) {
      console.error('Audiosticker:', e)
      await decir(ctx, 'Falló', ['> No se pudo unir el audio'], S.x)
    }
    return true
  },

  async run(ctx) {
    const { m, chat, sender, args } = ctx
    const clave = `${chat}:${sender}`
    clearTimeout(sesiones.get(clave)?.reloj)
    if (args[0]?.toLowerCase() === 'cancelar') {
      sesiones.delete(clave)
      return decir(ctx, 'Cancelado', ['> Sesión cerrada'], S.ok)
    }

    const q = citado(m)
    const foto = visual(m.message) || visual(q)
    if (!foto) return decir(ctx, 'Audio sticker', [`${S.nota} Envía o responde una foto, sticker o video con *${config.prefijo}saudio (nombre)*`, `> Audio máximo: ${MAXIMO} segundos`], S.alt)
    if (foto.tipo === 'video' && foto.media.seconds > MAXIMO) return decir(ctx, 'Muy largo', [`> Máximo ${MAXIMO} segundos`], S.x)

    try {
      const buffer = await bajar(foto)
      const sticker = await crearSticker(buffer, foto.tipo, args.join(' ').slice(0, 60) || 'Sin nombre')
      const audio = q && sonido(q)
      if (audio?.tipo === 'audio') return await unir(ctx, sticker, audio)
      if (foto.tipo === 'video') {
        const ok = await unir(ctx, sticker, foto).then(() => true).catch(() => false)
        if (ok) return
      }
      const reloj = setTimeout(() => {
        sesiones.delete(clave)
        decir(ctx, 'Tiempo agotado', ['> Vuelve a enviar la foto'], S.x).catch(() => {})
      }, 60000)
      sesiones.set(clave, { sticker, reloj })
      await decir(ctx, 'Sticker guardado', [`${S.nota} Ahora envía el audio o nota de voz`, '> Tienes 60 segundos'], S.ok)
    } catch (e) {
      console.error('Audiosticker:', e)
      await decir(ctx, 'Falló', ['> No se pudo procesar el archivo'], S.x)
    }
  }
}
