import { defineChain } from "viem";
import { arbitrum, base, mainnet, optimism } from "wagmi/chains";

export const worldChain = defineChain({
  id: 480,
  name: "World Chain",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://worldchain-mainnet.g.alchemy.com/public"],
    },
  },
  blockExplorers: {
    default: {
      name: "Worldscan",
      url: "https://worldscan.org",
    },
  },
});

export const supportedChains = [worldChain, mainnet, base, arbitrum, optimism] as const;

export const WORLD_APE = {
  address: "0x13e20981D9bd3dC45e99802f06488C5AD7c28360",
  name: "World Ape",
  symbol: "APE",
  decimals: 18,
} as const;

export const WORLD_WLD = {
  address: "0x2cFc85d8E48F8EAB294be644d9E25C3030863003",
  name: "Worldcoin",
  symbol: "WLD",
  decimals: 18,
} as const;

export const WORLD_USDC = {
  address: "0x79A02482A880bCE3F13e09Da970dC34db4CD24d1",
  name: "USDC",
  symbol: "USDC",
  decimals: 6,
} as const;

export const ETHEREUM_USDC = {
  address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  name: "USD Coin",
  symbol: "USDC",
  decimals: 6,
} as const;

export const BASE_USDC = {
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  name: "USD Coin",
  symbol: "USDC",
  decimals: 6,
} as const;

export const UNISWAP_APE_SWAP_URL =
  "https://app.uniswap.org/swap?chain=worldchain&inputCurrency=0x2cFc85d8E48F8EAB294be644d9E25C3030863003&outputCurrency=0x13e20981D9bd3dC45e99802f06488C5AD7c28360&theme=dark";
