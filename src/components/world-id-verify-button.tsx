"use client";

import {
  IDKitRequestWidget,
  proofOfHuman,
  type IDKitResult,
  type RpContext,
} from "@worldcoin/idkit";
import { useState } from "react";
import { useAccount } from "wagmi";
import {
  WORLD_ID_ACTION,
  WORLD_ID_APP_ID,
  WORLD_ID_RP_ID,
} from "@/lib/world-id";

const appId =
  process.env.NEXT_PUBLIC_WORLD_ID_APP_ID || WORLD_ID_APP_ID;
const rpId =
  process.env.NEXT_PUBLIC_WORLD_ID_RP_ID || WORLD_ID_RP_ID;

function isAppId(value: string | undefined): value is `app_${string}` {
  return typeof value === "string" && value.startsWith("app_");
}

function isRpId(value: string | undefined): value is `rp_${string}` {
  return typeof value === "string" && value.startsWith("rp_");
}

function isRpContext(value: unknown): value is RpContext {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const context = value as Record<string, unknown>;

  return (
    typeof context.rp_id === "string" &&
    typeof context.nonce === "string" &&
    typeof context.created_at === "number" &&
    typeof context.expires_at === "number" &&
    typeof context.signature === "string"
  );
}

export function WorldIdVerifyButton() {
  const { address } = useAccount();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [rpContext, setRpContext] = useState<RpContext | null>(null);
  const [walletAddressForProof, setWalletAddressForProof] = useState<
    `0x${string}` | null
  >(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const isConfigured = isAppId(appId) && isRpId(rpId);

  async function beginVerification() {
    setMessage("");
    setIsError(false);
    setPending(true);

    try {
      const response = await fetch("/api/world-id/rp-context", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("World ID setup is incomplete. Please try again later.");
      }

      const body: unknown = await response.json();
      const returnedContext =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>).rp_context
          : null;

      if (
        !isRpContext(returnedContext) ||
        returnedContext.rp_id !== rpId
      ) {
        throw new Error("Could not start World ID verification. Please try again.");
      }

      setRpContext(returnedContext);
      setWalletAddressForProof(address ?? null);
      setOpen(true);
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not start World ID verification. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function verifyProof(result: IDKitResult) {
    if (!walletAddressForProof) {
      throw new Error("Connect a wallet before verifying with World ID.");
    }

    const response = await fetch("/api/world-id/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        idkitResponse: result,
        walletAddress: walletAddressForProof,
      }),
    });

    if (!response.ok) {
      throw new Error("World could not verify this proof. Please try again.");
    }
  }

  return (
    <div className="world-id-control">
      <button
        className="button world-id-button"
        disabled={!isConfigured || !address || pending}
        onClick={beginVerification}
        type="button"
        title={
          !isConfigured
            ? "World ID app configuration is required"
            : !address
              ? "Connect a wallet before verifying"
              : "Verify with World ID"
        }
      >
        {pending
          ? "Starting..."
          : message && !isError
            ? "World ID verified"
            : "Verify World ID"}
      </button>
      {!isConfigured && (
        <span className="world-id-setup-hint">Setup required</span>
      )}
      {isConfigured && !address && (
        <span className="world-id-setup-hint">Connect wallet first</span>
      )}
      {message && (
        <p className="world-id-message" role={isError ? "alert" : "status"}>
          {message}
        </p>
      )}
      {isAppId(appId) &&
        isRpId(rpId) &&
        rpContext &&
        walletAddressForProof && (
        <IDKitRequestWidget
          open={open}
          onOpenChange={setOpen}
          app_id={appId}
          action={WORLD_ID_ACTION}
          rp_context={rpContext}
          allow_legacy_proofs={true}
          environment="production"
          preset={proofOfHuman({ signal: walletAddressForProof })}
          handleVerify={verifyProof}
          onSuccess={() => {
            setIsError(false);
            setMessage(
              "World ID proof verified for this wallet. This page-only confirmation is not saved or used to gate swaps.",
            );
            setOpen(false);
          }}
          onError={() => {
            setIsError(true);
            setMessage("World ID verification did not complete. Please try again.");
          }}
        />
      )}
    </div>
  );
}
