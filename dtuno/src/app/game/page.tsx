"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";

type UnoCard = {
  name: string;
  color: string;
};

type HandCardStyle = CSSProperties & {
  "--card-order": number;
  "--card-rotation": string;
};

const hand: UnoCard[] = [
  { name: "Red_5", color: "red" },
  { name: "Blue_7", color: "blue" },
  { name: "Yellow_Reverse", color: "yellow" },
  { name: "Green_2", color: "green" },
  { name: "Red_Draw", color: "red" },
  { name: "Blue_9", color: "blue" },
  { name: "Green_Skip", color: "green" },
  { name: "Wild", color: "wild" },
];

const opponents = [
  { name: "Maya", initials: "M", count: 6, position: "top", avatar: "coral" },
  { name: "Jonas", initials: "J", count: 4, position: "left", avatar: "blue" },
  { name: "Alex", initials: "A", count: 8, position: "right", avatar: "gold" },
];

function CardBack({ small = false }: { small?: boolean }) {
  return (
    <Image
      src="/uno/Deck.png"
      alt=""
      width={388}
      height={562}
      aria-hidden="true"
      className={small ? "card-back card-back--small" : "card-back"}
      priority={!small}
    />
  );
}

export default function GamePage() {
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [unoCalled, setUnoCalled] = useState(false);

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  }

  return (
    <main className="uno-game">
      <header className="game-topbar">
        <Link className="back-link" href="/" aria-label="Back to the home page">
          <span aria-hidden="true">←</span>
          <span className="back-link__label">Leave table</span>
        </Link>

        <div className="topbar-actions">
          <button className="icon-button sound-button" type="button" aria-label="Sound settings">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6" />
            </svg>
          </button>
          <button className="icon-button menu-button" type="button" aria-label="Game menu">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="19" cy="12" r="1.5" />
            </svg>
          </button>
        </div>
      </header>

      <section className="game-stage" aria-label="UNO game table">
        <div className="table-glow" aria-hidden="true" />
        <div className="felt-table" aria-hidden="true">
          <span className="felt-table__label">UNO</span>
          <span className="felt-table__subtitle">PLAY TOGETHER</span>
        </div>

        {opponents.map((opponent) => (
          <div className={`opponent opponent--${opponent.position}`} key={opponent.name}>
            <div className={`player-avatar player-avatar--${opponent.avatar}`} aria-hidden="true">
              {opponent.initials}
            </div>
            <div className="opponent__details">
              <span className="opponent__name">{opponent.name}</span>
              <span className="opponent__count">{opponent.count} cards</span>
            </div>
            <div className="opponent__hand" aria-hidden="true">
              {Array.from({ length: Math.min(opponent.count, 5) }, (_, index) => (
                <span className="mini-card" key={index} style={{ zIndex: index + 1 }}>
                  <CardBack small />
                </span>
              ))}
              {opponent.count > 5 && <span className="mini-card-count">+{opponent.count - 5}</span>}
            </div>
          </div>
        ))}

        <div className="turn-indicator">
          <span className="turn-indicator__dot" />
          Your turn
          <span className="turn-indicator__separator">·</span>
          Play a card or draw one
        </div>

        <div className="table-center">
          <button
            type="button"
            className="draw-pile"
            onClick={() => showNotice("Draw action selected")}
            aria-label="Draw a card"
          >
            <span className="pile-shadow pile-shadow--one"><CardBack /></span>
            <span className="pile-shadow pile-shadow--two"><CardBack /></span>
            <span className="pile-card"><CardBack /></span>
            <span className="pile-caption">DRAW PILE</span>
          </button>

          <div className="discard-pile">
            <Image
              src="/uno/Blue_4.png"
              alt="Blue 4 on top of the discard pile"
              width={388}
              height={562}
              className="discard-card"
              priority
            />
            <span className="pile-caption">DISCARD PILE</span>
          </div>
        </div>

        {notice && <div className="game-toast" role="status">{notice}</div>}
        {unoCalled && (
          <div className="uno-callout" role="status">
            <span>UNO!</span>
            <small>Let&apos;s go!</small>
          </div>
        )}
      </section>

      <section className="player-area" aria-label="Your hand and controls">
        <div className="player-heading">
          <div className="player-identity">
            <div className="player-avatar player-avatar--you" aria-hidden="true">E</div>
            <div className="player-identity__copy">
              <span className="player-identity__name">Emil <span className="you-tag">YOU</span></span>
              <span className="player-identity__status"><span /> Playing now</span>
            </div>
          </div>
          <div className="hand-count"><strong>{hand.length}</strong> cards</div>
        </div>

        <div className="hand-row" role="group" aria-label="Your cards">
          {hand.map((card, index) => (
            <button
              type="button"
              key={card.name}
              className={`hand-card hand-card--${card.color}${selectedCard === index ? " is-selected" : ""}`}
              aria-label={`Select ${card.name.replace("_", " ")}`}
              aria-pressed={selectedCard === index}
              onClick={() => setSelectedCard(selectedCard === index ? null : index)}
              style={{
                "--card-order": index,
                "--card-rotation": `${(index - (hand.length - 1) / 2) * 1.5}deg`,
              } as HandCardStyle}
            >
              <Image
                src={`/uno/${card.name}.png`}
                alt={card.name.replace("_", " ")}
                width={388}
                height={562}
                draggable={false}
              />
            </button>
          ))}
        </div>

        <div className="game-controls">
          <span className="controls-hint">
            {selectedCard === null ? "Choose a card to play" : `${hand[selectedCard].name.replace("_", " ")} selected`}
          </span>
          <div className="control-buttons">
            <button className="control-button control-button--draw" type="button" onClick={() => showNotice("Draw action selected")}>
              <span className="control-button__icon" aria-hidden="true">＋</span>
              Draw card
            </button>
            <button
              className={`control-button control-button--uno${unoCalled ? " is-called" : ""}`}
              type="button"
              aria-pressed={unoCalled}
              onClick={() => {
                setUnoCalled(true);
                window.setTimeout(() => setUnoCalled(false), 1600);
              }}
            >
              UNO!
            </button>
            <button className="control-button control-button--end" type="button" onClick={() => showNotice("End turn selected")}>
              End turn <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
