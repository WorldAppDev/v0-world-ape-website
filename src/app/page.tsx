import Image from "next/image";
import { MiniAppExperience } from "@/components/mini-app-experience";
import { SwapSection } from "@/components/swap-section";
import { WalletButton } from "@/components/wallet-button";
import { WorldIdVerifyButton } from "@/components/world-id-verify-button";
import { WORLD_APE, WORLD_WLD } from "@/lib/web3-config";

export default function Home() {
  return (
    <MiniAppExperience>
      <BrowserHome />
    </MiniAppExperience>
  );
}

function BrowserHome() {
  return (
    <main>
      <div className="top-ribbon">
        <span className="ribbon-dot" />
        THE WORLD APE ADVENTURE STARTS HERE
        <a href="#token">Meet the token <span aria-hidden="true">↗</span></a>
      </div>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="World Ape home">
          <span className="brand-icon" aria-hidden="true">W</span>
          <span>WORLD<span className="brand-accent">APE</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#about">Explore</a>
          <a href="#token">Token</a>
          <a href="#buy-ape">Swap</a>
          <a href="#community">Community</a>
        </nav>
        <div className="header-actions">
          <WorldIdVerifyButton />
          <WalletButton />
        </div>
      </header>

      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="status-pulse" /> A LITTLE WILD. A LOT OF WORLD.
          </div>
          <h1>
            Your next
            <br />
            <span>great escape.</span>
          </h1>
          <p className="hero-lede">
            Meet World Ape: a community-led token made for curious minds,
            bold builders, and explorers of World Chain.
          </p>
          <div className="hero-actions">
            <a className="button button-gold" href="#buy-ape">
              Explore $APE <span aria-hidden="true">↗</span>
            </a>
            <a className="button button-outline" href="#about">
              Get to know us
            </a>
          </div>
          <div className="hero-proof">
            <span className="proof-star" aria-hidden="true">✳</span>
            <span>Built for the curious. Powered by community.</span>
          </div>
        </div>

        <div className="hero-art">
          <Image
            src="/world-ape-jungle-hero.webp"
            alt="World Ape astronaut exploring a bright tropical world with waterfalls and friendly creatures"
            fill
            priority
            sizes="(max-width: 680px) 100vw, 50vw"
            className="hero-image"
          />
          <span className="orbit-tag tag-chain"><span className="mini-orbit" /> WORLD CHAIN <b>480</b></span>
          <span className="orbit-tag tag-ape">OFFICIAL TOKEN <b>$APE</b></span>
          <div className="hero-sticker">
            <span>GO</span>
            <strong>BE<br />WILD</strong>
          </div>
        </div>
      </section>

      <div className="ticker" aria-label="World Ape highlights">
        <div className="ticker-track">
          <span>COMMUNITY FIRST</span><b>✳</b><span>WORLD CHAIN NATIVE</span><b>✳</b>
          <span>STAY CURIOUS</span><b>✳</b><span>GO A LITTLE WILD</span><b>✳</b>
          <span>COMMUNITY FIRST</span><b>✳</b><span>WORLD CHAIN NATIVE</span><b>✳</b>
        </div>
      </div>

      <section className="about-section section-shell" id="about">
        <div className="section-heading section-heading-left">
          <p className="eyebrow">WELCOME TO THE JUNGLE</p>
          <h2>Not just a token.<br /><span>A whole mood.</span></h2>
        </div>
        <div className="about-grid">
          <p className="about-copy">
            World Ape is a community project for people who like their crypto
            with a little more color. Come for the ape, stay for the builders,
            the explorers, and the next big idea on World Chain.
          </p>
          <div className="about-note">
            <span className="note-mark" aria-hidden="true">!</span>
            <div>
              <strong>Curiosity, with care.</strong>
              <p>Always check the network, token address, quote, and wallet prompts before you approve a transaction.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="adventure-section section-shell" aria-label="The World Ape way">
        <article className="adventure-card adventure-card-jungle">
          <span className="adventure-number">01 / EXPLORE</span>
          <span className="adventure-icon" aria-hidden="true">↗</span>
          <h3>A new world<br />to wander.</h3>
          <p>World Chain is home base. The community is the adventure.</p>
        </article>
        <article className="adventure-card adventure-card-ape">
          <span className="adventure-number">02 / MEET APE</span>
          <span className="adventure-icon" aria-hidden="true">✳</span>
          <div className="adventure-art">
            <Image
              src="/world-ape-jungle-portrait.webp"
              alt="A friendly World Ape explorer peeking through jungle leaves"
              fill
              sizes="140px"
            />
          </div>
          <h3>Small ape.<br />Big spirit.</h3>
          <p>One community token for curious people building what comes next.</p>
        </article>
        <article className="adventure-card adventure-card-safe">
          <span className="adventure-number">03 / YOUR WALLET</span>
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
            <Image src="/world-ape-jungle-portrait.webp" alt="" fill sizes="100px" />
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
