const paths: Record<string, React.ReactNode> = {
  helmet: (
    <>
      <path d="M5 22h24M8 22c0-6 4-11 9-11s9 5 9 11" />
      <path d="M15 11V7h4v4" />
    </>
  ),
  forklift: (
    <>
      <path d="M4 8v16M4 18h10v6H4M14 12h8l3 7v5h-11" />
      <circle cx="9" cy="26" r="2.5" />
      <circle cx="22" cy="26" r="2.5" />
    </>
  ),
  firstaid: (
    <>
      <rect x="5" y="9" width="24" height="18" rx="3" />
      <path d="M17 13v10M12 18h10" />
    </>
  ),
  person: (
    <>
      <circle cx="17" cy="10" r="4" />
      <path d="M9 27c0-5 4-8 8-8s8 3 8 8" />
    </>
  ),
  screen: (
    <>
      <rect x="5" y="7" width="24" height="15" rx="2" />
      <path d="M12 27h10M17 22v5" />
    </>
  ),
  speech: <path d="M5 8h16v11H11l-6 5zM21 13h8v11l-5-4h-6" />,
  truck: (
    <>
      <path d="M3 9h17v14H3zM20 14h6l4 5v4H20" />
      <circle cx="9" cy="25" r="2.5" />
      <circle cx="25" cy="25" r="2.5" />
    </>
  ),
  hazard: (
    <>
      <path d="M17 4l13 13-13 13L4 17z" />
      <path d="M17 11v8M17 23v.5" />
    </>
  ),
  lift: (
    <>
      <path d="M8 6h14v5H8zM15 11v4M10 15h10l-8 6h10l-8 4" />
      <path d="M5 27h24" />
      <circle cx="9" cy="28" r="1.5" />
      <circle cx="25" cy="28" r="1.5" />
    </>
  ),
  excavator: (
    <>
      <path d="M3 25h17M5 25v-6h10v6M9 19v-5h5l1 5M15 17l7-9 6 4-3 5" />
      <path d="M25 17l3 4h-5" />
    </>
  ),
  bolt: <path d="M19 4L8 19h8l-2 11 11-15h-8z" />,
  mask: (
    <>
      <path d="M8 13c0-4 4-7 9-7s9 3 9 7v4c0 5-4 9-9 9s-9-4-9-9z" />
      <circle cx="13" cy="19" r="2.5" />
      <circle cx="21" cy="19" r="2.5" />
    </>
  ),
  flame: <path d="M17 30c-6 0-9-4-9-9 0-6 6-9 6-15 4 3 5 6 5 9 2-1 3-3 3-5 3 3 4 7 4 11 0 5-3 9-9 9z" />,
};

export function CategoryIcon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 34 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] ?? paths.person}
    </svg>
  );
}

/** Illustration of a trainer at a whiteboard with participants in hard hats. */
export function HeroArt({ label }: { label: string }) {
  const seats: [number, string, boolean][] = [
    [110, "#ff6f59", false],
    [220, "#f4f6ff", true],
    [420, "#ff6f59", false],
  ];
  return (
    <svg viewBox="0 0 520 420" role="img" aria-label={label}>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3546f0" />
          <stop offset="1" stopColor="#1b29b8" />
        </linearGradient>
      </defs>
      <rect width="520" height="420" rx="26" fill="url(#wall)" />
      <rect y="318" width="520" height="102" fill="#1520a0" />
      <rect y="394" width="520" height="26" fill="#121a86" />
      <rect x="300" y="30" width="190" height="130" rx="10" fill="#5a68ff" opacity=".55" />
      <path d="M395 30v130M300 95h190" stroke="#2335e0" strokeWidth="6" />
      <rect x="44" y="52" width="230" height="150" rx="8" fill="#f4f6ff" />
      <rect x="44" y="196" width="230" height="10" rx="3" fill="#c9cff5" />
      <path d="M70 172l38-40 30 22 44-54 46 30" fill="none" stroke="#2335e0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="182" cy="100" r="9" fill="#ffcf3a" />
      <rect x="66" y="70" width="70" height="9" rx="4" fill="#c9cff5" />
      <ellipse cx="320" cy="320" rx="46" ry="8" fill="#0d157a" />
      <rect x="298" y="210" width="44" height="108" rx="20" fill="#ffcf3a" />
      <path d="M320 210v108" stroke="#e0ad15" strokeWidth="3" />
      <rect x="304" y="290" width="13" height="30" rx="5" fill="#121429" />
      <rect x="323" y="290" width="13" height="30" rx="5" fill="#121429" />
      <circle cx="320" cy="188" r="20" fill="#f0b48c" />
      <path d="M300 182a20 20 0 0 1 40 0z" fill="#121429" />
      <path d="M298 226l-48-40" stroke="#ffcf3a" strokeWidth="12" strokeLinecap="round" />
      <circle cx="248" cy="184" r="7" fill="#f0b48c" />
      {seats.map(([x, desk, alt]) => (
        <g key={x}>
          <ellipse cx={x} cy="392" rx="56" ry="8" fill="#0b1170" />
          <rect x={x - 40} y="330" width="80" height="58" rx="18" fill={alt ? "#7c88ff" : "#3d4be6"} />
          <circle cx={x} cy="310" r="22" fill={alt ? "#8a5a3c" : "#f0b48c"} />
          <path d={`M${x - 27} 306a27 24 0 0 1 54 0z`} fill="#ffcf3a" />
          <rect x={x - 31} y="303" width="62" height="7" rx="3" fill="#e0ad15" />
          <rect x={x - 46} y="362" width="92" height="12" rx="4" fill={desk} />
        </g>
      ))}
      <g transform="translate(400 222)">
        <rect width="88" height="60" rx="8" fill="#fff" />
        <rect x="10" y="12" width="44" height="8" rx="4" fill="#2335e0" />
        <rect x="10" y="28" width="66" height="6" rx="3" fill="#c9cff5" />
        <rect x="10" y="40" width="50" height="6" rx="3" fill="#c9cff5" />
        <circle cx="72" cy="16" r="8" fill="#ffcf3a" />
      </g>
    </svg>
  );
}
