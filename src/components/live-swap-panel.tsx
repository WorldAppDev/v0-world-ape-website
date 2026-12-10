"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import {
  createClient,
  executeRoute,
  getRoutes,
  type Route,
  type RouteExtended,
} from "@lifi/sdk";
import { EthereumProvider } from "@lifi/sdk-provider-ethereum";
import { erc20Abi, formatUnits, parseUnits } from "viem";
import {
  useAccount,
  useReadContract,
  useSwitchChain,
  useWatchAsset,
  useWalletClient,
} from "wagmi";
import {
  BASE_USDC,
  ETHEREUM_USDC,
  supportedChains,
  WORLD_APE,
  WORLD_USDC,
  WORLD_WLD,
  worldChain,
} from "@/lib/web3-config";

const ACTIVITY_STORAGE_PREFIX = "worldape:swap-activity:";
const ACTIVITY_STORAGE_UNAVAILABLE = "__worldape_storage_unavailable__";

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
type Direction = "buy" | "sell";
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
type Action =
  | "quote"
  | "swap"
  | "confirming"
  | "switch"
  | "add-asset"
  | null;
type ActivityStatus = "awaiting_wallet" | "pending" | "completed" | "failed";
type ActivityTransaction = {
  type: string;
  status: string;
  chainId: number;
  txHash: string;
};
type ActivityRecord = {
  id: string;
  walletAddress: string;
  createdAt: number;
  fromAmount: string;
  fromToken: string;
  fromChainName: string;
  minimumReceived: string;
  toToken?: string;
  toChainName?: string;
  status: ActivityStatus;
  transactions: ActivityTransaction[];
  errorMessage?: string;
};

function getCurrentTimestamp() {
  return Date.now();
}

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
    !/^\d+$/.test(route.toAmount) ||
    BigInt(route.toAmount) <= BigInt(0)
  ) {
    throw new Error("The returned route did not include a valid estimated output.");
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

function formatUsdEstimate(amount: string) {
  const usd = Number(amount);
  if (!Number.isFinite(usd) || usd < 0) {
    return "Unavailable";
  }
  if (usd === 0) {
    return "No route cost reported";
  }
  if (usd < 0.01) {
    return "Less than $0.01";
  }
  return `About $${usd.toFixed(2)}`;
}

function isActivityRecord(value: unknown): value is ActivityRecord {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.walletAddress === "string" &&
    typeof record.createdAt === "number" &&
    typeof record.fromAmount === "string" &&
    typeof record.fromToken === "string" &&
    typeof record.fromChainName === "string" &&
    typeof record.minimumReceived === "string" &&
    (record.toToken === undefined || typeof record.toToken === "string") &&
    (record.toChainName === undefined ||
      typeof record.toChainName === "string") &&
    (record.status === "awaiting_wallet" ||
      record.status === "pending" ||
      record.status === "completed" ||
      record.status === "failed") &&
    Array.isArray(record.transactions) &&
    record.transactions.every((transaction: unknown) => {
      if (!transaction || typeof transaction !== "object") {
        return false;
      }

      const entry = transaction as Record<string, unknown>;
      return (
        typeof entry.type === "string" &&
        typeof entry.status === "string" &&
        typeof entry.chainId === "number" &&
        typeof entry.txHash === "string"
      );
    }) &&
    (record.errorMessage === undefined ||
      typeof record.errorMessage === "string")
  );
}

function getErrorMessages(error: unknown) {
  const messages: string[] = [];
  const seen = new Set<object>();
  let current = error;

  while (
    current !== null &&
    typeof current === "object" &&
    !seen.has(current)
  ) {
    seen.add(current);
    if ("message" in current && typeof current.message === "string") {
      messages.push(current.message);
    }
    current = "cause" in current ? current.cause : undefined;
  }

  if (typeof error === "string") {
    messages.push(error);
  }
  return messages;
}

function formatExecutionError(
  error: unknown,
  sourceToken: string,
  sourceChainName: string,
) {
  const messages = getErrorMessages(error);
  const details = messages.join(" ");
  const feeShortfall = details.match(
    /Insufficient ([A-Z0-9_-]+) for fees/i,
  );
  if (feeShortfall) {
    return `Not sent: add a little ${feeShortfall[1]} on ${sourceChainName} for network fees, then refresh the quote. No funds were sent.`;
  }

  const tokenShortfall = details.match(
    /Your ([A-Z0-9_-]+) balance is too low/i,
  );
  if (tokenShortfall) {
    return `Not sent: the route needs more available ${tokenShortfall[1]} on ${sourceChainName} than your wallet has. Lower the amount or refresh the balance, then retry. No funds were sent.`;
  }

  if (/(?:BalanceError|balance is too low)/i.test(details)) {
    const nativeSymbol =
      supportedChains.find((chain) => chain.name === sourceChainName)
        ?.nativeCurrency.symbol ?? "network gas";
    return `Not sent: check your ${sourceToken} balance and a little ${nativeSymbol} on ${sourceChainName} for network fees, then refresh the quote. No funds were sent.`;
  }

  return (
    messages[0]?.replace(/\s*LI\.FI SDK version:.*$/i, "").trim() ||
    "The swap could not continue. Refresh the quote and try again."
  );
}

function getActivityTransactions(route: RouteExtended) {
  return route.steps.flatMap((step) =>
    (step.execution?.actions ?? []).flatMap((action) =>
      action.txHash
        ? [
            {
              type: action.type,
              status: action.status,
              chainId: action.chainId ?? step.action.fromChainId,
              txHash: action.txHash,
            },
          ]
        : [],
    ),
  );
}

function getActivityStatus(route: RouteExtended): ActivityStatus {
  const actions = route.steps.flatMap(
    (step) => step.execution?.actions ?? [],
  );
  if (
    route.steps.some(
      (step) =>
        step.execution?.status === "FAILED" ||
        step.execution?.actions.some(
          (action) =>
            action.status === "FAILED" && action.txFinal === true,
        ),
    )
  ) {
    return "failed";
  }
  if (
    route.steps.length > 0 &&
    route.steps.every((step) => step.execution?.status === "DONE")
  ) {
    return "completed";
  }
  if (
    actions.some((action) => action.status === "PENDING") ||
    route.steps.some((step) => step.execution?.status === "PENDING")
  ) {
    return "pending";
  }
  return "awaiting_wallet";
}

function getActivityError(route: RouteExtended) {
  const sourceChain = supportedChains.find(
    (chain) => chain.id === route.fromChainId,
  );
  const sourceChainName = sourceChain?.name ?? `Chain ${route.fromChainId}`;
  for (const step of route.steps) {
    if (step.execution?.error?.message) {
      return formatExecutionError(
        step.execution.error.message,
        route.fromToken.symbol,
        sourceChainName,
      );
    }
    for (const action of step.execution?.actions ?? []) {
      if (action.error?.message) {
        return formatExecutionError(
          action.error.message,
          route.fromToken.symbol,
          sourceChainName,
        );
      }
    }
  }
  return undefined;
}

function makeActivityRecord(
  route: Route,
  walletAddress: string,
  createdAt: number,
  status: ActivityStatus,
  transactions: ActivityTransaction[] = [],
  errorMessage?: string,
): ActivityRecord {
  const sourceChain = supportedChains.find(
    (chain) => chain.id === route.fromChainId,
  );

  return {
    id: route.id,
    walletAddress,
    createdAt,
    fromAmount: formatTokenAmount(
      route.fromAmount,
      route.fromToken.decimals,
    ),
    fromToken: route.fromToken.symbol,
    fromChainName: sourceChain?.name ?? `Chain ${route.fromChainId}`,
    minimumReceived: formatTokenAmount(
      route.toAmountMin,
      route.toToken.decimals,
    ),
    toToken: route.toToken.symbol,
    toChainName:
      supportedChains.find((chain) => chain.id === route.toChainId)?.name ??
      `Chain ${route.toChainId}`,
    status,
    transactions,
    ...(errorMessage ? { errorMessage } : {}),
  };
}

function getRouteProgressMessage(route: RouteExtended) {
  const actions = route.steps.flatMap(
    (step) => step.execution?.actions ?? [],
  );
  const walletAction = [...actions]
    .reverse()
    .find(
      (action) =>
        action.status === "ACTION_REQUIRED" ||
        action.status === "RESET_REQUIRED" ||
        action.status === "MESSAGE_REQUIRED",
    );

  if (
    walletAction?.type === "SET_ALLOWANCE" ||
    walletAction?.type === "RESET_ALLOWANCE"
  ) {
    return "Review the token approval in your wallet. Approval alone does not complete the swap.";
  }
  if (walletAction) {
    return "Review and confirm the requested transaction in your wallet.";
  }

  const pendingAction = [...actions]
    .reverse()
    .find((action) => action.status === "PENDING");
  if (pendingAction) {
    return "Transaction submitted. Waiting for network confirmation; follow its link below.";
  }
  if (getActivityStatus(route) === "completed") {
    const destinationChain =
      supportedChains.find((chain) => chain.id === route.toChainId)?.name ??
      `Chain ${route.toChainId}`;
    return `Swap complete. ${route.toToken.symbol} was delivered to your wallet on ${destinationChain}.`;
  }
  if (getActivityStatus(route) === "failed") {
    return "The route reported a failure. Review the transaction details below.";
  }

  const lastAction = actions[actions.length - 1];
  if (
    lastAction?.type === "SET_ALLOWANCE" &&
    lastAction.status === "DONE"
  ) {
    return "Approval confirmed. Waiting for the swap transaction to appear in your wallet.";
  }
  return "Check your wallet for the next approval or swap request. Each requested transaction must be confirmed for the swap to proceed.";
}

function activityStatusLabel(status: ActivityStatus) {
  switch (status) {
    case "awaiting_wallet":
      return "Waiting for wallet";
    case "pending":
      return "Pending";
    case "completed":
      return "Completed";
    case "failed":
      return "Failed";
  }
}

function activityStatusText(record: ActivityRecord) {
  if (
    record.status === "failed" &&
    record.transactions.length === 0 &&
    record.errorMessage?.startsWith("Not sent:")
  ) {
    return "Not sent";
  }
  return activityStatusLabel(record.status);
}

function activityActionLabel(type: string) {
  switch (type) {
    case "SET_ALLOWANCE":
    case "RESET_ALLOWANCE":
      return "Token approval";
    case "SWAP":
      return "Swap";
    case "CROSS_CHAIN":
      return "Cross-chain transfer";
    case "RECEIVING_CHAIN":
      return "Destination settlement";
    default:
      return "Wallet transaction";
  }
}

function transactionUrl(transaction: ActivityTransaction) {
  if (!/^0x[0-9a-f]{64}$/i.test(transaction.txHash)) {
    return null;
  }
  const chain = supportedChains.find(
    (candidate) => candidate.id === transaction.chainId,
  );
  const explorer = chain?.blockExplorers?.default.url;
  return explorer ? `${explorer}/tx/${transaction.txHash}` : null;
}

function upsertActivity(records: ActivityRecord[], record: ActivityRecord) {
  return [
    record,
    ...records.filter((existing) => existing.id !== record.id),
  ].sort((first, second) => second.createdAt - first.createdAt);
}

export function LiveSwapPanel() {
  const { address, chainId } = useAccount();
  const { data: walletClient } = useWalletClient();
  const { switchChainAsync } = useSwitchChain();
  const { watchAssetAsync } = useWatchAsset();
  const { openConnectModal } = useConnectModal();
  const [direction, setDirection] = useState<Direction>("buy");
  const [manualSelection, setManualSelection] = useState<{
    forWalletChainId: number | undefined;
    chainId: SourceChainId;
    tokenAddress: string;
  } | null>(null);
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<SavedQuote | null>(null);
  const [action, setAction] = useState<Action>(null);
  const [showAddApeButton, setShowAddApeButton] = useState(false);
  const [worldChainAddedAddress, setWorldChainAddedAddress] = useState<
    string | null
  >(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sessionActivity, setSessionActivity] = useState<ActivityRecord[]>([]);
  const [activityWriteError, setActivityWriteError] = useState<{
    walletAddress: string;
    message: string;
  } | null>(null);
  const currentAddress = useRef(address);
  const activityKey = address
    ? `${ACTIVITY_STORAGE_PREFIX}${address.toLowerCase()}`
    : null;

  useEffect(() => {
    currentAddress.current = address;
  }, [address]);

  const subscribeToActivity = useCallback(
    (onChange: () => void) => {
      if (!activityKey) {
        return () => {};
      }

      const handleStorage = (event: StorageEvent) => {
        if (event.key === activityKey || event.key === null) {
          onChange();
        }
      };
      const handleActivityChange = (event: Event) => {
        if (
          event instanceof CustomEvent &&
          event.detail === activityKey
        ) {
          onChange();
        }
      };

      window.addEventListener("storage", handleStorage);
      window.addEventListener(
        "worldape:swap-activity-changed",
        handleActivityChange,
      );
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(
          "worldape:swap-activity-changed",
          handleActivityChange,
        );
      };
    },
    [activityKey],
  );
  const getActivitySnapshot = useCallback(() => {
    if (!activityKey) {
      return "[]";
    }
    try {
      return window.localStorage.getItem(activityKey) ?? "[]";
    } catch {
      return ACTIVITY_STORAGE_UNAVAILABLE;
    }
  }, [activityKey]);
  const activitySnapshot = useSyncExternalStore(
    subscribeToActivity,
    getActivitySnapshot,
    () => "[]",
  );
  const storedActivity = useMemo(() => {
    if (activitySnapshot === ACTIVITY_STORAGE_UNAVAILABLE) {
      return {
        records: [],
        notice: "Saved swap activity is unavailable in this browser.",
      };
    }
    try {
      const parsed: unknown = JSON.parse(activitySnapshot);
      if (!Array.isArray(parsed)) {
        return {
          records: [],
          notice: "Saved swap activity could not be read.",
        };
      }

      const records: ActivityRecord[] = parsed
        .filter(isActivityRecord)
        .map((record) => ({
          ...record,
          toToken: record.toToken ?? WORLD_APE.symbol,
          toChainName: record.toChainName ?? worldChain.name,
          ...(record.errorMessage
            ? {
                errorMessage: formatExecutionError(
                  record.errorMessage,
                  record.fromToken,
                  record.fromChainName,
                ),
              }
            : {}),
        }));
      return {
        records,
        notice:
          records.length === parsed.length
            ? ""
            : "Some saved swap activity could not be restored.",
      };
    } catch {
      return {
        records: [],
        notice: "Saved swap activity could not be read.",
      };
    }
  }, [activitySnapshot]);
  const activity = useMemo(() => {
    const owner = address?.toLowerCase();
    const records = storedActivity.records.filter(
      (record) => record.walletAddress.toLowerCase() === owner,
    );
    return sessionActivity
      .filter((record) => record.walletAddress.toLowerCase() === owner)
      .reduce<ActivityRecord[]>(
        (current, record) => upsertActivity(current, record),
        records,
      );
  }, [address, sessionActivity, storedActivity.records]);
  const activityNotice =
    activityWriteError &&
    activityWriteError.walletAddress === address?.toLowerCase()
      ? activityWriteError.message
      : storedActivity.notice;

  function saveActivityRecord(record: ActivityRecord) {
    if (
      currentAddress.current?.toLowerCase() !==
      record.walletAddress.toLowerCase()
    ) {
      return;
    }
    setSessionActivity((current) => upsertActivity(current, record));
    const key = `${ACTIVITY_STORAGE_PREFIX}${record.walletAddress.toLowerCase()}`;
    try {
      const stored = window.localStorage.getItem(key);
      let records: ActivityRecord[] = [];
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
          throw new Error("Saved activity is not a list.");
        }
        records = parsed.filter(isActivityRecord);
      }
      window.localStorage.setItem(
        key,
        JSON.stringify(upsertActivity(records, record)),
      );
      setActivityWriteError(null);
      window.dispatchEvent(
        new CustomEvent("worldape:swap-activity-changed", { detail: key }),
      );
    } catch {
      setActivityWriteError({
        walletAddress: record.walletAddress.toLowerCase(),
        message:
          "Swap activity is visible now but could not be saved in this browser.",
      });
    }
  }

  const activeBuyChainId: SourceChainId =
    manualSelection && manualSelection.forWalletChainId === chainId
      ? manualSelection.chainId
      : chainId !== undefined && isSourceChainId(chainId)
        ? chainId
        : 480;
  const activeBuyTokenAddress =
    manualSelection && manualSelection.forWalletChainId === chainId
      ? manualSelection.tokenAddress
      : sourceChains[activeBuyChainId].tokens[0].address;
  const effectiveSourceChainId: SourceChainId =
    direction === "sell" ? 480 : activeBuyChainId;
  const sourceChain = sourceChains[effectiveSourceChainId];
  const sourceToken =
    direction === "sell"
      ? WORLD_APE
      : sourceChain.tokens.find(
          (token) =>
            token.address.toLowerCase() === activeBuyTokenAddress.toLowerCase(),
        ) ?? sourceChain.tokens[0];
  const destinationChainId = direction === "sell" ? 8453 : worldChain.id;
  const destinationChainName = direction === "sell" ? "Base" : "World Chain";
  const destinationToken = direction === "sell" ? BASE_USDC : WORLD_APE;
  const worldChainAdded =
    address?.toLowerCase() === worldChainAddedAddress;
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
  const walletOnSourceChain = chainId === effectiveSourceChainId;
  const sourceBalance = useReadContract({
    address: sourceToken.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: effectiveSourceChainId,
    query: {
      enabled: Boolean(address),
      refetchOnWindowFocus: true,
    },
  });
  const refetchSourceBalance = sourceBalance.refetch;

  useEffect(() => {
    const refresh = () => {
      void refetchSourceBalance();
    };
    window.addEventListener("worldape:swap-complete", refresh);
    return () => {
      window.removeEventListener("worldape:swap-complete", refresh);
    };
  }, [refetchSourceBalance]);

  const formattedSourceBalance =
    sourceBalance.data === undefined
      ? null
      : Number(
          formatUnits(sourceBalance.data, sourceToken.decimals),
        ).toLocaleString(undefined, {
          maximumFractionDigits: 4,
        });

  function applyMaxAmount() {
    if (sourceBalance.data === undefined) {
      return;
    }
    setAmount(formatUnits(sourceBalance.data, sourceToken.decimals));
    setQuote(null);
    setError("");
    setMessage("");
  }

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
      fromChainId: effectiveSourceChainId,
      fromTokenAddress: sourceToken.address,
      fromAmount: rawAmount.toString(),
      fromAddress: address,
      toChainId: destinationChainId,
      toTokenAddress: destinationToken.address,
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
      setQuote({ route, request, createdAt: getCurrentTimestamp() });
      setMessage(
        `Quote ready. Review the estimated and minimum ${destinationToken.symbol}, route, and fees. Your wallet may show separate approval or network charges. Nothing is sent until you confirm.`,
      );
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
      if (effectiveSourceChainId === worldChain.id) {
        if (!walletClient) {
          throw new Error("Connect your wallet before adding World Chain.");
        }
        await walletClient.addChain({ chain: worldChain });
        setWorldChainAddedAddress(address?.toLowerCase() ?? null);
        setMessage(
          "World Chain was added to your wallet. Select World Chain in your wallet's network menu, then request a fresh quote. No funds were sent.",
        );
        return;
      }

      await switchChainAsync({ chainId: effectiveSourceChainId });
      setMessage(`Wallet switched to ${sourceChain.name}. Request a fresh quote.`);
    } catch (caught) {
      setError(
        effectiveSourceChainId === worldChain.id
          ? `Could not add World Chain to your wallet: ${
              caught instanceof Error
                ? caught.message
                : "the wallet rejected the request."
            } Add it in your wallet's network settings, switch to it, then retry. No funds were sent.`
          : caught instanceof Error
            ? caught.message
            : `Could not switch to ${sourceChain.name}.`,
      );
    } finally {
      setAction(null);
    }
  }

  async function addApeToWallet() {
    setError("");
    setMessage("");
    setAction("add-asset");
    try {
      if (chainId !== worldChain.id) {
        if (!walletClient) {
          throw new Error("Connect your wallet before adding World Chain.");
        }
        await walletClient.addChain({ chain: worldChain });
        setWorldChainAddedAddress(address?.toLowerCase() ?? null);
        setMessage(
          "World Chain was added to your wallet. Select it in your wallet's network menu, then choose Add APE to wallet again. No funds were sent.",
        );
        return;
      }

      const added = await watchAssetAsync({
        type: "ERC20",
        options: {
          address: WORLD_APE.address,
          symbol: WORLD_APE.symbol,
          decimals: WORLD_APE.decimals,
        },
      });

      if (added) {
        setShowAddApeButton(false);
        setMessage("World Chain and APE were added to your wallet.");
      } else {
        setMessage(
          "Your wallet did not add APE. The tokens remain at your connected address on World Chain.",
        );
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? `Could not add APE to your wallet: ${caught.message}`
          : "Could not add APE to your wallet. Your tokens remain at your connected address on World Chain.",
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
    if (getCurrentTimestamp() - quote.createdAt > 60_000) {
      setQuote(null);
      setError("This quote is over one minute old. Request a fresh quote.");
      return;
    }

    setAction("swap");
    let activeActivity: ActivityRecord | null = null;
    try {
      const response = await getRoutes(client, quote.request);
      const freshRoute = validateRoute(response.routes[0], quote.request);
      if (BigInt(freshRoute.toAmountMin) < BigInt(quote.route.toAmountMin)) {
        setQuote({
          ...quote,
          route: freshRoute,
          createdAt: getCurrentTimestamp(),
        });
        setError("The minimum output changed. Review the updated quote before swapping.");
        return;
      }

      const startedAt = getCurrentTimestamp();
      activeActivity = makeActivityRecord(
        freshRoute,
        address,
        startedAt,
        "awaiting_wallet",
      );
      saveActivityRecord(activeActivity);
      setMessage(
        "Check the amount and fees in every wallet prompt. A pre-authorization may differ from the swap amount; approve only if the request is expected.",
      );

      const result = await executeRoute(client, freshRoute, {
        updateRouteHook: (updatedRoute) => {
          const routeActions = updatedRoute.steps.flatMap(
            (step) => step.execution?.actions ?? [],
          );
          const walletActionRequired = routeActions.some(
            (action) =>
              action.status === "ACTION_REQUIRED" ||
              action.status === "RESET_REQUIRED" ||
              action.status === "MESSAGE_REQUIRED",
          );
          setAction(
            !walletActionRequired &&
              getActivityStatus(updatedRoute) === "pending"
              ? "confirming"
              : "swap",
          );
          const nextActivity = makeActivityRecord(
            updatedRoute,
            address,
            startedAt,
            getActivityStatus(updatedRoute),
            getActivityTransactions(updatedRoute),
            getActivityError(updatedRoute),
          );
          activeActivity = nextActivity;
          saveActivityRecord(nextActivity);
          setMessage(getRouteProgressMessage(updatedRoute));
        },
      });
      const resultTransactions = getActivityTransactions(result);
      const resultStatus = getActivityStatus(result);
      activeActivity = makeActivityRecord(
        result,
        address,
        startedAt,
        resultStatus,
        resultTransactions,
        getActivityError(result),
      );
      saveActivityRecord(activeActivity);
      if (
        resultStatus === "completed" ||
        resultStatus === "failed" ||
        resultTransactions.length > 0
      ) {
        setQuote(null);
      }
      if (resultStatus === "failed") {
        setError(
          getActivityError(result) ?? "The route reported a failed transaction.",
        );
      } else {
        setMessage(getRouteProgressMessage(result));
        if (resultStatus === "completed") {
          const receivedApeOnWorldChain =
            result.toChainId === worldChain.id &&
            result.toToken.address.toLowerCase() ===
              WORLD_APE.address.toLowerCase();
          setShowAddApeButton(receivedApeOnWorldChain);
          setMessage(
            `Swap complete. ${result.toToken.symbol} was sent to your connected wallet on ${destinationChainName}.`,
          );
          window.dispatchEvent(new Event("worldape:swap-complete"));
        }
      }
    } catch (caught) {
      const errorMessage = formatExecutionError(
        caught,
        sourceToken.symbol,
        sourceChain.name,
      );
      if (activeActivity) {
        saveActivityRecord({
          ...activeActivity,
          status: "failed",
          errorMessage,
        });
      }
      setError(errorMessage);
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
      if (effectiveSourceChainId === worldChain.id && worldChainAdded) {
        setMessage(
          "Select World Chain in your wallet's network menu, then request a fresh quote. No funds were sent.",
        );
        return;
      }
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

    setManualSelection({
      forWalletChainId: chainId,
      chainId: nextChainId,
      tokenAddress: sourceChains[nextChainId].tokens[0].address,
    });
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

    setManualSelection({
      forWalletChainId: chainId,
      chainId: activeBuyChainId,
      tokenAddress: nextToken.address,
    });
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

  function setSwapDirection(nextDirection: Direction) {
    if (nextDirection === direction) {
      return;
    }
    setDirection(nextDirection);
    if (nextDirection === "buy") {
      setManualSelection(null);
    }
    setAmount("");
    setQuote(null);
    setShowAddApeButton(false);
    setError("");
    setMessage("");
  }

  const isBusy = action !== null;
  const primaryLabel =
    action === "quote"
      ? "Finding best route..."
      : action === "swap"
        ? "Waiting for wallet..."
        : action === "confirming"
          ? "Waiting for network confirmation..."
        : action === "switch"
          ? "Switching network..."
          : !address
            ? "Connect wallet"
            : !walletOnSourceChain
              ? effectiveSourceChainId === worldChain.id
                ? worldChainAdded
                  ? "Switch to World Chain in your wallet"
                  : "Add World Chain to wallet"
                : `Switch to ${sourceChain.name}`
              : quote
                ? "Review and swap"
                : "Get live quote";

  return (
    <div className="live-swap-panel">
      <div className="swap-mode-tabs" role="tablist" aria-label="Swap mode">
        <button
          className={`swap-mode-tab${direction === "buy" ? " is-active" : ""}`}
          type="button"
          role="tab"
          aria-selected={direction === "buy"}
          onClick={() => setSwapDirection("buy")}
          disabled={isBusy}
        >
          Buy $APE
        </button>
        <button
          className={`swap-mode-tab${direction === "sell" ? " is-active" : ""}`}
          type="button"
          role="tab"
          aria-selected={direction === "sell"}
          onClick={() => setSwapDirection("sell")}
          disabled={isBusy}
        >
          Sell $APE
        </button>
      </div>

      {direction === "buy" ? (
        <div className="swap-selectors">
          <div className="swap-pill-group">
            <span className="swap-pill-label">Network</span>
            <div className="swap-pill-row">
              {([8453, 480, 1] as const).map((id) => {
                const chain = sourceChains[id];
                const isSelected = effectiveSourceChainId === id;
                const isWalletChain = chainId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`swap-pill${isSelected ? " is-active" : ""}`}
                    onClick={() => handleSourceChainChange(String(id))}
                    disabled={isBusy}
                  >
                    {isWalletChain && <span className="swap-pill-dot" />}
                    {chain.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="swap-pill-group">
            <span className="swap-pill-label">Pay with</span>
            <div className="swap-pill-row">
              {sourceChain.tokens.map((token) => {
                const isSelected =
                  sourceToken.address.toLowerCase() ===
                  token.address.toLowerCase();
                return (
                  <button
                    key={token.address}
                    type="button"
                    className={`swap-pill${isSelected ? " is-active" : ""}`}
                    onClick={() => handleSourceTokenChange(token.address)}
                    disabled={isBusy}
                  >
                    {token.symbol}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="live-swap-destination">
          <span>From</span>
          <strong>APE on World Chain</strong>
        </div>
      )}

      <label className="live-swap-field">
        <span className="live-swap-label-row">
          <span>Amount ({sourceToken.symbol})</span>
          {address && (
            <span className="live-swap-balance">
              {sourceBalance.isLoading
                ? "Balance: …"
                : formattedSourceBalance !== null
                  ? `Bal: ${formattedSourceBalance} ${sourceToken.symbol}`
                  : ""}
              {sourceBalance.data !== undefined &&
                sourceBalance.data > BigInt(0) && (
                  <button
                    className="live-swap-max"
                    type="button"
                    onClick={applyMaxAmount}
                    disabled={isBusy}
                  >
                    Max
                  </button>
                )}
            </span>
          )}
        </span>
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

      <div className="live-swap-destination">
        <span>You receive</span>
        <strong>
          {destinationToken.symbol} on {destinationChainName}
        </strong>
      </div>

      {quote && (
        <div className="live-swap-quote" aria-live="polite">
          <div>
            <span>Estimated receive</span>
            <strong>
              {formatTokenAmount(
                quote.route.toAmount,
                destinationToken.decimals,
              )}{" "}
              {destinationToken.symbol}
            </strong>
          </div>
          <div>
            <span>Minimum received</span>
            <strong>
              {formatTokenAmount(
                quote.route.toAmountMin,
                destinationToken.decimals,
              )}{" "}
              {destinationToken.symbol}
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
              <span>Estimated route costs</span>
              <strong>{formatUsdEstimate(quote.route.gasCostUSD)}</strong>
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

      {showAddApeButton && address && (
        <button
        className="button button-outline"
        type="button"
        onClick={() => void addApeToWallet()}
        disabled={isBusy}
        >
        {action === "add-asset"
          ? "Adding APE to wallet..."
          : "Add APE to wallet"}
        </button>
      )}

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

      <section className="swap-activity" aria-live="polite">
        <div className="swap-activity-heading">
          <div>
            <h4>World Ape activity</h4>
            <p>
              Swaps started here · saved in this browser; status is last reported
            </p>
          </div>
        </div>
        {activityNotice && (
          <p className="swap-activity-notice" role="status">
            {activityNotice}
          </p>
        )}
        {!address ? (
          <p className="swap-activity-empty">
            Connect your wallet to view this device&apos;s swap activity.
          </p>
        ) : activity.length === 0 ? (
          <p className="swap-activity-empty">
            Swaps you start here will appear with their approval and transaction links.
          </p>
        ) : (
          <ol className="swap-activity-list">
            {activity.map((record) => (
              <li className="swap-activity-item" key={record.id}>
                <div className="swap-activity-summary">
                  <div>
                    <strong>
                      {record.fromAmount} {record.fromToken}
                      <span aria-hidden="true"> → </span>
                      {record.minimumReceived}{" "}
                      {record.toToken ?? WORLD_APE.symbol}
                      <span>
                        {" "}
                        on {record.toChainName ?? worldChain.name}
                      </span>
                    </strong>
                    <span>
                      {record.fromChainName} ·{" "}
                      {new Date(record.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <span
                    className={`swap-activity-status is-${record.status}${activityStatusText(record) === "Not sent" ? " is-not-sent" : ""}`}
                  >
                    {activityStatusText(record)}
                  </span>
                </div>
                {record.errorMessage && (
                  <p
                    className={`swap-activity-error${activityStatusText(record) === "Not sent" ? " is-not-sent" : ""}`}
                  >
                    {record.errorMessage}
                  </p>
                )}
                {record.transactions.length > 0 && (
                  <ul className="swap-activity-transactions">
                    {record.transactions.map((transaction, index) => {
                      const url = transactionUrl(transaction);
                      return (
                        <li
                          key={`${record.id}:${transaction.txHash}:${index}`}
                        >
                          <span>
                            {activityActionLabel(transaction.type)} ·{" "}
                            {transaction.status.toLowerCase().replace(/_/g, " ")}
                          </span>
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View transaction
                            </a>
                          ) : (
                            <span className="swap-activity-hash">
                              {transaction.txHash.slice(0, 10)}…
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <p className="live-swap-disclaimer">
        {direction === "sell" &&
          "APE is sent from World Chain; USDC is delivered to the same wallet address on Base. Keep a little ETH on World Chain for network fees. "}
        Routes are provided by LI.FI and can change. You may need to approve the
        source token and pay gas on the selected network. Review the token,
        minimum output, fees, and every wallet prompt before confirming.
        Cross-chain transfers may take longer and cannot be reversed.
      </p>
    </div>
  );
}
