// Still pictures for the feed cards, made of each game's own materials.

const Eye = () => (
  <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" aria-hidden="true">
    <path d="M2 12c2.8-4.4 6.2-6.6 10-6.6S19.2 7.6 22 12c-2.8 4.4-6.2 6.6-10 6.6S4.8 16.4 2 12Z" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
  </svg>
);

// A few lids lifted
const SWEEPER_STILL = ['t', 't', '1', '', '', '1', 't', 't', 'e', '2', '', '1', '3', 't', 't', 't', '2', '1', '2', 'e', 't'];
export const SweeperStill = () => (
  <span className="rs-board" style={{ '--cols': 7, '--rows': 3, '--cell': '2.1rem' }}>
    {SWEEPER_STILL.map((v, i) => (
      <span
        key={i}
        className={`rs-cell ${v === 't' || v === 'e' ? 'rs-tile' : 'rs-ground'}`}
        style={{ '--grain': `${(i * 37) % 280}px ${(i * 61) % 280}px` }}
      >
        <span className="rs-face" data-n={/[1-8]/.test(v) ? v : undefined}>
          {v === 'e' ? (
            <span className="rs-mark wax-seal">
              <Eye />
            </span>
          ) : /[1-8]/.test(v) ? (
            v
          ) : null}
        </span>
      </span>
    ))}
  </span>
);

// The Falcon between two lit trees, with the corn
export const FlappyStill = () => (
  <svg viewBox="0 0 300 150" className="w-full max-w-[20rem] rounded-md shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]" aria-hidden="true">
    <defs>
      <linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a1124" />
        <stop offset="1" stopColor="#2e3f61" />
      </linearGradient>
    </defs>
    <rect width="300" height="150" fill="url(#fr-sky)" />
    {[[20, 18], [70, 40], [120, 12], [250, 30], [280, 60], [200, 15], [160, 50]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="#f4e8c8" opacity="0.8" />
    ))}
    <path d="M0 120 Q60 95 120 115 T240 108 T300 112 V150 H0Z" fill="#152016" />
    <rect y="128" width="300" height="22" fill="#241810" />
    <rect y="128" width="300" height="3" fill="#3a5029" />
    {[180, 240].map((x, i) => (
      <g key={x}>
        <rect x={x} y="0" width="26" height={i ? 30 : 46} fill="#3b2919" />
        <circle cx={x + 13} cy={i ? 32 : 48} r="15" fill="#1d2c17" />
        <rect x={x} y={i ? 92 : 104} width="26" height="40" fill="#3b2919" />
        <circle cx={x + 13} cy={i ? 92 : 104} r="15" fill="#1d2c17" />
        {[10, 22, 118, 124].map((y) => (
          <circle key={y} cx={x + 8 + (y % 3) * 5} cy={y} r="2" fill="#f6c45e" />
        ))}
      </g>
    ))}
    <g transform="translate(110 72) rotate(-12)">
      <ellipse cx="2" cy="14" rx="11" ry="4" fill="#e0b43c" />
      <path d="M-13 -1 L-27 -7 L-26 6Z" fill="#3b2919" />
      <ellipse rx="16" ry="9.5" fill="#7a5634" />
      <ellipse cx="3" cy="4" rx="9" ry="4.5" fill="#d6bb8e" />
      <circle cx="12" cy="-5" r="7" fill="#4e3520" />
      <circle cx="14.5" cy="-6.5" r="1.8" fill="#f4e8c8" />
      <path d="M18.5 -7 L26 -3.5 L18.5 -1.5Z" fill="#d9a93f" />
      <path d="M6 -4 Q-4 -16 -16 -26 Q-10 -8 -9 0Z" fill="#5c3f25" />
    </g>
  </svg>
);

// Three cards from the vault: a back and two fronts
const StillCard = ({ sigil, name, back, rotate }) => (
  <span className="bank-card" style={{ '--cw': '4.6rem', transform: `rotate(${rotate}deg)` }}>
    <span className="bank-card-inner">
      {back ? (
        <span className="bank-face bank-back dyed-cloth">
          <span className="bank-seal gilt" aria-hidden="true">
            <span className="font-display">J</span>
          </span>
        </span>
      ) : (
        <span className="bank-face bank-front vellum">
          <span className="bank-sigil">{sigil}</span>
          <span className="bank-name font-display">{name}</span>
        </span>
      )}
    </span>
  </span>
);
export const BankStill = () => (
  <span className="flex items-end justify-center gap-2 py-2">
    <StillCard back rotate={-8} />
    <StillCard sigil="🦀" name="Hannah" rotate={0} />
    <StillCard sigil="🦀" name="Hannah" rotate={8} />
  </span>
);


// A patch of the Chronicles tapestry, with a glass held over it
export const WalletStill = () => (
  <span className="hw-still">
    <img src="/games/wallet/still.webp?v=1" alt="" width="640" height="384" loading="lazy" draggable="false" />
    <span className="hw-lens" aria-hidden="true" />
  </span>
);
