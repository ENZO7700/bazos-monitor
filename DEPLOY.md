# Produkčný deploy checklist

Tento dokument popisuje kroky na nasadenie Bazoš Monitor PWA do produkcie.

## 1. Neon PostgreSQL

**CLI:**

```bash
npx neonctl auth
npx neonctl projects create --name bazos-monitor
npx neonctl connection-string --project-id <id>
```

**Web:** [neon.tech](https://neon.tech) → vytvor projekt → skopíruj connection string s `?sslmode=require`

Lokálne overenie pred deployom:

```bash
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="..." npm run db:seed
```

## 2. Vercel deploy (CLI)

```bash
vercel link
vercel env add DATABASE_URL production
vercel env add CRON_SECRET production
vercel env add NEXT_PUBLIC_VAPID_PUBLIC_KEY production
vercel env add VAPID_PRIVATE_KEY production
vercel env add VAPID_SUBJECT production
vercel deploy --prod
```

Build command (`npm run build`) už obsahuje migráciu:

```bash
prisma generate && prisma migrate deploy && next build
```

**Poznámka:** Ak si predtým používal `db push` na existujúcej DB, baseline migráciu:

```bash
npx prisma migrate resolve --applied 20260307200000_init
```

## 3. Povinné env premenné (produkcia)

| Premenná | Popis |
|----------|-------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `CRON_SECRET` | Náhodný reťazec (min. 32 znakov) pre cron a `/api/poll` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Verejný VAPID kľúč pre push |
| `VAPID_PRIVATE_KEY` | Súkromný VAPID kľúč |
| `VAPID_SUBJECT` | `mailto:tvoj@email.sk` |

Vygeneruj secrets:

```bash
openssl rand -base64 32          # CRON_SECRET
npx web-push generate-vapid-keys # VAPID
```

Šablóna: [`.env.production.example`](.env.production.example)

## 4. GitHub Actions cron (každých 10 min) — odporúčané

Workflow: [`.github/workflows/cron-poll.yml`](.github/workflows/cron-poll.yml)

Nastav repo secrets cez CLI:

```bash
gh secret set CRON_SECRET --body "TVOJ_CRON_SECRET"
gh secret set PRODUCTION_URL --body "https://tvoja-app.vercel.app"
gh workflow run cron-poll.yml
```

Vercel Hobby cron (`vercel.json`) zostáva ako záloha 1× denne.

Alternatíva: [cron-job.org](https://cron-job.org) — `GET /api/cron/poll-rss` s `Authorization: Bearer CRON_SECRET`.

Overenie:

```bash
curl -H "Authorization: Bearer TVOJ_CRON_SECRET" \
  https://TVOJA-DOMENA.vercel.app/api/cron/poll-rss
```

## 5. Health check

```bash
curl https://TVOJA-DOMENA.vercel.app/api/health
```

Očakávaná odpoveď: `{"status":"ok","database":"connected"}`

## 6. PWA assets pred deployom

```bash
npm run pwa:assets
git add public/icons public/screenshots
```

## 7. Lighthouse PWA audit

Po HTTPS deployi:

```bash
PRODUCTION_URL=https://tvoja-app.vercel.app npm run pwa:lighthouse
```

Alebo Chrome DevTools → Lighthouse → Progressive Web App.

## 8. Go-live checklist

- [ ] HTTPS deploy na Vercel
- [ ] `DATABASE_URL` + `CRON_SECRET` nastavené
- [ ] `prisma migrate deploy` úspešné (v build)
- [ ] `npm run db:seed` (default watches)
- [ ] GitHub Actions cron + secrets
- [ ] VAPID keys (ak chceš push)
- [ ] Lighthouse PWA installable
- [ ] `/api/health` vracia OK
- [ ] Manuálny poll z Dashboardu funguje (server action)
- [ ] PWA inštalácia na mobile/desktop

## 9. Bezpečnosť

- `POST /api/poll` vyžaduje `Authorization: Bearer CRON_SECRET` v produkcii
- Manuálne obnovenie z UI používa server action (secret nie je v prehliadači)
- Cron endpoint odmietne požiadavky bez platného secretu v produkcii
