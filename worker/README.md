# academia-alarme

Servidor da academia (Cloudflare Worker):

- **Alarme com a tela bloqueada:** o app avisa a hora em que o descanso termina e,
  nessa hora, o Worker manda uma notificação push para o celular.
- **Login com o Google + sincronização:** os dados de cada pessoa ficam salvos na nuvem
  (um Durable Object "Conta" por pessoa).

## Publicar

```bash
cd worker
npm install
npx wrangler login                 # se ainda não estiver logado
cat .vapid-privada.json | npx wrangler secret put VAPID_PRIVADA      # só na primeira vez
cat .sessao-segredo.txt | npx wrangler secret put SESSAO_SEGREDO     # só na primeira vez
npx wrangler deploy
```

O endereço é `https://academia-alarme.<seu-subdominio>.workers.dev`
e precisa ser o mesmo de `src/config.js` do app.

## Login com o Google

1. Em https://console.cloud.google.com → APIs e serviços → Credenciais → Criar credenciais →
   ID do cliente OAuth → tipo **Aplicativo da Web**.
2. Em **Origens JavaScript autorizadas**, coloque o endereço do app na Vercel (ex.: `https://academia-xxx.vercel.app`).
3. Copie o **ID do cliente** e cole em `GOOGLE_CLIENT_ID` (aqui no `wrangler.toml`) e em `src/config.js`.

## Segredos (fora do git)

- `.vapid-privada.json`: chave privada das notificações.
- `.sessao-segredo.txt`: assina os tokens de login.
Não compartilhe esses arquivos.
