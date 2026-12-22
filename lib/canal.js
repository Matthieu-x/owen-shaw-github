import * as baileysPkg from 'baileys'

const B = baileysPkg.default?.generateWAMessageContent ? baileysPkg.default : baileysPkg

async function enviarImagen(sock, jid, imagen, caption) {
  const contenido = await B.generateWAMessageContent({ image: imagen, caption }, { upload: sock.waUploadToServer, jid })
  const id = B.generateMessageIDV2(sock.user?.id)
  const espera = sock.waitForMessage(id, 20000)
  await sock.sendNode({
    tag: 'message',
    attrs: { to: jid, id, type: 'media' },
    content: [{ tag: 'plaintext', attrs: { mediatype: 'image' }, content: B.proto.Message.encode(contenido).finish() }]
  })
  const ack = await espera
  if (!ack || ack.attrs?.error) throw new Error(`WhatsApp rechazó la imagen (${ack?.attrs?.error || 'sin respuesta'})`)
}

export async function publicar(sock, jid, texto, imagen) {
  if (!jid) throw new Error('No se encontró el canal')
  if (imagen) {
    try {
      await enviarImagen(sock, jid, imagen, texto)
      return 'con foto'
    } catch (e) {
      console.error('Canal:', e.message)
    }
  }
  await sock.sendMessage(jid, { text: texto })
  return 'solo texto'
}
