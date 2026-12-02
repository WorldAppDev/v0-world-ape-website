"use client";

import {
  connectorsForWallets,
  darkTheme,
  RainbowKitProvider,
} from "@rainbow-me/rainbowkit";
import {
  injectedWallet,
  metaMaskWallet,
  phantomWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { createConfig, http, WagmiProvider } from "wagmi";
import {
  supportedChains,
  worldChain,
} from "@/lib/web3-config";

const walletConnectProjectId =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

const connectors = connectorsForWallets(
  [
    {
      groupName: "Connect",
      wallets: [
        metaMaskWallet,
        phantomWallet,
        ...(walletConnectProjectId
          ? [walletConnectWallet]
          : []),
        injectedWallet,
      ],
    },
  ],
  {
    appName: "World Ape",
    appUrl: "https://worldape.fun",
    projectId: walletConnectProjectId ?? "injected-wallet-only",
  },
);

const config = createConfig({
  chains: supportedChains,
  connectors,
  transports: {
    [worldChain.id]: http("https://worldchain-mainnet.g.alchemy.com/public"),
    1: http(),
    8453: http(),
    42161: http(),
    10: http(),
  },
  ssr: true,
});

export function Web3Provider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          initialChain={worldChain}
          theme={darkTheme({
            accentColor: "#f4c95d",
            accentColorForeground: "#07111d",
            borderRadius: "medium",
            fontStack: "system",
            overlayBlur: "small",
          })}
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
