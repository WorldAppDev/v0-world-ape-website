import Image from "next/image";
import { SwapSection } from "@/components/swap-section";
import { WalletButton } from "@/components/wallet-button";
import { WORLD_APE, WORLD_WLD } from "@/lib/web3-config";

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="World Ape home">
          <span className="brand-icon" aria-hidden="true" />
          <span>WORLD<span className="brand-accent">APE</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#about">About</a>
          <a href="#token">Token</a>
          <a href="#buy-ape">Buy $APE</a>
          <a href="#community">Community</a>
        </nav>
        <WalletButton />
      </header>

      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="status-pulse" /> COMMUNITY TOKEN ON WORLD CHAIN
          </div>
          <h1>
            The wild side
            <br />
            of <span>World Chain.</span>
          </h1>
          <p className="hero-lede">
            Meet World Ape — a community-led token built for explorers on
            World Chain. Find the official token details and choose your route.
          </p>
          <div className="hero-actions">
            <a className="button button-gold" href="#buy-ape">
              Buy &amp; swap $APE
            </a>
            <a className="button button-outline" href="#about">
              Explore World Ape
            </a>
          </div>
          <p className="hero-disclaimer">
            Crypto assets are volatile. This site is informational and does not
            provide investment advice.
          </p>
        </div>

        <div className="hero-art">
          <Image
            src="/world-ape-astronaut.webp"
            alt="World Ape's smiling astronaut mascot holding a glowing golden planet"
            fill
            priority
            sizes="(max-width: 680px) 100vw, 50vw"
            className="hero-image"
          />
          <span className="orbit-tag tag-chain">WORLD CHAIN <b>480</b></span>
          <span className="orbit-tag tag-ape">$APE <b>18 decimals</b></span>
        </div>
        <div className="hero-scroll"><span /> SCROLL TO EXPLORE</div>
      </section>

      <section className="about-section section-shell" id="about">
        <div className="section-heading section-heading-left">
          <p className="eyebrow">A COMMUNITY ON WORLD CHAIN</p>
          <h2>Small token. <span>Big energy.</span></h2>
        </div>
        <div className="about-grid">
          <p className="about-copy">
            World Ape is here for the curious, the builders, and everyone
            exploring what comes next on World Chain. Connect a wallet to see
            your token balances, or swap WLD and USDC for $APE from World Chain,
            Ethereum, or Base. You can also swap $APE back to USDC on Base.
          </p>
          <div className="about-note">
            <div>
              <strong>Know what you sign</strong>
              <p>Check the network, contract, route, and fees before approving any transaction.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="token-section section-shell" id="token">
        <div className="token-heading">
          <div>
            <p className="eyebrow">TOKEN DETAILS</p>
            <h2>Meet <span>$APE</span></h2>
          </div>
          <a
            className="text-link"
            href={`https://worldscan.org/token/${WORLD_APE.address}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on Worldscan
          </a>
        </div>
        <div className="token-grid">
          <div className="token-detail-card token-main-card">
            <span className="detail-label">TOKEN</span>
            <strong>World Ape <span>$APE</span></strong>
            <span className="detail-sub">World Chain · ERC-20</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">NETWORK</span>
            <strong>World Chain</strong>
            <span className="detail-sub">Chain ID 480 · Gas in ETH</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">DECIMALS</span>
            <strong>{WORLD_APE.decimals}</strong>
            <span className="detail-sub">Token precision</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">WLD ADDRESS</span>
            <strong>Worldcoin</strong>
            <span className="detail-sub address-short">
              {WORLD_WLD.address.slice(0, 8)}…{WORLD_WLD.address.slice(-6)}
            </span>
          </div>
        </div>
      </section>

      <SwapSection />

      <section className="community-section section-shell" id="community">
        <div className="community-card">
          <div className="community-orbit" aria-hidden="true" />
          <div>
            <p className="eyebrow">STAY IN THE LOOP</p>
            <h2>Find the community.</h2>
            <p>Follow World Ape updates and join the conversation on X.</p>
          </div>
          <a
            className="button button-outline"
            href="https://x.com/hellowldcoin"
            target="_blank"
            rel="noopener noreferrer"
          >
            Follow @hellowldcoin
          </a>
        </div>
      </section>

      <footer className="site-footer section-shell">
        <a className="brand" href="#home">
          <span className="brand-icon" aria-hidden="true" />
          <span>WORLD<span className="brand-accent">APE</span></span>
        </a>
        <p>World Ape is a community project. Crypto involves risk; always do your own research.</p>
        <a
          href={`https://worldscan.org/token/${WORLD_APE.address}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Contract
        </a>
      </footer>
    </main>
  );
}
