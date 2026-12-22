import * as baileysPkg from 'baileys'
import pino from 'pino'
import readline from 'readline'
import { readdirSync, rmSync } from 'fs'
import config from './config.js'
import * as db from './lib/db.js'
import { iniciarBanco } from './lib/banco.js'
import { aJid } from './lib/jid.js'
import { empezar, continuar } from './lib/registro.js'

const B = baileysPkg.default?.useMultiFileAuthState ? baileysPkg.default : baileysPkg
const makeWASocket = typeof baileysPkg.default === 'function' ? baileysPkg.default : B.makeWASocket

const comandos = new Map()
for (const f of readdirSync('./plugins').filter(f => f.endsWith('.js'))) {
  const { default: p } = await import(`./plugins/${f}`)
  for (const c of p.command) comandos.set(c, p)
}

const preguntar = q => new Promise(res => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  rl.question(q, a => (rl.close(), res(a)))
})

let canal = ''
let canalNombre = config.canal.nombre
let intentos = 0

function leer(m) {
  const msg = m.message?.ephemeralMessage?.message || m.message?.viewOnceMessage?.message || m.message
  const nativo = msg?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (nativo) {
    try { return JSON.parse(nativo).id || '' } catch { return '' }
  }
  return msg?.conversation || msg?.extendedTextMessage?.text || msg?.imageMessage?.caption || msg?.videoMessage?.caption || msg?.buttonsResponseMessage?.selectedButtonId || msg?.listResponseMessage?.singleSelectReply?.selectedRowId || ''
}

async function manejar(sock, m) {
  const chat = m.key.remoteJid
  if (!m.message || m.key.fromMe || !chat || chat.endsWith('@newsletter') || chat === 'status@broadcast') return
  const text = leer(m).trim()

  const grupo = chat.endsWith('@g.us')
  const sender = await aJid(sock, grupo ? m.key.participant : chat, grupo ? m.key.participantAlt : m.key.remoteJidAlt, chat)
  const ctx = { sock, m, chat, sender, text, canalJid: () => canal }

  for (const plugin of new Set(comandos.values())) {
    if (plugin.antes && (await plugin.antes(ctx))) return
  }
  if (!text) return

  const esComando = text.startsWith(config.prefijo)
  const [nombre = '', ...args] = esComando ? text.slice(config.prefijo.length).trim().split(/\s+/) : []
  const cmd = comandos.get(nombre.toLowerCase())

  const p = await db.paso(sender)
  if (p && p.chat === chat && !esComando) return continuar(ctx, p)
  if (!cmd) return
  if (!(await db.usuario(sender))) return empezar(ctx)
  await cmd.run({ ...ctx, args, comando: nombre.toLowerCase(), comandos })
}

async function iniciar() {
  const { state, saveCreds } = await B.useMultiFileAuthState(config.sesion)
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: B.Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false
  })
  sock.ev.on('creds.update', saveCreds)

  const enviar = sock.sendMessage.bind(sock)
  sock.sendMessage = (jid, content, options) => {
    if (canal && !jid.endsWith('@newsletter') && !content.react && !content.delete) {
      content = {
        ...content,
        contextInfo: {
          ...content.contextInfo,
          isForwarded: true,
          forwardingScore: 1,
          forwardedNewsletterMessageInfo: { newsletterJid: canal, newsletterName: canalNombre, serverMessageId: 1 }
        }
      }
    }
    return enviar(jid, content, options)
  }

  if (!state.creds.registered) {
    const numero = (config.numeroBot || await preguntar('Número del bot con código de país: ')).replace(/\D/g, '')
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(numero, config.codigo)
        console.log(`Código de vinculación: ${code.slice(0, 4)}-${code.slice(4)}`)
      } catch (e) {
        console.error('No se pudo pedir el código:', e.message)
      }
    }, 3000)
  }

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      intentos = 0
      console.log(`${config.nombre} conectado`)
      try {
        const invite = config.canal.link.split('/channel/')[1]
        const meta = await sock.newsletterMetadata('invite', invite)
        canal = meta?.id || ''
        canalNombre = meta?.name || meta?.thread_metadata?.name?.text || config.canal.nombre
        console.log('Canal:', canal || 'no encontrado')
      } catch (e) {
        console.error('Canal:', e.message)
      }
    }
    if (connection === 'close') {
      if (lastDisconnect?.error?.output?.statusCode === B.DisconnectReason.loggedOut) {
        rmSync(config.sesion, { recursive: true, force: true })
        console.log('Sesión cerrada, vuelve a iniciar')
        process.exit(1)
      }
      setTimeout(iniciar, Math.min(30000, 2000 * 2 ** intentos++))
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) await manejar(sock, m).catch(e => console.error(e))
  })
}

function mantenerProcesoVivo() {
  setInterval(() => {}, 60000)
  process.on('uncaughtException', e => console.error(e))
  process.on('unhandledRejection', e => console.error(e))
}

mantenerProcesoVivo()
await db.iniciarDB()
await iniciarBanco()
await iniciar()
