# World Ape

World Ape is a Next.js App Router site for the World Ape community on World Chain. It includes wallet connection, World Chain token balances, and LI.FI-powered swaps to $APE.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

The connect dialog offers MetaMask, Rabby, and Coinbase Wallet directly. To enable the World App QR connection, create a free WalletConnect project and set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` in `.env.local` and your deployment environment. The connector is labeled **World App via WalletConnect**; users scan its QR code with World App.

World ID verification is a separate, optional proof-of-human flow. The public App ID and RP ID are configured in `src/lib/world-id.ts`; set `WORLD_ID_SIGNING_KEY` as a secret for the Cloudflare Pages Functions runtime. You can override the public RP ID with `WORLD_ID_RP_ID` if needed. Verification requires a connected wallet, and the proof is bound to that wallet address. The signing key must never be exposed as a `NEXT_PUBLIC_*` value or committed.

## World App Mini App

The Developer Portal screenshots use the same App ID for World ID and the Mini App. MiniKit uses that ID by default; set `NEXT_PUBLIC_MINI_APP_ID` only if you later create a separate Mini App registration. Inside World App, the site shows a compact token-information view and adds the native World App wallet connector. The full multichain swap flow remains available in a regular browser and is intentionally not shown inside the Mini App.

Test the Mini App from the Developer Portal preview before submitting it for review. World ID verification still requires the Cloudflare Pages Functions deployment and its `WORLD_ID_SIGNING_KEY` secret.

## Deploy on Cloudflare Pages

Import the GitHub repository into Cloudflare Pages, select the `main` branch,
and use these settings:

- Framework preset: **Next.js (Static HTML Export)**
- Build command: `npm run build`
- Build output directory: `out`

The export is a static site: deploy or serve the `out` directory rather than
using `next start`. Configure the optional WalletConnect project ID as a Pages
build variable and the World ID signing key as a Pages Function secret. The
`functions/` directory provides the two World ID API endpoints.
Use the Pages project's **Custom domains** settings to connect `worldape.fun`
after the first deployment.

## Important notes

- The World Ape token address, symbol, name, decimals, and World Chain ID were checked against the public World Chain RPC. This does not constitute a contract audit or establish token ownership.
- Live routes use the LI.FI SDK and execute through the connected wallet. Buy routes support WLD/USDC on World Chain and USDC on Ethereum or Base to World Chain APE. A reverse route sells World Chain APE to USDC on Base at the same wallet address. Routes depend on current liquidity and provider availability.
- The external Uniswap fallback is shown only for its configured WLD-to-APE route on World Chain; other source selections use the LI.FI swap flow.
- Wallets remain in the user's control. Never enter a seed phrase or private key into this website. Review all token addresses, quotes, fees, approvals, and wallet prompts before signing.
- World ID verification is validated by World through a Cloudflare Pages Function. Its confirmation lasts only for the current page session and is not stored or used to gate swaps. The site has no database.

## Checks

```bash
npm run lint
npm run build
```
