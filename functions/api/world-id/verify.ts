import { hashSignal } from "@worldcoin/idkit/hashing";
import {
  WORLD_ID_ACTION,
  WORLD_ID_RP_ID,
} from "../../../src/lib/world-id";

interface WorldIdEnvironment {
  WORLD_ID_RP_ID?: string;
}

interface PagesFunctionContext {
  request: Request;
  env: WorldIdEnvironment;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}

export async function onRequestPost({
  request,
  env,
}: PagesFunctionContext): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request." }, 400);
  }

  if (!isRecord(body) || !isRecord(body.idkitResponse)) {
    return jsonResponse({ error: "Invalid proof." }, 400);
  }

  const walletAddress = body.walletAddress;
  if (
    typeof walletAddress !== "string" ||
    !/^0x[0-9a-fA-F]{40}$/.test(walletAddress)
  ) {
    return jsonResponse({ error: "Invalid wallet address." }, 400);
  }

  const idkitResponse = body.idkitResponse;
  if (
    idkitResponse.action !== WORLD_ID_ACTION ||
    idkitResponse.environment !== "production"
  ) {
    return jsonResponse({ error: "Invalid proof." }, 400);
  }

  const expectedSignalHash = hashSignal(walletAddress).toLowerCase();
  const responses = idkitResponse.responses;
  if (
    !Array.isArray(responses) ||
    !responses.some(
      (proof) =>
        isRecord(proof) &&
        typeof proof.signal_hash === "string" &&
        proof.signal_hash.toLowerCase() === expectedSignalHash,
    )
  ) {
    return jsonResponse({ error: "Proof is not bound to this wallet." }, 400);
  }

  const verificationResponse = await fetch(
    `https://developer.world.org/api/v4/verify/${encodeURIComponent(env.WORLD_ID_RP_ID || WORLD_ID_RP_ID)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(idkitResponse),
    },
  );

  if (!verificationResponse.ok) {
    return jsonResponse({ error: "World ID could not verify this proof." }, 502);
  }

  const verification: unknown = await verificationResponse.json();
  if (
    !isRecord(verification) ||
    verification.success !== true ||
    verification.environment !== "production"
  ) {
    return jsonResponse({ error: "World ID could not verify this proof." }, 400);
  }

  return jsonResponse({ success: true });
}
