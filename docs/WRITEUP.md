# SwapDesk: the swap desk for the gadget vendor on Instagram

Zura Hack Beta Edition, Fintech and payments track. All code was written during the hackathon, starting Dec 12, 2026 (WAT).

## The problem

Most phone upgrades in Nigeria are swaps. You bring your old iPhone 11, add money, and leave with an iPhone 13. The deal starts in a vendor's Instagram or WhatsApp DMs, and it goes like this:

- "How much to swap my 11 for the 13?"
- "Send pictures. What's the battery health? Any fault? iCloud off?"
- Hours of back and forth, a rough number, then a different number at the shop.

Vendors answer the same questions all day. Customers travel without knowing what they'll pay. Trade-in tools like this exist for big stores with websites, but nothing is made for the one-person gadget shop that sells from a bio link.

## What SwapDesk does

Each vendor gets one link. A customer:

1. Picks a phone from the vendor's stock, with specs, condition (brand new, UK used, Naija used), battery health and price.
2. Answers 8 tap-only questions about their own phone.
3. Sees both phones side by side, with what they gain (camera, chip, screen, battery, storage).
4. Gets the top-up in naira, with each deduction explained in plain words.
5. Gets a quote link with a short code that holds for 48 hours, and sends it to the vendor on WhatsApp in one tap. The link opens with a preview card showing the top-up.
6. Comes to the shop, pays, and picks up the phone.

The vendor sets the prices: what they pay for each clean model and storage, what they take off for each fault, the lowest value they'll ever give, and the rounding. Quotes come into a simple desk where the vendor marks "customer is here", "swap done" or "cancelled". A finished swap takes the phone off the shop page.

Phones still signed in to iCloud or Google get no quote, because a locked phone has no resale value. That rule protects the vendor from the most common swap scam.

## How it's built

Next.js 16 with server actions, React 19, TypeScript, Tailwind CSS v4, Supabase (Postgres) and Vercel. The quote maths is one pure function shared by the browser preview and the server, so the number the customer sees is the number that's saved. It has unit tests. Each quote gets a WhatsApp preview image made with next/og. Vendor PINs are hashed with scrypt and the database is only reached from the server.

## What's next

- Photos of each phone from the vendor's camera roll
- A rate-tied price list, so prices follow the naira without editing every phone
- Deposits to hold a phone, paid through a local payment provider
- More vendors per shop, and a weekly swap report

## Tools and credits

Next.js, React, Tailwind CSS, Supabase (supabase-js), Vitest, Vercel, Playwright for screen tests, Inter and Bricolage Grotesque fonts (SIL Open Font License). Written with help from Claude Code.
