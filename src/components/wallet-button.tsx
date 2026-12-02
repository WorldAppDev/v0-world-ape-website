"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { erc20Abi, formatUnits, getAddress, isAddress, type Address } from "viem";
import { useBalance, useReadContract, useSwitchChain } from "wagmi";
import { useEffect, useState } from "react";
import {
  BASE_USDC,
  ETHEREUM_USDC,
  supportedChains,
  WORLD_APE,
  WORLD_USDC,
  WORLD_WLD,
  worldChain,
} from "@/lib/web3-config";

function formatBalance(value: bigint | undefined, decimals: number) {
  return value === undefined
    ? "—"
    : Number(formatUnits(value, decimals)).toLocaleString(undefined, {
        maximumFractionDigits: 3,
      });
}

function balanceLabel(
  value: bigint | undefined,
  decimals: number,
  isLoading: boolean,
  isError: boolean,
) {
  if (isLoading) {
    return "Loading";
  }
  if (isError) {
    return "Unavailable";
  }
  return formatBalance(value, decimals);
}

function TokenBalances({
  address,
  chainId,
}: {
  address: Address;
  chainId: number;
}) {
  const chain = supportedChains.find((candidate) => candidate.id === chainId);
  const native = useBalance({
    address,
    chainId: chain?.id ?? worldChain.id,
    query: {
      enabled: Boolean(chain),
      refetchOnWindowFocus: true,
    },
  });
  const ape = useReadContract({
    address: WORLD_APE.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: worldChain.id,
    query: {
      refetchOnWindowFocus: true,
    },
  });
  const wld = useReadContract({
    address: WORLD_WLD.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: worldChain.id,
    query: {
      enabled: chainId === worldChain.id,
      refetchOnWindowFocus: true,
    },
  });
  const worldUsdc = useReadContract({
    address: WORLD_USDC.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: worldChain.id,
    query: {
      enabled: chainId === worldChain.id,
      refetchOnWindowFocus: true,
    },
  });
  const ethereumUsdc = useReadContract({
    address: ETHEREUM_USDC.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: 1,
    query: {
      enabled: chainId === 1,
      refetchOnWindowFocus: true,
    },
  });
  const baseUsdc = useReadContract({
    address: BASE_USDC.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: 8453,
    query: {
      enabled: chainId === 8453,
      refetchOnWindowFocus: true,
    },
  });
  const refetchNative = native.refetch;
  const refetchApe = ape.refetch;
  const refetchWld = wld.refetch;
  const refetchWorldUsdc = worldUsdc.refetch;
  const refetchEthereumUsdc = ethereumUsdc.refetch;
  const refetchBaseUsdc = baseUsdc.refetch;

  useEffect(() => {
    const refreshBalances = () => {
      void Promise.all([
        refetchNative(),
        refetchApe(),
        refetchWld(),
        refetchWorldUsdc(),
        refetchEthereumUsdc(),
        refetchBaseUsdc(),
      ]);
    };

    window.addEventListener("worldape:swap-complete", refreshBalances);
    return () => {
      window.removeEventListener("worldape:swap-complete", refreshBalances);
    };
  }, [
      refetchApe,
      refetchBaseUsdc,
      refetchEthereumUsdc,
      refetchNative,
      refetchWld,
      refetchWorldUsdc,
  ]);

  if (!chain) {
    return (
      <span className="wallet-balances">
        Balances unavailable for this network
      </span>
    );
  }

  const assets = [
    {
      symbol: chain.nativeCurrency.symbol,
      value: balanceLabel(
        native.data?.value,
        native.data?.decimals ?? chain.nativeCurrency.decimals,
        native.isLoading,
        native.isError,
      ),
    },
    ...(chainId === worldChain.id
      ? [
          {
            symbol: WORLD_APE.symbol,
            value: balanceLabel(
              ape.data,
              WORLD_APE.decimals,
              ape.isLoading,
              ape.isError,
            ),
          },
          {
            symbol: WORLD_WLD.symbol,
            value: balanceLabel(
              wld.data,
              WORLD_WLD.decimals,
              wld.isLoading,
              wld.isError,
            ),
          },
          {
            symbol: WORLD_USDC.symbol,
            value: balanceLabel(
              worldUsdc.data,
              WORLD_USDC.decimals,
              worldUsdc.isLoading,
              worldUsdc.isError,
            ),
          },
        ]
      : chainId === 1
        ? [
            {
              symbol: ETHEREUM_USDC.symbol,
              value: balanceLabel(
                ethereumUsdc.data,
                ETHEREUM_USDC.decimals,
                ethereumUsdc.isLoading,
                ethereumUsdc.isError,
              ),
            },
          ]
        : chainId === 8453
          ? [
              {
                symbol: BASE_USDC.symbol,
                value: balanceLabel(
                  baseUsdc.data,
                  BASE_USDC.decimals,
                  baseUsdc.isLoading,
                  baseUsdc.isError,
                ),
              },
            ]
          : []),
    ...(chainId !== worldChain.id
      ? [
            {
              symbol: "APE · World Chain",
              value: balanceLabel(
                ape.data,
                WORLD_APE.decimals,
                ape.isLoading,
                ape.isError,
              ),
            },
          ]
      : []),
  ];

  return (
    <div
      className="wallet-balances"
      aria-label={`Supported asset balances on ${chain.name}`}
    >
      {assets.map((asset) => (
        <span className="wallet-balance-item" key={asset.symbol}>
          <span>{asset.symbol}</span>
          <strong>{asset.value}</strong>
        </span>
      ))}
    </div>
  );
}

export function WalletButton() {
  const { switchChainAsync } = useSwitchChain();
  const [switchError, setSwitchError] = useState("");

  async function switchToWorldChain() {
    setSwitchError("");
    try {
      await switchChainAsync({ chainId: worldChain.id });
    } catch (error) {
      setSwitchError(
        error instanceof Error ? error.message : "Could not switch networks.",
      );
    }
  }

  return (
    <div className="wallet-control">
      <ConnectButton.Custom>
        {({
          account,
          chain,
          openAccountModal,
          openConnectModal,
          mounted,
        }) => {
          if (!mounted || !account || !chain) {
            return (
              <button
                className="button button-connect"
                onClick={openConnectModal}
                type="button"
              >
                Connect Wallet
              </button>
            );
          }

          const walletAddress = isAddress(account.address, { strict: false })
            ? getAddress(account.address)
            : null;

          return (
            <div className="wallet-connected">
              <button
                className="wallet-account"
                onClick={openAccountModal}
                type="button"
                title="Open wallet details"
              >
                <span className="wallet-address">{account.displayName}</span>
                <span className="chain-badge">{chain.name}</span>
              </button>
              {walletAddress ? (
                <TokenBalances address={walletAddress} chainId={chain.id} />
              ) : (
                <span className="wallet-balances">
                  Wallet address unavailable
                </span>
              )}
              {chain.id !== worldChain.id && (
                <button
                  className="button button-switch"
                  onClick={switchToWorldChain}
                  type="button"
                >
                  Switch to World Chain
                </button>
              )}
            </div>
          );
        }}
      </ConnectButton.Custom>
      {switchError && (
        <p className="wallet-error" role="alert">
          {switchError}
        </p>
      )}
    </div>
  );
}
