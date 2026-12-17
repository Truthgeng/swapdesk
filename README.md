# SwapDesk

**Swap quotes for every gadget seller, from Computer Village stalls to Instagram shops.**

In Nigeria, most phone upgrades are swaps: you bring your old phone, add money, and leave with a newer one. Today that happens in DMs, on calls and across the counter. The customer sends photos, waits for "how much is your own?", the vendor guesses, the price changes at the shop, and both sides waste a trip.

SwapDesk gives any gadget seller one swap link: a walk-in shop, a market stall like Computer Village, or a seller on Instagram, WhatsApp, X, TikTok, Jiji or their own website. They share it in their bio or status, or as the QR poster on the counter:

1. The customer sees the phones, iPads and MacBooks in stock, with specs and price, in English or Pidgin.
2. They pick one and answer 8 quick questions about their own phone (model, storage, battery health, screen, body, Face ID or fingerprint, iCloud or Google account, past repairs, box).
3. They see both phones side by side, then the top-up they pay, with every deduction explained.
4. They get a quote link with a short code (like `#J25WCP`) that holds for 48 hours and opens on WhatsApp with a preview card.
5. They come to the shop, pay the top-up and pick up the phone. The vendor marks the swap done with the IMEI of the device going home, and the customer gets a receipt.

A customer can also get a cash offer instead of a swap, or tell the shop about a model it doesn't price yet. Vendors add real photos of each gadget, each item has a shareable story card, the shop has a printable QR poster, and the desk shows the week's quotes, deals closed and most asked-for gadgets. New vendors get a setup checklist and a PIN recovery code, and a spam guard limits how many quotes one person can send a shop in an hour.

The vendor sets their own prices: what they pay for each clean model and storage, what they take off for each fault (in naira or %), the lowest they'll ever value a phone at, and how quotes round.

## Try it

- Customer side: open `/s/two-truths-shop` (a sample shop in Asaba).
- Vendor side: `/vendor/login` with shop `two-truths-shop` and PIN `2468`.
- New vendor: `/start` sets up a shop in two minutes.

The sample shop is made up, but its prices are real Nigerian market prices checked on Dec 16, 2026. Sources are in `docs/WRITEUP.md`.

## How it's built

- **Next.js 16** (App Router, server actions) with **React 19** and **TypeScript**
- **Tailwind CSS v4**
- **Supabase** (Postgres) for shops, stock and quotes, reached only from the server with row level security switched on. Without Supabase keys the app falls back to a local JSON file, so it runs with no setup.
- **next/og** for the WhatsApp and X preview image of each quote
- Vendor PINs are hashed with scrypt; logins are signed, httpOnly cookies
- The quote maths (`src/lib/quote.ts`) is pure TypeScript, shared by the live preview in the browser and the server that saves the quote, so the number the customer sees is the number that's stored. It has unit tests (`npm test`).
- Specs for 70 phone, iPad and MacBook models popular in Nigeria live in `src/lib/phones.ts`. A vendor can add any other gadget for their own shop (`src/lib/custom-models.ts`); it is kept on the shop's rules, so no database change is needed.
- `src/lib/logo.ts`: a shop's logo (uploaded in Shop settings, shown in a circle, initials when there is none). The sample shop's logo is `public/shops/two-truths-shop.jpg`.

```
src/lib/quote.ts        quote maths (tested)
src/lib/phones.ts       phone models and specs
src/lib/store/          Supabase store and local file store
supabase/schema.sql     database tables
src/app/s/[slug]        customer shop, phone page, swap form
src/app/q/[id]          quote page and preview image
src/app/vendor          vendor desk
```

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data saves to `.data/db.json`.

## Deploy (Vercel + Supabase)

1. Create a Supabase project. In the SQL editor, run `supabase/schema.sql`.
2. Import this repo into Vercel.
3. Add the variables from `.env.example` in Vercel's project settings.
4. Deploy. The sample shop is created on its first visit. `vercel.json` adds a daily cron to `/api/health`, which reads the database so a free Supabase project doesn't pause.

## Checks

```bash
npm test          # quote maths
npm run typecheck
npm run lint
npm run build
```

## Credits

Built during Zura Hack Beta Edition (December 2026), from an empty repo.

- [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [Supabase](https://supabase.com), [Vitest](https://vitest.dev), hosted on [Vercel](https://vercel.com)
- Fonts: [Inter](https://rsms.me/inter/) and [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), both under the SIL Open Font License
- Written with help from [Claude Code](https://claude.com/claude-code)
- Demo video: animated with [HyperFrames](https://hyperframes.dev), sound effects from [Pixabay](https://pixabay.com) under the Pixabay Content License, and music from Ignition, the maker's own track
