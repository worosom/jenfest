// The medieval objects RemQuest is built from: ribbon titles, wax seals and faction banners.

// A page title on a ribbon, like the Ages on the tapestry
export const Ribbon = ({ children, as = 'h1', size = 'lg', className = '' }) => {
  const Tag = as;
  return (
    <div className={`flex justify-center ${className}`}>
      <Tag className={`ribbon ${size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-lg'} text-center max-w-full`}>{children}</Tag>
    </div>
  );
};

// A wax seal in a faction's colour, pressed with its emblem
export const WaxSeal = ({ color, emblem, size = 22, title }) => (
  <span
    className="wax-seal inline-flex items-center justify-center flex-shrink-0 leading-none"
    style={{ '--wax': color || '#9b2d20', width: size, height: size, fontSize: size * 0.52 }}
    title={title}
    aria-hidden={title ? undefined : true}
  >
    {emblem}
  </span>
);

// A cloth banner hanging from an iron rod, dyed in the faction's colour.
// size 'hero' heads a faction's page; 'small' hangs in the hall of factions.
export const FactionBanner = ({ faction, size = 'hero', children }) => {
  const hero = size === 'hero';
  return (
    <div className="relative" style={{ filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.5))' }}>
      {/* The rod, with finials */}
      <div className={`iron relative z-10 mx-auto rounded-full ${hero ? 'h-3.5 w-[96%]' : 'h-2.5 w-[98%]'}`} style={{ padding: 0 }} aria-hidden="true">
        <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#2d2622] border border-black" />
        <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#2d2622] border border-black" />
      </div>
      <div
        className={`dyed-cloth relative -mt-1.5 mx-[4%] text-center text-[#f6ead2] ${hero ? 'pt-8 pb-14 px-6' : 'pt-4 pb-8 px-2'}`}
        style={{
          '--dye': faction.color || '#4a3322',
          clipPath: `polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - ${hero ? '2.2rem' : '1.3rem'}), 0 100%)`,
          textShadow: '0 1px 2px rgba(0,0,0,0.6)',
        }}
      >
        <div className={hero ? 'text-6xl mb-3' : 'text-3xl mb-1'} aria-hidden="true">{faction.emoji}</div>
        <div className={hero ? 'font-display text-3xl' : 'font-heading text-base leading-tight'}>{faction.name}</div>
        {hero && faction.motto && <p className="italic opacity-90 mt-2 text-lg">“{faction.motto}”</p>}
        {children}
      </div>
    </div>
  );
};
