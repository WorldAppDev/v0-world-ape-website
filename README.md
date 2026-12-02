# World Ape

World Ape is a Next.js App Router site for the World Ape community on World Chain. It includes wallet connection, World Chain token balances, and LI.FI-powered swaps to $APE.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Browser-injected wallets work without an environment variable. To enable WalletConnect QR/mobile connections, create a free WalletConnect project and set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` in `.env.local` and your deployment environment.

## Deploy on Cloudflare Pages

Import the GitHub repository into Cloudflare Pages, select the `main` branch,
and use these settings:

- Framework preset: **Next.js (Static HTML Export)**
- Build command: `npm run build`
- Build output directory: `out`

The export is a static site: deploy or serve the `out` directory rather than
using `next start`. Configure the optional WalletConnect project ID in Pages
environment variables before building. Use the Pages project's **Custom
domains** settings to connect `worldape.fun` after the first deployment.
This static hosting does not provide a backend for future scheduled posting.

## Important notes

- The World Ape token address, symbol, name, decimals, and World Chain ID were checked against the public World Chain RPC. This does not constitute a contract audit or establish token ownership.
- Live routes use the LI.FI SDK and execute through the connected wallet. The current source options are WLD/USDC on World Chain and USDC on Ethereum or Base; routes depend on current liquidity and provider availability.
- The external Uniswap fallback is shown only for its configured WLD-to-APE route on World Chain; other source selections use the LI.FI swap flow.
- MetaMask, Phantom, and browser-injected wallet options are shown in the connect dialog. Phantom does not currently list World Chain as a supported network, so it may not be able to switch to World Chain to complete APE swaps.
- Wallets remain in the user's control. Never enter a seed phrase or private key into this website. Review all token addresses, quotes, fees, approvals, and wallet prompts before signing.
- The site has no custom backend or database.

## Checks

```bash
npm run lint
npm run build
```
