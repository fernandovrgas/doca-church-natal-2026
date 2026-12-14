# Presente para Jesus · Especial de Natal VIDA · Doca Church

Três telas para o culto de 20/12 às 19h:

| Rota | Para quê |
|---|---|
| `/` | Página do celular (QR Code): a pessoa escreve a mensagem para Jesus |
| `/telao` | Telão 1920×1080: mostra as mensagens aprovadas ao vivo. Tecla **F** liga a tela cheia |
| `/admin` | Painel de aprovação (PIN): toda mensagem chega **pendente** e só vai ao telão depois de **Aprovar** |

Next.js (App Router) + TypeScript + Tailwind, Upstash Redis (Vercel Marketplace). O telão atualiza por polling a cada 3 s.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha ADMIN_PIN
npm run dev
```

Sem as variáveis do Redis, o app usa memória do processo (só em desenvolvimento).

## Variáveis de ambiente

- `ADMIN_PIN`: PIN do `/admin`.
- `KV_REST_API_URL` e `KV_REST_API_TOKEN`: vêm do Upstash (`vercel install upstash`, depois `vercel env pull .env.local`).
- Opcional: `RATE_DISPOSITIVO` (padrão 3/min por aparelho) e `RATE_IP` (padrão 60/min por IP).

## Testes e QR Code

```bash
ADMIN_PIN=... SITE_URL=https://seu-app.vercel.app npm run seed     # 30 mensagens de teste, aprovadas aos poucos
ADMIN_PIN=... SITE_URL=https://seu-app.vercel.app npm run unseed   # apaga só as de teste
npm run qr -- https://seu-app.vercel.app                           # out/qr-presente-para-jesus.png (3000×3000)
```

## Dados (Redis, prefixo `vida2026:`)

`msg:<id>` (hash), `msgs` (zset por data de envio), `aprovadas` (zset por data de aprovação, o que o telão consulta).
