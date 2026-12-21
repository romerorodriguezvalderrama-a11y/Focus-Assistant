# Hermes Help

Hermes Help is a conversational email triage app. You connect Gmail, say what matters, run a scan when you want one, and correct anything the assistant got wrong. Corrections update your preferences so the next scan improves.

This version includes **Free**, **Plus**, **Premium**, and **Super**. Plan switches in the preview are not charged.

## What it does

- First-run privacy notice, then onboarding: connect Gmail, a few questions, a sample scan, and how to correct results
- On-demand scan that labels each message high, medium, or low, with a reason
- Tartarus with filters and one-tap corrections: **This was actually important**, **Always mute this sender**, and **Always mute this topic**
- **Automatic monitoring** applies saved rules and promoted watches on every scan, without using the on-demand quota
- On-demand **Check Tartarus** so you can ask Hermes to look for a sender, topic, keyword, or recently filtered mail
- One-click **Watch for this automatically from now on** after a Tartarus check, which adds a rule for later scans
- Chat that saves preferences in plain language, and can also run a Tartarus check
- Usage limits, Tartarus retention, quiet hours, and digests that differ by plan
- A light sponsor note on Free only
- Settings to review privacy, disconnect Gmail, and delete stored data

Until Google OAuth is configured, local development uses a built-in viewer and sample mail. The interface labels that mail as sample data.

## Plans in this version

| | Free | Plus | Premium | Super |
| --- | --- | --- | --- | --- |
| Sources | 1 Gmail account | 1 email + 1 Google account | Email + Google account | Multiple accounts |
| Scans | 2 per day | 12 per day, Monday–Friday | 48 per day | 96 per day |
| Chat | 15 messages per day | 60 messages per day | 200 messages per day | 400 messages per day |
| On-demand Tartarus checks | 5 per week | 20 per week | Unlimited | Unlimited |
| Automatic monitoring | Saved rules on every scan | Saved rules on every scan | Saved rules on every scan | Saved rules on every scan |
| Tartarus | Clears every day | Work week; cleared Saturday; no scans on Sunday | Current month | About 6 months |
| Ads | Light sponsor note | None | None | None |

The full Free / Plus / Premium / Super comparison lives on the Plans page.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43127](http://127.0.0.1:43127).

Local development still opens the signed-in app automatically. To preview the public landing page locally or on Vercel, open [`/landing`](http://127.0.0.1:43127/landing). Signed-out visitors on Vercel see that landing page at `/`. Privacy Policy and Terms of Service stay public at `/privacy` and `/terms`.

Local data is stored in `.pglite/` when `DATABASE_URL` is unset. Delete that folder if you want a fresh start.

Local development does not need Google sign-in. The app opens as a local viewer so you can try onboarding, sample scans, and corrections immediately.

To try Google sign-in locally, copy `.env.example` to `.env.local`, fill in the Google values, and add this redirect URI in Google Cloud Console:

```text
http://127.0.0.1:43127/api/auth/google/callback
```

## Deploy on Vercel

You can deploy first, copy the live URL, and then add credentials.

1. Import this repository into Vercel.
2. Attach a hosted Postgres database (Neon, Supabase, or Vercel Postgres).
3. Deploy. The first deploy succeeds even before environment variables are added. The live site shows a setup screen instead of a sign-in error.
4. Copy the live URL, which looks like `https://<your-app>.vercel.app`.
5. Add the environment variables below, then redeploy if Vercel asks you to.
6. Create a Google OAuth client and paste the callback URI from the next section.

### Environment variables to add in Vercel

Add these in **Project → Settings → Environment Variables** for Production (and Preview, if you use preview URLs):

| Name | Required | What to paste |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Pooled Postgres URL from Neon, Supabase, or Vercel Postgres |
| `GOOGLE_CLIENT_ID` | Yes, for real users | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes, for real users | Google OAuth client secret |
| `AUTH_SECRET` | Recommended | Long random string, for example from `openssl rand -base64 32` |
| `APP_URL` | Recommended | `https://<your-app>.vercel.app` with no trailing slash |
| `DATABASE_URL_UNPOOLED` | Optional | Direct/unpooled Postgres URL, used for migrations when the host provides one |
| `OPENAI_API_KEY` | Optional | Live classification and chat |
| `ANTHROPIC_API_KEY` | Optional | Live classification and chat, if you are not using OpenAI |

Vercel Postgres and Neon often also create `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING`. The app accepts those names if `DATABASE_URL` is missing.

Use the **pooled** URL for `DATABASE_URL`. Hosted providers should include SSL, usually `sslmode=require`. The app turns SSL on for remote databases even if that parameter is missing.

### Google OAuth callback URI

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an OAuth client of type **Web application**.

Authorized JavaScript origins:

```text
https://<your-app>.vercel.app
```

Authorized redirect URI — paste this exact path:

```text
https://<your-app>.vercel.app/api/auth/google/callback
```

Also enable the **Gmail API** for the same Google Cloud project. On the OAuth consent screen, add your Google account as a test user while the app is in Testing.

After the variables are saved, open the live URL and choose **Continue with Google**. Sign-in asks only for name and email. **Connect Gmail** later asks for read-only mailbox access.

If you use a custom domain, replace `<your-app>.vercel.app` with that domain in `APP_URL`, the JavaScript origin, and the redirect URI.

## Optional credentials

- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Google sign-in and Gmail OAuth. Until both are set on Vercel, the site shows setup instructions. Locally, **Connect Gmail** attaches a sample inbox.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` — classification and chat. Until one is set, a local classifier and preference parser run instead.

OAuth tokens are encrypted before they are stored. The app never asks for or stores a mail password.

## Stack

Next.js App Router, TypeScript, Tailwind, shadcn/ui, signed Google session cookies, and Postgres (PGlite locally when `DATABASE_URL` is unset).
