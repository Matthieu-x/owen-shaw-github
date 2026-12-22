const BASE_USD = 20
const datos = 'AD:EUR AE:AED AF:AFN AG:XCD AI:XCD AL:ALL AM:AMD AO:AOA AR:ARS AS:USD AT:EUR AU:AUD AW:AWG AZ:AZN BA:BAM BB:BBD BD:BDT BE:EUR BF:XOF BG:EUR BH:BHD BI:BIF BJ:XOF BM:BMD BN:BND BO:BOB BR:BRL BS:BSD BT:BTN BW:BWP BY:BYN BZ:BZD CA:CAD CD:CDF CF:XAF CG:XAF CH:CHF CI:XOF CK:NZD CL:CLP CM:XAF CN:CNY CO:COP CR:CRC CU:CUP CV:CVE CW:XCG CY:EUR CZ:CZK DE:EUR DJ:DJF DK:DKK DM:XCD DO:DOP DZ:DZD EC:USD EE:EUR EG:EGP EH:MAD ER:ERN ES:EUR ET:ETB FI:EUR FJ:FJD FK:FKP FM:USD FO:DKK FR:EUR GA:XAF GB:GBP GD:XCD GE:GEL GF:EUR GG:GBP GH:GHS GI:GIP GL:DKK GM:GMD GN:GNF GP:EUR GQ:XAF GR:EUR GT:GTQ GU:USD GW:XOF GY:GYD HK:HKD HN:HNL HR:EUR HT:HTG HU:HUF ID:IDR IE:EUR IL:ILS IM:GBP IN:INR IQ:IQD IR:IRR IS:ISK IT:EUR JE:GBP JM:JMD JO:JOD JP:JPY KE:KES KG:KGS KH:KHR KI:AUD KM:KMF KN:XCD KP:KPW KR:KRW KW:KWD KY:KYD KZ:KZT LA:LAK LB:LBP LC:XCD LI:CHF LK:LKR LR:LRD LS:LSL LT:EUR LU:EUR LV:EUR LY:LYD MA:MAD MC:EUR MD:MDL ME:EUR MG:MGA MH:USD MK:MKD ML:XOF MM:MMK MN:MNT MO:MOP MP:USD MQ:EUR MR:MRU MS:XCD MT:EUR MU:MUR MV:MVR MW:MWK MX:MXN MY:MYR MZ:MZN NA:NAD NC:XPF NE:XOF NG:NGN NI:NIO NL:EUR NO:NOK NP:NPR NR:AUD NU:NZD NZ:NZD OM:OMR PA:USD PE:PEN PF:XPF PG:PGK PH:PHP PK:PKR PL:PLN PR:USD PS:ILS PT:EUR PW:USD PY:PYG QA:QAR RE:EUR RO:RON RS:RSD RU:RUB RW:RWF SA:SAR SB:SBD SC:SCR SD:SDG SE:SEK SG:SGD SI:EUR SK:EUR SL:SLE SM:EUR SN:XOF SO:SOS SR:SRD SS:SSP ST:STN SV:USD SX:XCG SY:SYP SZ:SZL TC:USD TD:XAF TG:XOF TH:THB TJ:TJS TL:USD TM:TMT TN:TND TO:TOP TR:TRY TT:TTD TV:AUD TW:TWD TZ:TZS UA:UAH UG:UGX US:USD UY:UYU UZ:UZS VA:EUR VC:XCD VE:VES VG:USD VI:USD VN:VND VU:VUV WS:WST XK:EUR YE:YER YT:EUR ZA:ZAR ZM:ZMW ZW:ZWG'
const paises = Object.fromEntries(datos.split(' ').map(x => x.split(':')))
const alias = { usa: 'US', eeuu: 'US', eua: 'US', inglaterra: 'GB', escocia: 'GB', gales: 'GB', uk: 'GB', holanda: 'NL', corea: 'KR', 'corea del sur': 'KR', 'corea del norte': 'KP', dominicana: 'DO', 'republica checa': 'CZ', 'costa de marfil': 'CI', birmania: 'MM', myanmar: 'MM', palestina: 'PS', 'hong kong': 'HK', macao: 'MO', 'republica del congo': 'CG', congo: 'CG', 'republica democratica del congo': 'CD', vaticano: 'VA', turquia: 'TR', bosnia: 'BA', 'cabo verde': 'CV', suazilandia: 'SZ', 'timor oriental': 'TL' }

const limpiar = t => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/&/g, 'y').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim()
const es = new Intl.DisplayNames(['es'], { type: 'region' })
const en = new Intl.DisplayNames(['en'], { type: 'region' })
const indice = new Map()
for (const c of Object.keys(paises)) {
  indice.set(limpiar(es.of(c)), c)
  indice.set(limpiar(en.of(c)), c)
  indice.set(c.toLowerCase(), c)
}
for (const [n, c] of Object.entries(alias)) indice.set(n, c)

export const buscarPais = texto => {
  const c = indice.get(limpiar(texto))
  return c ? { codigo: c, nombre: es.of(c), moneda: paises[c] } : null
}

let cache = { hora: 0, tasas: { USD: 1, HNL: 26.5 } }

async function tasas() {
  if (Date.now() - cache.hora < 43200000) return cache.tasas
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(6000) })
    const d = await r.json()
    if (d.result === 'success') cache = { hora: Date.now(), tasas: d.rates }
  } catch {}
  return cache.tasas
}

export async function tasa(m) {
  return (await tasas())[m] || 0
}

export async function bono(pais) {
  const m = buscarPais(pais)?.moneda || 'USD'
  const tasa = (await tasas())[m]
  if (!tasa) return { moneda: 'USD', saldo: BASE_USD }
  const v = BASE_USD * tasa
  const paso = 10 ** Math.floor(Math.log10(v))
  return { moneda: m, saldo: Math.round(v / paso) * paso }
}

export const dinero = ({ saldo, moneda }) => `${Number(saldo).toLocaleString('es-HN')} ${moneda}`
