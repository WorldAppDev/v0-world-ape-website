"use client";

import { useState } from "react";
import { LiveSwapPanel } from "@/components/live-swap-panel";
import {
  UNISWAP_APE_SWAP_URL,
  WORLD_APE,
} from "@/lib/web3-config";

export function SwapSection() {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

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
          Swap WLD or USDC on World Chain, Ethereum, or Base for $APE.
          Review the route and confirm every transaction in your wallet.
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

        <LiveSwapPanel />

        <a
          className="swap-uniswap-fallback"
          href={UNISWAP_APE_SWAP_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Prefer Uniswap? Open the swap there
        </a>
      </div>
    </section>
  );
}
