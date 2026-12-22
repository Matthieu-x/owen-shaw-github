export const S = { flor: 'ꕥ', alt: '〄', ok: '✰', nota: '✐', x: '✖', rombo: '〄', brillo: '✰' }

export const bloque = (titulo, lineas, icono = S.flor) => `${icono} *${titulo}*\n\n${lineas.join('\n')}`

export const conFoto = (sock, chat, url, texto, extra = {}, quoted) =>
  sock.sendMessage(chat, url ? { image: { url }, caption: texto, ...extra } : { text: texto, ...extra }, { quoted })
