# Glowly Business como PWA (versão web instalável)

O mesmo código do app (Expo / React Native) gera também uma versão web que pode ser
instalada na tela de início do celular. Os builds para Google Play e App Store continuam
funcionando normalmente: nada aqui muda o app nativo.

## O que foi adicionado

| Arquivo | Para quê |
|---|---|
| `public/index.html` | HTML base da versão web: link do manifest, tags do iPhone, registro do service worker |
| `public/manifest.json` | Nome, ícones, cores e modo "tela cheia" do app instalado |
| `public/sw.js` | Service worker: abre rápido e não fica em branco com internet ruim |
| `public/icon-*.png`, `apple-touch-icon.png`, `favicon.ico` | Ícones (gerados de `assets/img/icon.png`) |
| `src/components/InstallAppPrompt.js` | Convite para instalar: passo a passo no iPhone e botão "Instalar" no Android |
| `src/components/MapFrame.web.js` | Mapa da web (MapLibre direto na página; no celular continua no WebView) |
| `src/components/TurnstileWidget.web.js` | CAPTCHA do cadastro na web |
| `src/services/googleSignIn.web.js` | Login com Google na web (redireciona para o Google e volta) |
| `src/services/webPush.js`, `src/api/webPushApi.js` | Notificações na web (Web Push) |
| `vercel.json` | Configuração pronta para publicar na Vercel |

## Testar no computador

```bash
npx expo export -p web
npx serve dist
```

## Publicar (Vercel, plano gratuito)

1. Em vercel.com, **Add New → Project** e importe o repositório `marketplace-admin`.
2. Em **Root Directory**, escolha a pasta `admin`.
3. O `vercel.json` já define o build (`npx expo export -p web`) e a pasta `dist`.
4. Em **Settings → Environment Variables**, crie `EXPO_PUBLIC_API_URL` com a URL da API
   (a mesma do `.env`). Sem ela, o app não acha o backend.
5. (Opcional) Ligue um domínio próprio, ex.: `business.glowly.app`.

## Configurações fora do código

- **CORS no backend:** a API precisa aceitar requisições vindas do domínio do PWA.
  Sem isso, o login falha com erro de rede no navegador.
- **Turnstile (se ativar o CAPTCHA):** adicione o domínio do PWA na lista de domínios
  do widget, no painel da Cloudflare.
- **HTTPS:** obrigatório para instalar e para o service worker (a Vercel já dá HTTPS).
- **Login com Google na web:** no Google Cloud Console → APIs e serviços → Credenciais →
  cliente OAuth do tipo **Web** (o mesmo de `googleWebClientId` no `app.json`), adicione:
  - Origens JavaScript autorizadas: `https://SEU-DOMINIO`
  - URIs de redirecionamento autorizados: `https://SEU-DOMINIO/` (com a barra no final)

  Sem isso o Google mostra "Erro 400: redirect_uri_mismatch".
- **Notificações na web:** cadastre as chaves VAPID no backend (ver
  `marketplace-backend/docs/web-push.md`). Depois, cada pessoa ativa em
  Perfil → Configurações → Notificações.

## Como funciona na web

- **Login com Google:** o botão leva para a tela do Google, que volta para o app com o
  login confirmado (sem popup — popups não funcionam bem no app instalado no iPhone).
- **Notificações:** ligadas em Configurações → Notificações. Chega aviso de novo
  agendamento mesmo com o app fechado, e a Agenda aberta se atualiza sozinha.
- **iPhone:** instalação manual (Safari → Compartilhar → "Adicionar à Tela de Início"); o
  convite dentro do app mostra o passo a passo. Notificações só com o app instalado.

## Atualizações

Cada `expo export` gera arquivos com nomes novos, então quem abrir o app recebe a versão
nova sozinho. Se mudar a estratégia de cache do `public/sw.js`, troque `VERSION` lá dentro.
