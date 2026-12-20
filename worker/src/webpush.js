// Envio de Web Push direto do Worker, sem biblioteca (só a Web Crypto do navegador/Worker).
// 1) VAPID: um "crachá" assinado que prova para o servidor de push quem está mandando.
// 2) Criptografia aes128gcm (RFC 8291): só o celular consegue ler a mensagem.

const enc = new TextEncoder()

export function paraBase64Url(bytes) {
  let bin = ''
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function deBase64Url(texto) {
  const b64 = texto.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((texto.length + 3) % 4)
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

function juntar(...partes) {
  const total = partes.reduce((s, p) => s + p.length, 0)
  const saida = new Uint8Array(total)
  let pos = 0
  for (const p of partes) {
    saida.set(p, pos)
    pos += p.length
  }
  return saida
}

async function hmac(chave, dados) {
  const k = await crypto.subtle.importKey('raw', chave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, dados))
}

// ---------- VAPID ----------
async function tokenVapid(endpoint, chavePrivadaJwk, contato) {
  const { protocol, host } = new URL(endpoint)
  const cabecalho = paraBase64Url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const corpo = paraBase64Url(
    enc.encode(
      JSON.stringify({ aud: `${protocol}//${host}`, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contato }),
    ),
  )
  const chave = await crypto.subtle.importKey('jwk', chavePrivadaJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
  ])
  const assinatura = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, enc.encode(`${cabecalho}.${corpo}`))
  return `${cabecalho}.${corpo}.${paraBase64Url(assinatura)}`
}

// ---------- Criptografia (RFC 8291, aes128gcm) ----------
export async function criptografar(mensagem, p256dh, auth, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const chaveCelular = deBase64Url(p256dh) // 65 bytes
  const segredoAuth = deBase64Url(auth) // 16 bytes

  // par de chaves temporário, só para esta mensagem
  const temporario = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const publicaTemporaria = new Uint8Array(await crypto.subtle.exportKey('raw', temporario.publicKey))
  const publicaCelular = await crypto.subtle.importKey('raw', chaveCelular, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const segredoEcdh = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: publicaCelular }, temporario.privateKey, 256),
  )

  // HKDF em passos (extract + expand de 1 bloco)
  const prkChave = await hmac(segredoAuth, segredoEcdh)
  const infoChave = juntar(enc.encode('WebPush: info\0'), chaveCelular, publicaTemporaria)
  const ikm = await hmac(prkChave, juntar(infoChave, new Uint8Array([1])))
  const prk = await hmac(salt, ikm)
  const cek = (await hmac(prk, juntar(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16)
  const nonce = (await hmac(prk, juntar(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12)

  const texto = juntar(enc.encode(mensagem), new Uint8Array([2])) // 2 = último (e único) bloco
  const chaveAes = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt'])
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, chaveAes, texto))

  const tamanhoRegistro = new Uint8Array([0, 0, 16, 0]) // 4096
  return juntar(salt, tamanhoRegistro, new Uint8Array([publicaTemporaria.length]), publicaTemporaria, cifrado)
}

// Manda a notificação. Devolve o status HTTP do servidor de push (201 = ok; 404/410 = inscrição vencida)
export async function enviarPush(inscricao, mensagem, env) {
  const corpo = await criptografar(mensagem, inscricao.keys.p256dh, inscricao.keys.auth)
  const jwt = await tokenVapid(inscricao.endpoint, JSON.parse(env.VAPID_PRIVADA), env.VAPID_CONTATO)
  const resposta = await fetch(inscricao.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLICA}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '120',
      Urgency: 'high',
    },
    body: corpo,
  })
  return resposta.status
}

export { tokenVapid }
