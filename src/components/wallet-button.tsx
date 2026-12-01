"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { erc20Abi, formatUnits, getAddress, isAddress, type Address } from "viem";
import { useReadContract, useSwitchChain } from "wagmi";
import { useState } from "react";
import { WORLD_APE, WORLD_WLD, worldChain } from "@/lib/web3-config";

function TokenBalances({ address }: { address: Address }) {
  const ape = useReadContract({
    address: WORLD_APE.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: worldChain.id,
  });
  const wld = useReadContract({
    address: WORLD_WLD.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address],
    chainId: worldChain.id,
  });

  if (ape.isError || wld.isError) {
    return (
      <span className="wallet-balances" title="Could not read token balances from World Chain">
        Balances unavailable
      </span>
    );
  }

  if (ape.isLoading || wld.isLoading) {
    return <span className="wallet-balances">Loading balances…</span>;
  }

  const formatBalance = (value: bigint | undefined, decimals: number) =>
    value === undefined
      ? "—"
      : Number(formatUnits(value, decimals)).toLocaleString(undefined, {
          maximumFractionDigits: 3,
        });

  return (
    <span className="wallet-balances">
      APE {formatBalance(ape.data, WORLD_APE.decimals)}
      <span aria-hidden="true"> · </span>
      WLD {formatBalance(wld.data, WORLD_WLD.decimals)}
    </span>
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
                <TokenBalances address={walletAddress} />
              ) : (
                <span className="wallet-balances">Wallet address unavailable</span>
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
