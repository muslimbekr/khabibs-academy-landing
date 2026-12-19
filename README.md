# KHABIB'S ACADEMY — 5-Day Barber Intensive Landing Page

Self-contained static landing page (`index.html`) for **Habibulloh Sultonov's** 11–15 January offline barber intensive in Tashkent.

## Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `muslimbekr/khabibs-academy-landing`.
2. Framework Preset: **Other** (static HTML — no build command needed).
3. Click **Deploy**.

## Quick Edits in `index.html`

- **5 YouTube Testimonials:** Update `TESTIMONIAL_VIDEOS` near the top of `<script>` with your 5 YouTube URLs or 11-character video IDs.
- **A/B Headline Testing:** Pass `?v=1`, `?v=2`, or `?v=3` in Meta Ads URLs (the active variant is automatically logged to Google Sheets with each lead).
- **Google Sheets Webhook:** Already connected via `GOOGLE_SHEETS_WEBHOOK_URL`.
