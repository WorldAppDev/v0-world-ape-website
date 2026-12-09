"use client";

import Image from "next/image";
import { useState } from "react";
import { WalletButton } from "@/components/wallet-button";
import { WorldIdVerifyButton } from "@/components/world-id-verify-button";
import { WORLD_APE } from "@/lib/web3-config";

export function MiniAppHome() {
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
          : "Could not copy the token contract address.",
      );
    }
  }

  return (
    <main className="mini-app-page">
      <header className="mini-app-header">
        <div className="mini-app-avatar">
          <Image
            src="/world-ape-thumbs-up.png"
            alt="World Ape astronaut mascot"
            fill
            sizes="64px"
            priority
          />
        </div>
        <div>
          <p className="mini-app-eyebrow">APE CLUB</p>
          <h1>Meet World Ape</h1>
          <p>A community token on World Chain.</p>
        </div>
      </header>

      <section className="mini-app-token-card" aria-labelledby="mini-app-token">
        <p className="mini-app-eyebrow">TOKEN FIELD GUIDE</p>
        <h2 id="mini-app-token">$APE</h2>
        <div className="mini-app-token-detail">
          <span>Network</span>
          <strong>World Chain · 480</strong>
        </div>
        <div className="mini-app-token-detail mini-app-contract">
          <span>Contract address</span>
          <code>{WORLD_APE.address}</code>
          <button
            className="button button-outline"
            onClick={copyContractAddress}
            type="button"
          >
            {copied ? "Copied" : "Copy address"}
          </button>
        </div>
        {copyError && (
          <p className="mini-app-copy-error" role="alert">
            {copyError}
          </p>
        )}
        <a
          className="mini-app-explorer-link"
          href={`https://worldscan.org/token/${WORLD_APE.address}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View token on Worldscan <span aria-hidden="true">↗</span>
        </a>
      </section>

      <section className="mini-app-verify-card" aria-labelledby="mini-app-verify">
        <p className="mini-app-eyebrow">YOUR WALLET, YOUR CHOICE</p>
        <h2 id="mini-app-verify">Connect and verify</h2>
        <p>
          Connect your World App wallet, then optionally verify your World ID.
          Verification is not saved or used to gate swaps.
        </p>
        <div className="mini-app-actions">
          <WalletButton />
          <WorldIdVerifyButton />
        </div>
      </section>

      <p className="mini-app-swap-note">
        Multichain swaps remain available on worldape.fun in your device
        browser; they are not offered inside this Mini App.
      </p>
    </main>
  );
}
