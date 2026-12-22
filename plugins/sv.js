import * as baileysPkg from 'baileys'
import config from '../config.js'
import { S, bloque } from '../lib/style.js'
import { crearSticker } from '../lib/sticker.js'

const B = baileysPkg.default?.downloadContentFromMessage ? baileysPkg.default : baileysPkg
const abrir = x => x?.ephemeralMessage?.message || x?.viewOnceMessage?.message || x?.viewOnceMessageV2?.message || x?.lottieStickerMessage?.message || x || {}

export default {
  command: ['sv'],
  categoria: 'Stickers',
  descripcion: 'Sticker premium',
  uso: '(respondiendo a un sticker)',

  async run({ sock, chat, m, args }) {
    const decir = (titulo, linea, icono) => sock.sendMessage(chat, { text: bloque(titulo, [linea], icono) }, { quoted: m })
    const citado = Object.values(abrir(m.message)).find(v => v?.contextInfo?.quotedMessage)?.contextInfo.quotedMessage
    const media = abrir(citado).stickerMessage
    if (!media) return decir('Sticker premium', `${S.nota} Responde a un sticker con *${config.prefijo}sv*`, S.alt)
    if (media.mimetype && media.mimetype !== 'image/webp') return decir('No compatible', '> Ese tipo de sticker no se puede convertir', S.x)

    try {
      const partes = []
      for await (const p of await B.downloadContentFromMessage(media, 'sticker')) partes.push(p)
      const { webp } = await crearSticker(Buffer.concat(partes), 'sticker', args.join(' ').slice(0, 60) || 'Sin nombre', true)
      await sock.sendMessage(chat, { sticker: webp }, { quoted: m })
    } catch (e) {
      console.error('Sticker premium:', e)
      await decir('Falló', '> No se pudo convertir el sticker', S.x)
    }
  }
}
