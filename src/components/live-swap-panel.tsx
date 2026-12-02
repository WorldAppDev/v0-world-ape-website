"use client";

import { useMemo, useState } from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import {
  createClient,
  executeRoute,
  getRoutes,
  type Route,
} from "@lifi/sdk";
import { EthereumProvider } from "@lifi/sdk-provider-ethereum";
import { formatUnits, parseUnits } from "viem";
import {
  useAccount,
  useSwitchChain,
  useWalletClient,
} from "wagmi";
import {
  WORLD_APE,
  WORLD_USDC,
  WORLD_WLD,
  UNISWAP_APE_SWAP_URL,
  worldChain,
} from "@/lib/web3-config";

const ETHEREUM_USDC = {
  address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  decimals: 6,
  symbol: "USDC",
} as const;

const BASE_USDC = {
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  decimals: 6,
  symbol: "USDC",
} as const;

const sourceChains = {
  480: {
    name: "World Chain",
    tokens: [WORLD_WLD, WORLD_USDC],
  },
  1: {
    name: "Ethereum",
    tokens: [ETHEREUM_USDC],
  },
  8453: {
    name: "Base",
    tokens: [BASE_USDC],
  },
} as const;

type SourceChainId = keyof typeof sourceChains;
type SwapRequest = {
  fromChainId: number;
  fromTokenAddress: string;
  fromAmount: string;
  fromAddress: string;
  toChainId: number;
  toTokenAddress: string;
  toAddress: string;
  options: {
    order: "CHEAPEST";
    slippage: number;
  };
};
type SavedQuote = {
  route: Route;
  request: SwapRequest;
  createdAt: number;
};
type Action = "quote" | "swap" | "switch" | null;

function isSourceChainId(chainId: number): chainId is SourceChainId {
  return Object.prototype.hasOwnProperty.call(sourceChains, chainId);
}

function validateRoute(
  route: Route | undefined,
  request: SwapRequest,
): Route {
  if (!route) {
    throw new Error("No swap route is available for this token and amount.");
  }

  if (
    route.fromChainId !== request.fromChainId ||
    route.toChainId !== request.toChainId ||
    route.fromToken.address.toLowerCase() !==
      request.fromTokenAddress.toLowerCase() ||
    route.toToken.address.toLowerCase() !==
      request.toTokenAddress.toLowerCase() ||
    route.fromAddress?.toLowerCase() !== request.fromAddress.toLowerCase() ||
    route.toAddress?.toLowerCase() !== request.toAddress.toLowerCase()
  ) {
    throw new Error(
      "The returned route did not match your selected wallet, network, or token. Nothing was sent.",
    );
  }

  if (
    !/^\d+$/.test(route.toAmountMin) ||
    BigInt(route.toAmountMin) <= BigInt(0)
  ) {
    throw new Error("The returned route did not include a valid minimum output.");
  }

  return route;
}

function formatTokenAmount(amount: string, decimals: number) {
  const [whole, fraction] = formatUnits(BigInt(amount), decimals).split(".");
  const trimmedFraction = fraction?.slice(0, 6).replace(/0+$/, "");
  return trimmedFraction ? `${whole}.${trimmedFraction}` : whole;
}

export function LiveSwapPanel() {
  const { address, chainId } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { switchChainAsync } = useSwitchChain();
  const { openConnectModal } = useConnectModal();
  const [sourceChainId, setSourceChainId] = useState<SourceChainId>(480);
  const [sourceTokenAddress, setSourceTokenAddress] = useState<string>(
    WORLD_WLD.address,
  );
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<SavedQuote | null>(null);
  const [action, setAction] = useState<Action>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const sourceChain = sourceChains[sourceChainId];
  const sourceToken =
    sourceChain.tokens.find(
      (token) => token.address.toLowerCase() === sourceTokenAddress.toLowerCase(),
    ) ?? sourceChain.tokens[0];
  const client = useMemo(
    () => {
      if (!walletClient) {
        return null;
      }

      return createClient({
        integrator: "worldape",
        providers: [
          EthereumProvider({
            getWalletClient: async () => walletClient,
          }),
        ],
      });
    },
    [walletClient],
  );
  const walletOnSourceChain = chainId === sourceChainId;

  function makeRequest(): SwapRequest {
    if (!address) {
      throw new Error("Connect your wallet to request a swap quote.");
    }
    if (!walletOnSourceChain) {
      throw new Error(`Switch your wallet to ${sourceChain.name} first.`);
    }
    if (!/^\d+(?:\.\d+)?$/.test(amount.trim())) {
      throw new Error("Enter a valid amount greater than zero.");
    }

    const rawAmount = parseUnits(amount.trim(), sourceToken.decimals);
    if (rawAmount <= BigInt(0)) {
      throw new Error("Enter a valid amount greater than zero.");
    }

    return {
      fromChainId: sourceChainId,
      fromTokenAddress: sourceToken.address,
      fromAmount: rawAmount.toString(),
      fromAddress: address,
      toChainId: worldChain.id,
      toTokenAddress: WORLD_APE.address,
      toAddress: address,
      options: {
        order: "CHEAPEST",
        slippage: 0.01,
      },
    };
  }

  async function requestQuote() {
    setError("");
    setMessage("");
    setQuote(null);
    if (!client) {
      setError("Connect your wallet before requesting a swap quote.");
      return;
    }

    setAction("quote");
    try {
      const request = makeRequest();
      const response = await getRoutes(client, request);
      const route = validateRoute(response.routes[0], request);
      setQuote({ route, request, createdAt: Date.now() });
      setMessage("Review the minimum APE amount before confirming the swap.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not get a swap quote. Please try again.",
      );
    } finally {
      setAction(null);
    }
  }

  async function switchToSourceChain() {
    setError("");
    setMessage("");
    setQuote(null);
    setAction("switch");
    try {
      await switchChainAsync({ chainId: sourceChainId });
      setMessage(`Wallet switched to ${sourceChain.name}. Request a fresh quote.`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : `Could not switch to ${sourceChain.name}.`,
      );
    } finally {
      setAction(null);
    }
  }

  async function executeSwap() {
    setError("");
    setMessage("");
    if (!client || !address || !quote) {
      setError("Connect your wallet and request a fresh quote first.");
      return;
    }
    if (
      address.toLowerCase() !== quote.request.fromAddress.toLowerCase() ||
      chainId !== quote.request.fromChainId
    ) {
      setQuote(null);
      setError("Your wallet changed. Request a new quote for this wallet and network.");
      return;
    }
    if (Date.now() - quote.createdAt > 60_000) {
      setQuote(null);
      setError("This quote is over one minute old. Request a fresh quote.");
      return;
    }

    setAction("swap");
    try {
      const response = await getRoutes(client, quote.request);
      const freshRoute = validateRoute(response.routes[0], quote.request);
      if (BigInt(freshRoute.toAmountMin) < BigInt(quote.route.toAmountMin)) {
        setQuote({ ...quote, route: freshRoute, createdAt: Date.now() });
        setError("The minimum output changed. Review the updated quote before swapping.");
        return;
      }

      const result = await executeRoute(client, freshRoute);
      const isComplete = result.steps.every(
        (step) => step.execution?.status === "DONE",
      );
      setQuote(null);
      setMessage(
        isComplete
          ? "Swap completed. Check your APE balance in the connected wallet."
          : "Swap submitted. Cross-chain routes can take time; check your wallet and transaction status.",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The swap did not complete. Check your wallet and try again.",
      );
    } finally {
      setAction(null);
    }
  }

  function handlePrimaryAction() {
    if (!address) {
      openConnectModal?.();
      return;
    }
    if (!walletOnSourceChain) {
      void switchToSourceChain();
      return;
    }
    if (quote) {
      void executeSwap();
      return;
    }
    void requestQuote();
  }

  function handleSourceChainChange(value: string) {
    const nextChainId = Number(value);
    if (!isSourceChainId(nextChainId)) {
      setError("That source network is not supported.");
      return;
    }

    setSourceChainId(nextChainId);
    setSourceTokenAddress(sourceChains[nextChainId].tokens[0].address);
    setQuote(null);
    setError("");
    setMessage("");
  }

  function handleSourceTokenChange(value: string) {
    const nextToken = sourceChain.tokens.find((token) => token.address === value);
    if (!nextToken) {
      setError("That source token is not supported.");
      return;
    }

    setSourceTokenAddress(nextToken.address);
    setQuote(null);
    setError("");
    setMessage("");
  }

  function handleAmountChange(value: string) {
    setAmount(value);
    setQuote(null);
    setError("");
    setMessage("");
  }

  const isBusy = action !== null;
  const primaryLabel =
    action === "quote"
      ? "Finding best route..."
      : action === "swap"
        ? "Waiting for wallet..."
        : action === "switch"
          ? "Switching network..."
          : !address
            ? "Connect wallet"
            : !walletOnSourceChain
              ? `Switch to ${sourceChain.name}`
              : quote
                ? "Review and swap"
                : "Get live quote";

  return (
    <div className="live-swap-panel">
      <div className="live-swap-fields">
        <label className="live-swap-field">
          <span>From network</span>
          <select
            className="live-swap-control"
            value={sourceChainId}
            onChange={(event) => handleSourceChainChange(event.currentTarget.value)}
            disabled={isBusy}
          >
            {Object.entries(sourceChains).map(([id, chain]) => (
              <option key={id} value={id}>
                {chain.name}
              </option>
            ))}
          </select>
        </label>

        <label className="live-swap-field">
          <span>Pay with</span>
          <select
            className="live-swap-control"
            value={sourceToken.address}
            onChange={(event) => handleSourceTokenChange(event.currentTarget.value)}
            disabled={isBusy}
          >
            {sourceChain.tokens.map((token) => (
              <option key={token.address} value={token.address}>
                {token.symbol}
              </option>
            ))}
          </select>
        </label>

        <label className="live-swap-field">
          <span>Amount</span>
          <input
            className="live-swap-control"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={amount}
            onChange={(event) => handleAmountChange(event.currentTarget.value)}
            disabled={isBusy}
          />
        </label>
      </div>

      <div className="live-swap-destination">
        <span>You receive</span>
        <strong>$APE on World Chain</strong>
      </div>

      {quote && (
        <div className="live-swap-quote" aria-live="polite">
          <div>
            <span>Minimum received</span>
            <strong>
              {formatTokenAmount(quote.route.toAmountMin, WORLD_APE.decimals)} APE
            </strong>
          </div>
          <div>
            <span>Route</span>
            <strong>
              {quote.route.steps.map((step) => step.tool).join(" → ") || "LI.FI"}
            </strong>
          </div>
          {quote.route.gasCostUSD && (
            <div>
              <span>Estimated network costs</span>
              <strong>About ${Number(quote.route.gasCostUSD).toFixed(2)}</strong>
            </div>
          )}
        </div>
      )}

      <button
        className="button button-gold live-swap-submit"
        type="button"
        onClick={handlePrimaryAction}
        disabled={isBusy}
      >
        {primaryLabel}
      </button>

      {quote && !isBusy && (
        <button
          className="live-swap-refresh"
          type="button"
          onClick={() => void requestQuote()}
        >
          Refresh quote
        </button>
      )}

      {error && <p className="live-swap-error" role="alert">{error}</p>}
      {message && <p className="live-swap-message" role="status">{message}</p>}

      {sourceChainId === worldChain.id &&
        sourceToken.address === WORLD_WLD.address && (
          <a
            className="swap-uniswap-fallback"
            href={UNISWAP_APE_SWAP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Prefer Uniswap? Open the WLD to APE swap on World Chain
          </a>
        )}

      <p className="live-swap-disclaimer">
        Routes are provided by LI.FI and can change. You may need to approve the
        source token and pay gas on the selected network. Review the token,
        minimum output, fees, and every wallet prompt before confirming.
        Cross-chain transfers may take longer and cannot be reversed.
      </p>
    </div>
  );
}
