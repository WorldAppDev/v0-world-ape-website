"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { WidgetConfig } from "@lifi/widget";
import {
  UNISWAP_APE_SWAP_URL,
  WORLD_APE,
  WORLD_WLD,
} from "@/lib/web3-config";

const LiFiWidget = dynamic(
  () => import("@lifi/widget").then((module) => module.LiFiWidget),
  {
    ssr: false,
    loading: () => (
      <div className="widget-skeleton" aria-label="Loading bridge widget">
        <span className="skeleton-line skeleton-short" />
        <span className="skeleton-line" />
        <span className="skeleton-line" />
        <span className="skeleton-button" />
      </div>
    ),
  },
);

type SwapTab = "world-chain" | "bridge";
type BridgeDestination = "ape" | "wld";

export function SwapSection() {
  const [activeTab, setActiveTab] = useState<SwapTab>("world-chain");
  const [destination, setDestination] = useState<BridgeDestination>("ape");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const widgetConfig = useMemo<WidgetConfig>(
    () => ({
      integrator: "worldape",
      toChain: 480,
      toToken:
        destination === "ape" ? WORLD_APE.address : WORLD_WLD.address,
      appearance: "dark",
      variant: "compact",
      theme: {
        colorSchemes: {
          dark: {
            palette: {
              mode: "dark",
              primary: { main: "#f4c95d" },
              secondary: { main: "#51d9ed" },
              background: { default: "#0b1120", paper: "#111b2d" },
              text: { primary: "#f4f7fb", secondary: "#a8b5c8" },
            },
          },
        },
        shape: { borderRadius: 18 },
        container: {
          background: "#0b1120",
          border: "1px solid rgba(151, 177, 210, 0.14)",
          borderRadius: "18px",
          width: "100%",
        },
      },
      tokens: {
        include: [
          {
            chainId: 480,
            address: WORLD_APE.address,
            name: WORLD_APE.name,
            symbol: WORLD_APE.symbol,
            decimals: WORLD_APE.decimals,
            priceUSD: "0",
          },
        ],
      },
    }),
    [destination],
  );

  async function copyContractAddress() {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(WORLD_APE.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      setCopyError(
        error instanceof Error
          ? error.message
          : "Could not copy the contract address.",
      );
    }
  }

  return (
    <section className="swap-section section-shell" id="buy-ape">
      <div className="section-heading">
        <p className="eyebrow">TRADE ON YOUR TERMS</p>
        <h2>Buy &amp; swap <span>$APE</span></h2>
        <p className="section-lede">
          Swap on World Chain or bridge assets from another supported network.
          Always check the token address and review every wallet confirmation.
        </p>
      </div>

      <div className="swap-card">
        <div className="swap-card-top">
          <div>
            <p className="swap-label">WORLD APE TOKEN</p>
            <h3>One destination. Your route.</h3>
          </div>
          <button
            className="contract-pill"
            onClick={copyContractAddress}
            type="button"
            aria-label="Copy World Ape token contract address"
          >
            <span className="contract-dot" />
            <span>$APE&nbsp; 0x13e2...8360</span>
            <span className="copy-mark">{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
        {copyError && <p className="inline-error" role="alert">{copyError}</p>}

        <div className="swap-tabs" role="tablist" aria-label="Swap method">
          <button
            className={`swap-tab ${activeTab === "world-chain" ? "is-active" : ""}`}
            id="world-chain-tab"
            role="tab"
            aria-selected={activeTab === "world-chain"}
            aria-controls="world-chain-panel"
            onClick={() => setActiveTab("world-chain")}
            type="button"
          >
            <span className="tab-index">01</span> Swap on World Chain
          </button>
          <button
            className={`swap-tab ${activeTab === "bridge" ? "is-active" : ""}`}
            id="bridge-tab"
            role="tab"
            aria-selected={activeTab === "bridge"}
            aria-controls="bridge-panel"
            onClick={() => setActiveTab("bridge")}
            type="button"
          >
            <span className="tab-index">02</span> Cross-chain bridge
          </button>
        </div>

        {activeTab === "world-chain" ? (
          <div
            className="swap-tab-panel"
            id="world-chain-panel"
            role="tabpanel"
            aria-labelledby="world-chain-tab"
          >
            <div className="uniswap-panel">
              <div className="uniswap-mark" aria-hidden="true">U</div>
              <div className="uniswap-copy">
                <p className="uniswap-title">Swap with Uniswap</p>
                <p>
                  APE/WLD liquidity is available on World Chain. Uniswap will
                  show routes available for your selected tokens.
                </p>
              </div>
              <a
                className="button button-gold"
                href={UNISWAP_APE_SWAP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Uniswap
              </a>
            </div>
            <p className="swap-note">
              Uniswap prevents its trading app from being embedded on third-party
              sites, so the swap opens in a new tab. Confirm the World Chain
              network, token address, quote, and slippage before signing.
            </p>
          </div>
        ) : (
          <div
            className="swap-tab-panel"
            id="bridge-panel"
            role="tabpanel"
            aria-labelledby="bridge-tab"
          >
            <button
              className="route-toggle"
              onClick={() =>
                setDestination((current) => current === "ape" ? "wld" : "ape")
              }
              type="button"
              aria-pressed={destination === "wld"}
            >
              {destination === "ape"
                ? "If a direct route to $APE is unavailable, bridge to WLD on World Chain first, then swap WLD → $APE in the other tab."
                : "Destination set to WLD. After bridging, use the World Chain swap tab to swap WLD → $APE."}
              <span className="route-toggle-action">
                {destination === "ape" ? "Bridge to WLD" : "Use $APE"}
              </span>
            </button>
            <div className="lifi-widget-wrap">
              <LiFiWidget config={widgetConfig} integrator="worldape" />
            </div>
            <p className="swap-note">
              Routes, fees, delivery time, and availability are determined by
              LI.FI and the connected networks. Review the route in the wallet
              before confirming; cross-chain transfers are not reversible.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
