# SwapDesk: swap quotes for every gadget seller

Zura Hack Beta Edition, Fintech and payments track. All code was written during the hackathon, starting Dec 12, 2026 (WAT).

## The problem

Most gadget upgrades in Nigeria are swaps. You bring your old iPhone 11, add money, and leave with an iPhone 13. The deal starts in a vendor's DMs, on a phone call or at a stall in a market like Computer Village, and it goes like this:

- "How much to swap my 11 for the 13?"
- "Send pictures, or bring it make I see. What's the battery health? Any fault? iCloud off?"
- Hours of back and forth, a rough number, then a different number at the shop.

Vendors answer the same questions all day. Customers travel without knowing what they'll pay. Trade-in tools like this exist for big stores with websites, but nothing is made for the everyday gadget seller: the walk-in shop, the market stall, or the seller on Instagram, WhatsApp, X, TikTok or Jiji.

## What SwapDesk does

Each seller gets one swap link to put in their bio or status, on their website, or on the QR poster at the counter, so it works for shops with no online presence too. A customer:

1. Picks a phone, iPad or MacBook from the vendor's stock, with specs, condition (brand new, UK used, Naija used), battery health and price.
2. Answers 8 tap-only questions about their own device, and can add its IMEI or serial number and up to 3 photos.
3. Sees both phones side by side, with what they gain (camera, chip, screen, battery, storage).
4. Gets the top-up in naira, with each deduction explained in plain words.
5. Gets a quote link with a short code that holds for 48 hours, and sends it to the vendor on WhatsApp in one tap. The link opens with a preview card showing the top-up.
6. Comes to the shop, pays, and picks up the phone.

The vendor sets the prices: what they pay for each clean model and storage, what they take off for each fault, the lowest value they'll ever give, and the rounding. Quotes come into a simple desk where the vendor marks "customer is here", "swap done" or "cancelled". A finished swap takes the phone off the shop page.

More that came out of talking to how vendors actually work:

- **Cash offer:** a customer who only wants to sell gets an offer at the shop's cash percentage of the swap value (90% by default).
- **Mine isn't listed:** a customer whose model isn't priced tells the shop, and the vendor sees a "Customers asked about" list of what people want to swap.
- **IMEI receipt:** when the vendor marks a swap done, they enter the IMEI of the device going home (checked with the Luhn digit), and the customer gets a receipt page.
- **Move prices:** when the dollar moves, the vendor moves all swap prices, stock prices or both up or down by a percentage in one go. Quotes already sent keep their price.
- **Share cards and QR poster:** every item has a 1080x1920 story card with a QR code for WhatsApp status and Instagram, and the shop gets a printable A4 QR poster for the counter.
- **Pidgin:** the whole customer side switches between English and Nigerian Pidgin.
- **Real photos:** the vendor adds a photo of the exact gadget they're selling when they add or edit stock. It shows on the shop, the item page and the share card. Items without one show a drawing of the model.
- **This week:** the top of the vendor desk shows quotes in the last 7 days, how many became deals, and the gadgets customers asked for most.
- **Any gadget, not only the list:** a vendor who sells or takes in something SwapDesk doesn't list (a Nothing Phone, an Oppo, a Lenovo tablet, an HP laptop) adds it with its brand, name, type, storage sizes and the specs they know. Only their shop sees it. They can list it in stock, price it for swaps, and customers can pick it as their own device. When a customer types in a gadget that isn't on the list, the vendor's desk shows "Add model" with the name filled in. Specs left out show as "Not listed" on the comparison.
- **Starting market prices:** a new shop starts with December 2026 Nigerian trade-in prices for every phone, iPad and MacBook in the list, so its link works from the first minute. The Swap prices screen says these are starting prices to adjust. A shop made before this gets a one-tap "Fill with market prices" that fills only models it hasn't priced.
- **Get your shop ready:** a new vendor's desk shows a four-step checklist (add a gadget, check swap prices, save the PIN recovery code, share the link) that ticks itself off and goes away when done.
- **Forgot PIN:** every shop gets a one-time recovery code at sign-up. With it, the vendor sets a new PIN from the login page and gets a fresh code. Vendors can make a new code from the Shop tab.
- **Spam guard:** one device can make 8 quotes per shop per hour, one network 30 (higher, since many people share an IP on mobile data), and a shop takes at most 120 an hour. A customer who hits the limit is told how many minutes to wait.

Phones still signed in to iCloud or Google get no quote, because a locked phone has no resale value. That rule protects the vendor from the most common swap scam.

## How it's built

Next.js 16 with server actions, React 19, TypeScript, Tailwind CSS v4, Supabase (Postgres) and Vercel. The quote maths is one pure function shared by the browser preview and the server, so the number the customer sees is the number that's saved. It has unit tests. Each quote gets a WhatsApp preview image made with next/og. Vendor PINs and recovery codes are hashed with scrypt and the database is only reached from the server. The spam guard stores only one-way tags of the device and network, never the raw IP. A daily Vercel cron reads the database so the free Supabase project never pauses.

## Prices on the demo shop

The demo shop (Two Truths Shop) uses real Nigerian market prices, checked on Dec 16, 2026, so the quotes in the demo look like a real Asaba shop's:

- Stock prices follow what Nigerian vendors list now: Ziggatech's UK used iPhone prices (Dec 11, 2026), Jiji listings for the iPhone 16 Pro Max, 360 Gadgets Africa for UK used Galaxy S Ultra phones, NaijaTechGuide for Tecno, Cardtonic and iConnect for new MacBooks and iPads, and Jiji and Olusesi for used iPads and MacBooks.
- What the shop pays for a clean iPhone follows Ziggatech's published trade-in values (Jul 2026), set a little lower for smaller storage. Samsung, Tecno and Infinix values are about 60% of their UK used price. iPad and MacBook swap values are estimates. The same figures are the starting prices for every new shop (src/lib/market.ts). Models those sources don't cover (for example iPhone 14 Pro, 16 Pro, 17, Galaxy S25 Ultra, Z Fold5, Pixel, Redmi, and most storage sizes) are estimates set in line with the sourced figures, and each step up in storage adds 6% for phones, 10% for iPads and 12% for MacBooks.

Every real shop sets its own prices. These are only the starting figures for the demo.

## What's next

- A rate-tied price list, so prices follow the naira automatically instead of by hand
- More staff logins per shop
- Delivery and pickup booking for customers outside the vendor's city

## Tools and credits

Next.js, React, Tailwind CSS, Supabase (supabase-js), Vitest, Vercel, Playwright for screen tests, Inter and Bricolage Grotesque fonts (SIL Open Font License), qrcode for QR codes. Written with help from Claude Code.

Demo video: animated in code with HyperFrames (HTML rendered to video). Sound effects are from Pixabay under the Pixabay Content License. The music is Ignition, Truth's own track.
