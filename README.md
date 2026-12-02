# World Ape

World Ape is a Next.js App Router site for the World Ape community on World Chain. It includes wallet connection, supported-asset balances, and LI.FI-powered swaps to $APE.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

The connect dialog offers MetaMask, Rabby, and Coinbase Wallet directly. To enable WalletConnect QR/mobile connections, create a free WalletConnect project and set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` in `.env.local` and your deployment environment.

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
- Swaps execute through the connected wallet from the World Ape site. Site-initiated swaps, approval steps, last-reported transaction statuses, and explorer links are saved in the current browser for that wallet; this is not full wallet history and is not synced across devices.
- Supported balances show ETH on the connected network, plus APE/WLD/USDC on World Chain or USDC on Ethereum/Base. Other wallet tokens are not discovered or displayed.
- MetaMask and Phantom options are shown in the connect dialog. Phantom does not currently list World Chain as a supported network, so it may not be able to switch to World Chain to complete APE swaps.
- Wallets remain in the user's control. Never enter a seed phrase or private key into this website. Review all token addresses, quotes, fees, approvals, and wallet prompts before signing.
- The site has no custom backend or database.

## Checks

```bash
npm run lint
npm run build
```
