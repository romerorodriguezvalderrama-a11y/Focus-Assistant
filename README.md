# Focus Assistant

Focus Assistant is a conversational email triage app. You connect Gmail, say what matters, run a scan when you want one, and correct anything the assistant got wrong. Corrections update your preferences so the next scan improves.

This first version is a working product slice for **Free** and **Plus**. Premium and Super appear on the Plans page and are not available yet.

## What it does

- First-run privacy notice, then onboarding: connect Gmail, a few questions, a sample scan, and how to correct results
- On-demand scan that labels each message high, medium, or low, with a reason
- Log with filters and one-tap corrections: **This was actually important**, **Always mute this sender**, and **Always mute this topic**
- Chat that saves preferences in plain language
- Usage limits, log retention, quiet hours, and digests that differ by plan
- A light sponsor note on Free only
- Settings to review privacy, disconnect Gmail, and delete stored data

Sample mail is used until Gmail is configured. The interface labels that mail as sample data.

## Plans in this version

| | Free | Plus |
| --- | --- | --- |
| Sources | 1 Gmail account | 1 email + 1 Google account |
| Scans | 2 per day | 12 per day, Monday–Friday |
| Chat | 15 messages per day | 60 messages per day |
| Log | Clears every day | Work week; cleared Saturday; no scans on Sunday |
| Ads | Light sponsor note | None |

The full Free / Plus / Premium / Super comparison lives on the Plans page.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43127](http://127.0.0.1:43127).

Local data is stored in `.pglite/`. Delete that folder if you want a fresh start.

## Optional credentials

The app runs without these. Add them when you want live model classification or a later Gmail connection:

- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — reserved for Gmail OAuth. Until a live mailbox handshake is finished, **Connect Gmail** attaches a sample inbox.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` — classification and chat. Until one is set, a local classifier and preference parser run instead.

OAuth tokens are encrypted before they are stored. The app never asks for or stores a mail password.

## Stack

Next.js App Router, TypeScript, Tailwind, shadcn/ui, and Postgres (PGlite when `DATABASE_URL` is unset).
