import { signRequest } from "@worldcoin/idkit/signing";
import {
  WORLD_ID_ACTION,
  WORLD_ID_RP_ID,
} from "../../../src/lib/world-id";

interface WorldIdEnvironment {
  WORLD_ID_RP_ID?: string;
  WORLD_ID_SIGNING_KEY?: string;
}

interface PagesFunctionContext {
  request: Request;
  env: WorldIdEnvironment;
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
  env,
}: PagesFunctionContext): Promise<Response> {
  const rpId = env.WORLD_ID_RP_ID || WORLD_ID_RP_ID;
  if (!env.WORLD_ID_SIGNING_KEY) {
    return jsonResponse({ error: "World ID is not configured." }, 503);
  }

  const signature = signRequest({
    signingKeyHex: env.WORLD_ID_SIGNING_KEY,
    action: WORLD_ID_ACTION,
  });

  return jsonResponse({
    rp_context: {
      rp_id: rpId,
      nonce: signature.nonce,
      created_at: signature.createdAt,
      expires_at: signature.expiresAt,
      signature: signature.sig,
    },
  });
}
