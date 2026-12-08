import type { JSX } from 'react';

export function MiloMoment(): JSX.Element {
  return (
    <svg
      className="friend-milo-svg"
      width="204"
      height="150"
      viewBox="0 0 180 132"
      role="img"
      aria-label="Two iced Milo cups clinking together"
    >
      {/* Ground shadow */}
      <ellipse cx="90" cy="119" rx="64" ry="8" fill="#2B2350" opacity="0.12" />

      {/* Clink burst lines */}
      <path
        d="M 90 22 L 90 8 M 74 28 L 65 18 M 106 28 L 115 18"
        stroke="#E0703A"
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Left iced Milo cup */}
      <g transform="translate(36 38) rotate(11 24 38)">
        {/* Mint straw */}
        <path d="M 30 6 L 36 -18" stroke="#2B2350" strokeWidth="9" strokeLinecap="round" />
        <path d="M 30 6 L 36 -18" stroke="#7FD8A6" strokeWidth="4" strokeLinecap="round" />
        {/* Cup body */}
        <path
          d="M 4 8 L 44 8 L 38 66 C 37.2 70, 34.5 72, 31 72 L 17 72 C 13.5 72, 10.8 70, 10 66 Z"
          fill="#F2FAFC"
          stroke="#2B2350"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Milo chocolate drink */}
        <path d="M 8 24 L 40 24 L 35.5 66.5 L 12.5 66.5 Z" fill="#6E3F24" />
        {/* Malt foam layer */}
        <path d="M 7.5 22 L 40.5 22 L 39.5 31 L 8.5 31 Z" fill="#A56D49" />
        {/* Ice cubes */}
        <rect
          x="10.5"
          y="25"
          width="11.5"
          height="10.5"
          rx="2.5"
          fill="#E3F4FA"
          stroke="#2B2350"
          strokeWidth="2.4"
          transform="rotate(-10 16 30)"
        />
        <rect
          x="25.5"
          y="28"
          width="11"
          height="10"
          rx="2.5"
          fill="#E3F4FA"
          stroke="#2B2350"
          strokeWidth="2.4"
          transform="rotate(14 31 33)"
        />
        {/* Gloss highlight */}
        <path
          d="M 12 16 L 15 58"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Cup rim */}
        <path d="M 1 8 L 47 8" stroke="#2B2350" strokeWidth="4.6" strokeLinecap="round" />
      </g>

      {/* Right iced Milo cup */}
      <g transform="translate(96 38) rotate(-11 24 38)">
        {/* Mint straw */}
        <path d="M 18 6 L 12 -18" stroke="#2B2350" strokeWidth="9" strokeLinecap="round" />
        <path d="M 18 6 L 12 -18" stroke="#7FD8A6" strokeWidth="4" strokeLinecap="round" />
        {/* Cup body */}
        <path
          d="M 4 8 L 44 8 L 38 66 C 37.2 70, 34.5 72, 31 72 L 17 72 C 13.5 72, 10.8 70, 10 66 Z"
          fill="#F2FAFC"
          stroke="#2B2350"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Milo chocolate drink */}
        <path d="M 8 24 L 40 24 L 35.5 66.5 L 12.5 66.5 Z" fill="#6E3F24" />
        {/* Malt foam layer */}
        <path d="M 7.5 22 L 40.5 22 L 39.5 31 L 8.5 31 Z" fill="#A56D49" />
        {/* Ice cubes */}
        <rect
          x="11"
          y="28"
          width="11"
          height="10"
          rx="2.5"
          fill="#E3F4FA"
          stroke="#2B2350"
          strokeWidth="2.4"
          transform="rotate(10 16.5 33)"
        />
        <rect
          x="25.5"
          y="24.5"
          width="11.5"
          height="10.5"
          rx="2.5"
          fill="#E3F4FA"
          stroke="#2B2350"
          strokeWidth="2.4"
          transform="rotate(-12 31 30)"
        />
        {/* Gloss highlight */}
        <path
          d="M 36 16 L 33 58"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Cup rim */}
        <path d="M 1 8 L 47 8" stroke="#2B2350" strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
