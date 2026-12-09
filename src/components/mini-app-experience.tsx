"use client";

import type { ReactNode } from "react";
import { useMiniKit } from "@worldcoin/minikit-js/minikit-provider";
import { MiniAppHome } from "@/components/mini-app-home";

export function MiniAppExperience({ children }: { children: ReactNode }) {
  const { isInstalled } = useMiniKit();

  return isInstalled ? <MiniAppHome /> : children;
}
