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
          <a href="#about">Mission</a>
          <a href="#token">Token</a>
          <a href="#buy-ape">Swap</a>
          <a href="#community">Community</a>
        </nav>
        <div className="header-actions">
          <WalletButton />
        </div>
      </header>

      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="status-pulse" /> MOON TO MARS · WORLD CHAIN 480
          </div>
          <h1>
            World Ape.
            <br />
            <span>Moon to Mars.</span>
          </h1>
          <p className="hero-lede">
            A community-led token on World Chain built for builders,
            explorers, and the next frontier.
          </p>
          <div className="hero-actions">
            <a className="button button-gold" href="#buy-ape">
              Swap $APE <span aria-hidden="true">↗</span>
            </a>
            <a className="button button-outline" href="#token">
              Token details
            </a>
          </div>
          <div className="hero-proof">
            <span className="proof-star" aria-hidden="true">✳</span>
            <span>Built on World Chain · Self-custody swaps</span>
          </div>
        </div>

        <div className="hero-media">
          <div className="hero-art">
            <Image
              src="/world-ape-moon-orb.png"
              alt="World Ape astronaut mascot wearing a white helmet and black goggles holding a glowing moon orb"
              fill
              priority
              sizes="(max-width: 680px) 100vw, 50vw"
              className="hero-image"
            />
          </div>
          <div className="hero-meta-bar" aria-label="Token highlights">
            <span><span className="mini-orbit" /> WORLD CHAIN <b>480</b></span>
            <span>TOKEN <b>$APE</b></span>
            <span>MISSION <b>MOON TO MARS</b></span>
          </div>
        </div>
      </section>

      <section className="about-section section-shell" id="about">
        <div className="section-heading section-heading-left">
          <p className="eyebrow">MISSION BRIEFING</p>
          <h2>Built for the<br /><span>next frontier.</span></h2>
        </div>
        <div className="about-grid">
          <p className="about-copy">
            World Ape is a community project on World Chain. Connect your
            wallet, verify every route, and trade $APE across World Chain,
            Ethereum, and Base on your own terms.
          </p>
          <div className="about-note">
            <span className="note-mark" aria-hidden="true">!</span>
            <div>
              <strong>Your keys, your verification.</strong>
              <p>Always check the network, token address, quote, and wallet prompts before you approve a transaction.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="adventure-section section-shell" aria-label="The World Ape mission">
        <article className="adventure-card adventure-card-jungle">
          <span className="adventure-number">01 / WORLD CHAIN</span>
          <span className="adventure-icon" aria-hidden="true">↗</span>
          <h3>Home base<br />on Chain 480.</h3>
          <p>World Chain is home base. The community drives the mission forward.</p>
        </article>
        <article className="adventure-card adventure-card-ape">
          <div className="adventure-card-head">
            <span className="adventure-number">02 / MISSION MARS</span>
            <span className="adventure-icon" aria-hidden="true">✳</span>
          </div>
          <div className="adventure-ape-layout">
            <div>
              <h3>Moon to Mars.<br />Zero limits.</h3>
              <p>One community token for curious people building what comes next.</p>
            </div>
            <div className="adventure-art">
              <Image
                src="/world-ape-mars-flag.png"
                alt="World Ape astronaut mascot striding forward with the mission flag"
                fill
                sizes="120px"
              />
            </div>
          </div>
        </article>
        <article className="adventure-card adventure-card-safe">
          <span className="adventure-number">03 / SELF-CUSTODY</span>
          <span className="adventure-icon" aria-hidden="true">◇</span>
          <h3>Your keys.<br />Your call.</h3>
          <p>You stay in control. Review every route, fee, and signature.</p>
        </article>
      </section>

      <section className="token-section section-shell" id="token">
        <div className="token-heading">
          <div>
            <p className="eyebrow">YOUR FIELD GUIDE</p>
            <h2>Meet your <span>$APE.</span></h2>
          </div>
          <a
            className="text-link"
            href={`https://worldscan.org/token/${WORLD_APE.address}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Explore on Worldscan <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="token-grid">
          <div className="token-detail-card token-main-card">
            <span className="detail-label">THE CREW</span>
            <strong>World Ape <span>$APE</span></strong>
            <span className="detail-sub">Community-built · ERC-20</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">HOME PLANET</span>
            <strong>World Chain</strong>
            <span className="detail-sub">Chain ID 480 · Gas in ETH</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">PRECISION</span>
            <strong>{WORLD_APE.decimals}</strong>
            <span className="detail-sub">Token precision</span>
          </div>
          <div className="token-detail-card">
            <span className="detail-label">WORLDCOIN</span>
            <strong>WLD</strong>
            <span className="detail-sub address-short">
              {WORLD_WLD.address.slice(0, 8)}…{WORLD_WLD.address.slice(-6)}
            </span>
          </div>
        </div>
      </section>

      <SwapSection />

      <section className="community-section section-shell" id="community">
        <div className="community-card">
          <div className="community-orbit" aria-hidden="true">
            <Image src="/world-ape-mars-flag.png" alt="" fill sizes="100px" />
          </div>
          <div>
            <p className="eyebrow">THE ADVENTURE IS BETTER TOGETHER</p>
            <h2>Find your people.</h2>
            <p>Follow along, meet the community, and see what we are building next.</p>
          </div>
          <a
            className="button button-outline"
            href="https://x.com/hellowldcoin"
            target="_blank"
            rel="noopener noreferrer"
          >
            Follow the adventure <span aria-hidden="true">↗</span>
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
