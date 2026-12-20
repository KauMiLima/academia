# academia-alarme

Servidor que faz o alarme do descanso tocar **com a tela bloqueada**.
O app avisa a hora em que o descanso termina e, nessa hora, este Worker manda
uma notificação push para o celular.

## Publicar (uma vez só)

```bash
cd worker
npm install
npx wrangler login                 # se ainda não estiver logado
cat .vapid-privada.json | npx wrangler secret put VAPID_PRIVADA
npx wrangler deploy
```

O endereço vai ser `https://academia-alarme.<seu-subdominio>.workers.dev`.
Ele precisa ser o mesmo que está em `src/config.js` do app.

## Chaves VAPID

- A **pública** está no `wrangler.toml` e no `src/config.js` do app.
- A **privada** está em `.vapid-privada.json` (fora do git). Não compartilhe.
