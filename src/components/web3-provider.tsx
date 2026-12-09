"use client";

import {
  connectorsForWallets,
  darkTheme,
  RainbowKitProvider,
} from "@rainbow-me/rainbowkit";
import {
  getWorldAppProvider,
  MiniKit,
} from "@worldcoin/minikit-js";
import { MiniKitProvider } from "@worldcoin/minikit-js/minikit-provider";
import {
  coinbaseWallet,
  metaMaskWallet,
  rabbyWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import type { EIP1193Provider } from "viem";
import { createConfig, http, WagmiProvider } from "wagmi";
import { injected } from "wagmi/connectors";
import {
  supportedChains,
  worldChain,
} from "@/lib/web3-config";
import { WORLD_MINI_APP_ID } from "@/lib/world-id";

const walletConnectProjectId =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

function isInWorldApp() {
  return typeof window !== "undefined" && MiniKit.isInWorldApp();
}

const worldAppWallet = () => ({
  id: "world-app-minikit",
  name: "World App",
  shortName: "World App",
  iconUrl: "/world-ape-jungle-portrait.webp",
  iconBackground: "#ffffff",
  installed: true,
  hidden: () => !isInWorldApp(),
  createConnector: () =>
    injected({
      target: () => {
        if (!isInWorldApp()) {
          return undefined;
        }

        return {
          id: "worldApp",
          name: "World App",
          provider: getWorldAppProvider() as unknown as EIP1193Provider,
        };
      },
    }),
});

const worldAppQrWallet = (options: { projectId: string }) => {
  const wallet = walletConnectWallet({ projectId: options.projectId });

  return {
    ...wallet,
    id: "world-app-walletconnect",
    name: "World App via WalletConnect",
    shortName: "World App",
    hidden: isInWorldApp,
  };
};

const connectors = connectorsForWallets(
  [
    {
      groupName: "Connect",
      wallets: [
        worldAppWallet,
        metaMaskWallet,
        rabbyWallet,
        coinbaseWallet,
        ...(walletConnectProjectId
          ? [worldAppQrWallet]
          : []),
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
        <MiniKitProvider props={{ appId: WORLD_MINI_APP_ID }}>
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
        </MiniKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
