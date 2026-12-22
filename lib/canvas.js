import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { existsSync } from 'fs'
import config from '../config.js'

for (const d of ['/system/fonts', '/usr/share/fonts']) if (existsSync(d)) GlobalFonts.loadFontsFromDir(d)
const familia = ['Roboto', 'DejaVu Sans', 'Noto Sans'].find(f => GlobalFonts.has(f)) || GlobalFonts.families[0]?.family || 'sans-serif'

export async function bienvenida(foto, datos) {
  const c = createCanvas(1000, 560)
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 1000, 560)
  g.addColorStop(0, '#0b0b1a')
  g.addColorStop(0.5, '#2a0f3d')
  g.addColorStop(1, '#5a0f2e')
  x.fillStyle = g
  x.fillRect(0, 0, 1000, 560)
  x.fillStyle = 'rgba(255,255,255,0.05)'
  for (const [a, b, r] of [[90, 80, 160], [930, 480, 220], [820, 60, 90]]) {
    x.beginPath()
    x.arc(a, b, r, 0, Math.PI * 2)
    x.fill()
  }
  x.strokeStyle = '#d9b36c'
  x.lineWidth = 3
  x.strokeRect(24, 24, 952, 512)

  x.save()
  x.beginPath()
  x.arc(500, 190, 115, 0, Math.PI * 2)
  x.clip()
  let img = null
  if (foto) img = await loadImage(foto).catch(() => null)
  if (img) {
    const lado = Math.min(img.width, img.height)
    x.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 385, 75, 230, 230)
  } else {
    x.fillStyle = '#3b2a55'
    x.fillRect(385, 75, 230, 230)
    x.fillStyle = '#fff'
    x.textAlign = 'center'
    x.font = `110px "${familia}"`
    x.fillText(datos.nombre[0].toUpperCase(), 500, 230)
  }
  x.restore()
  x.lineWidth = 7
  x.beginPath()
  x.arc(500, 190, 119, 0, Math.PI * 2)
  x.stroke()

  x.textAlign = 'center'
  x.fillStyle = '#d9b36c'
  x.font = `30px "${familia}"`
  x.fillText('BIENVENIDO A ' + config.nombre.toUpperCase(), 500, 360)
  x.fillStyle = '#fff'
  x.font = `bold 56px "${familia}"`
  x.fillText(datos.nombre, 500, 430, 880)
  x.font = `28px "${familia}"`
  x.fillText(datos.detalle, 500, 485, 880)
  return c.toBuffer('image/png')
}

export function alerta(nombre) {
  const c = createCanvas(1000, 420)
  const x = c.getContext('2d')
  x.fillStyle = '#8b0000'
  x.fillRect(0, 0, 1000, 420)
  x.strokeStyle = '#ff3b3b'
  x.lineWidth = 16
  x.strokeRect(20, 20, 960, 380)
  x.textAlign = 'center'
  x.fillStyle = '#fff'
  x.font = `bold 90px "${familia}"`
  x.fillText('ADVERTENCIA', 500, 160)
  x.font = `40px "${familia}"`
  x.fillText('Vas a eliminar tu cuenta', 500, 250)
  x.fillText(nombre, 500, 320, 880)
  return c.toBuffer('image/png')
}
