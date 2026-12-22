import * as baileysPkg from 'baileys'
import config from '../config.js'
import { randomBytes } from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const B = baileysPkg.default?.proto ? baileysPkg.default : baileysPkg
const correr = promisify(execFile)
const ffmpeg = await import('@ffmpeg-installer/ffmpeg').then(m => m.default.path).catch(() => 'ffmpeg')
export const MAXIMO = 25

function parchar() {
  const M = B.proto.Message
  const S = M.StickerMessage
  if (M.__audioSticker || S.encode({ audioMessage: { seconds: 1 } }).finish().length) return
  const sticker = S.encode
  S.encode = function (msg, writer) {
    const w = sticker.call(this, msg, writer)
    if (msg.audioMessage) M.AudioMessage.encode(msg.audioMessage, w.uint32(210).fork()).ldelim()
    return w
  }
  M.__audioSticker = true
}

async function convertir(buffer, entrada, salida, args) {
  const id = randomBytes(6).toString('hex')
  const a = path.join(os.tmpdir(), `${id}.${entrada}`)
  const b = path.join(os.tmpdir(), `${id}_out.${salida}`)
  try {
    await fs.writeFile(a, buffer)
    await correr(ffmpeg, ['-y', '-i', a, ...args, b])
    return await fs.readFile(b)
  } finally {
    await fs.unlink(a).catch(() => {})
    await fs.unlink(b).catch(() => {})
  }
}

function exif(webp, nombre, premium) {
  if (webp.toString('ascii', 8, 12) !== 'WEBP') return webp
  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'owen.shaw', 'sticker-pack-name': `Bot: ${config.nombre}\nCreador: ${config.creador}\nNombre: ${nombre}`, 'sticker-pack-publisher': '', emojis: [], ...(premium && { premium: 1 }) }))
  const datos = Buffer.alloc(26)
  datos.write('MM')
  datos.writeUInt16BE(42, 2)
  datos.writeUInt32BE(8, 4)
  datos.writeUInt16BE(1, 8)
  datos.writeUInt16BE(0x5741, 10)
  datos.writeUInt16BE(7, 12)
  datos.writeUInt32BE(json.length, 14)
  datos.writeUInt32BE(26, 18)
  return armar(webp, Buffer.concat([datos, json]))
}

function armar(webp, datos) {
  const trozos = []
  let i = 12
  let vp8x = null
  while (i + 8 <= webp.length) {
    const nombre = webp.toString('ascii', i, i + 4)
    const fin = i + 8 + webp.readUInt32LE(i + 4) + (webp.readUInt32LE(i + 4) % 2)
    const trozo = Buffer.from(webp.subarray(i, fin))
    if (nombre === 'VP8X') vp8x = trozo
    if (nombre !== 'EXIF') trozos.push(trozo)
    i = fin
  }
  if (!vp8x) {
    vp8x = Buffer.alloc(18)
    vp8x.write('VP8X')
    vp8x.writeUInt32LE(10, 4)
    vp8x[8] = 0x10
    vp8x.writeUIntLE(511, 12, 3)
    vp8x.writeUIntLE(511, 15, 3)
    trozos.unshift(vp8x)
  }
  vp8x[8] |= 0x08
  const cabeza = Buffer.alloc(8)
  cabeza.write('EXIF')
  cabeza.writeUInt32LE(datos.length, 4)
  trozos.push(cabeza, datos, Buffer.alloc(datos.length % 2))
  const cuerpo = Buffer.concat(trozos)
  const riff = Buffer.alloc(12)
  riff.write('RIFF')
  riff.writeUInt32LE(cuerpo.length + 4, 4)
  riff.write('WEBP', 8)
  return Buffer.concat([riff, cuerpo])
}

const cuadro = 'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1'

export async function crearSticker(buffer, tipo, nombre, premium = false) {
  let webp = buffer
  if (tipo === 'image') webp = await convertir(buffer, 'jpg', 'webp', ['-vf', cuadro, '-c:v', 'libwebp', '-q:v', '80', '-an'])
  if (tipo === 'video') {
    for (const [fps, q] of [[10, 50], [8, 36], [6, 24], [5, 16]]) {
      webp = await convertir(buffer, 'mp4', 'webp', ['-t', String(MAXIMO), '-vf', `fps=${fps},${cuadro}`, '-c:v', 'libwebp', '-q:v', String(q), '-loop', '0', '-an', '-vsync', '0'])
      if (webp.length <= 880 * 1024) break
    }
  }
  return { webp: exif(webp, nombre, premium), animado: tipo === 'video' || webp.includes('ANIM') }
}

export async function crearAudio(sock, buffer, segundos) {
  let ogg
  for (const kbps of [32, 24, 16]) {
    ogg = await convertir(buffer, 'bin', 'ogg', ['-vn', '-t', String(MAXIMO), '-af', 'asetpts=PTS-STARTPTS,aresample=48000:async=1:first_pts=0', '-c:a', 'libopus', '-b:a', `${kbps}k`, '-vbr', 'constrained', '-ac', '1', '-ar', '48000', '-map_metadata', '-1'])
    if (ogg.length <= 128 * 1024) break
  }
  if (ogg.length > 128 * 1024) throw new Error('Audio demasiado pesado')
  const duracion = Math.max(1, Math.min(MAXIMO, Math.ceil(segundos || 5)))
  const { audioMessage } = await B.prepareWAMessageMedia({ audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: false, seconds: duracion }, { upload: sock.waUploadToServer })
  delete audioMessage.waveform
  delete audioMessage.streamingSidecar
  audioMessage.mimetype = 'audio/ogg; codecs=opus'
  audioMessage.seconds = duracion
  audioMessage.ptt = false
  audioMessage.mediaKeyTimestamp = Math.floor(Date.now() / 1000)
  return audioMessage
}

export async function enviarSticker(sock, chat, { webp, animado }, audio) {
  parchar()
  const { stickerMessage } = await B.prepareWAMessageMedia({ sticker: webp }, { upload: sock.waUploadToServer })
  delete stickerMessage.mediaKeyTimestamp
  delete stickerMessage.streamingSidecar
  Object.assign(stickerMessage, { mimetype: 'image/webp', isAnimated: animado, width: 512, height: 512, stickerSentTs: Date.now(), audioMessage: audio })
  await sock.relayMessage(chat, { stickerMessage }, {})
}
