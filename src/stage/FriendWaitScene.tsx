import type { JSX } from 'react';

const FONT_DISPLAY = "'Titan One', 'Fredoka', 'Arial Rounded MT Bold', system-ui, sans-serif";

export function FriendWaitScene(): JSX.Element {
  return (
    <svg
      className="friend-wait-svg"
      width="256"
      height="168"
      viewBox="0 0 264 176"
      role="img"
      aria-label="Lavender pangolin friend leaning outside classroom 4B waiting quietly"
    >
      {/* Corridor wall backdrop */}
      <rect x="10" y="10" width="244" height="142" rx="16" fill="#F5EAD6" />
      <path
        d="M 10 112 L 254 112 L 254 138 Q 254 152 240 152 L 24 152 Q 10 152 10 138 Z"
        fill="#EDE0C7"
      />
      <line x1="10" y1="112" x2="254" y2="112" stroke="#D9C5A5" strokeWidth="2.4" />

      {/* Left corridor pillar the friend leans against */}
      <path
        d="M 22 10 L 38 10 L 38 152 L 22 152 Q 10 152 10 140 L 10 22 Q 10 10 22 10 Z"
        fill="#E6D5B8"
      />
      <line x1="38" y1="10" x2="38" y2="152" stroke="#2B2350" strokeWidth="3.4" strokeLinecap="round" />

      {/* Floor line & soft warm spill from open classroom door */}
      <line x1="8" y1="152" x2="256" y2="152" stroke="#2B2350" strokeWidth="3.6" strokeLinecap="round" />
      <ellipse cx="132" cy="164" rx="112" ry="9" fill="#2B2350" opacity="0.10" />
      <polygon points="184,152 220,152 200,168 156,168" fill="#FCE8B2" opacity="0.80" />

      {/* Room plate "4B" */}
      <g>
        <rect
          x="114"
          y="22"
          width="48"
          height="31"
          rx="7"
          fill="#FFF8EC"
          stroke="#2B2350"
          strokeWidth="3.5"
        />
        <circle cx="120.5" cy="28.5" r="1.7" fill="#8C93AD" />
        <circle cx="155.5" cy="28.5" r="1.7" fill="#8C93AD" />
        <text
          x="138"
          y="44.5"
          textAnchor="middle"
          fill="#2B2350"
          fontSize="18.5"
          fontWeight="900"
          letterSpacing="0.5"
          fontFamily={FONT_DISPLAY}
        >
          4B
        </text>
      </g>

      {/* Classroom door (slightly open) */}
      <g>
        <rect
          x="174"
          y="18"
          width="74"
          height="134"
          rx="5"
          fill="#E6C9A2"
          stroke="#2B2350"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <rect
          x="182"
          y="26"
          width="58"
          height="126"
          fill="#FDEBC4"
          stroke="#2B2350"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <rect x="184" y="44" width="22" height="36" fill="#77A387" opacity="0.82" />
        <line x1="184" y1="80" x2="206" y2="80" stroke="#B88652" strokeWidth="2.8" />
        <polygon
          points="204,29 209,29 209,152 204,152"
          fill="#C49362"
          stroke="#2B2350"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <polygon
          points="209,29 240,26 240,152 209,152"
          fill="#E8BA82"
          stroke="#2B2350"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <polygon
          points="215,39 234,37 234,76 215,78"
          fill="#D5EDF6"
          stroke="#2B2350"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line
          x1="219"
          y1="52"
          x2="227"
          y2="43"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.88"
        />
        <polygon
          points="215,92 234,91 234,139 215,138"
          fill="#DFAF75"
          stroke="#B98450"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="213" cy="98" r="4" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" />
        <line x1="213" y1="98" x2="220" y2="98" stroke="#2B2350" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Lavender friend leaning calmly outside door 4B */}
      <g>
        <ellipse cx="64" cy="161" rx="30" ry="6" fill="#2B2350" opacity="0.14" />
        <g transform="translate(10, 26) scale(0.84) rotate(-7 42 130)">
          <path
            d="M 46 136 C 35 140, 27 146, 23 141 C 19 137, 16 143, 19 152 C 23 162, 37 166, 51 160 Z"
            fill="#A6A8E8"
            stroke="#2B2350"
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path
            d="M 22 153 C 27 160, 39 163, 49 158"
            fill="none"
            stroke="#7C7FC4"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="64" y="148" width="17" height="19" rx="8.5" fill="#7C7FC4" stroke="#2B2350" strokeWidth="4.4" />
          <rect x="44" y="149" width="19" height="19" rx="9" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4.4" />
          <path
            d="M 38 128 C 34 98, 44 64, 68 60 C 85 57, 96 68, 98 82 C 103 86, 108 91, 108 96 C 108 101, 101 106, 93 108 C 98 126, 95 153, 74 158 C 52 163, 41 148, 38 128 Z"
            fill="#F6E5D4"
            stroke="#2B2350"
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <path
            d="M 38 128 C 34 98, 44 64, 68 60 C 81 58, 91 65, 95 75 C 88 72, 79 73, 72 80 C 65 89, 67 106, 67 123 C 67 139, 61 153, 51 156 C 43 150, 40 139, 38 128 Z"
            fill="#A6A8E8"
            stroke="#2B2350"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M 41 134 C 46 143, 57 143, 61 133" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 38 115 C 44 125, 54 125, 59 115" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 39 97 C 45 106, 55 106, 60 96" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 45 79 C 52 88, 62 88, 67 78" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 56 66 C 63 74, 74 74, 79 65" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="67" cy="80" rx="4.2" ry="5.2" fill="#A6A8E8" stroke="#2B2350" strokeWidth="3.4" transform="rotate(-14 67 80)" />
          <path
            d="M 38 128 C 34 98, 44 64, 68 60 C 85 57, 96 68, 98 82 C 103 86, 108 91, 108 96 C 108 101, 101 106, 93 108 C 98 126, 95 153, 74 158 C 52 163, 41 148, 38 128 Z"
            fill="none"
            stroke="#2B2350"
            strokeWidth="4.4"
            strokeLinejoin="round"
          />
          <ellipse cx="75" cy="104" rx="5.8" ry="3.4" fill="#F2A07B" opacity="0.72" />
          <ellipse cx="78" cy="92" rx="7.4" ry="8.6" fill="#2B2350" />
          <circle cx="75.6" cy="89" r="2.7" fill="#FFFFFF" />
          <circle cx="80.8" cy="95.2" r="1.2" fill="#FFFFFF" />
          <ellipse cx="94" cy="90" rx="6" ry="7.4" fill="#2B2350" />
          <circle cx="92.2" cy="87.5" r="2.2" fill="#FFFFFF" />
          <ellipse cx="106.5" cy="96" rx="3.4" ry="2.6" fill="#2B2350" />
          <path d="M 88 102 C 92 105.5, 97 105.5, 100 102" fill="none" stroke="#2B2350" strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(87, 114) rotate(7)">
            <path
              d="M -10 8 C -2 6, 8 4, 14 4 L 14 -5 C 14 -10, 22 -10, 22 -4 L 22 4 C 26 4, 29 7, 29 12 C 29 17, 25 20, 18 20 L 4 20 C -4 20, -9 18, -12 16"
              fill="#A6A8E8"
              stroke="#2B2350"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M 22 -14 L 24 -19 M 29 -9 L 34 -12 M 31 -1 L 36 -1" stroke="#5CC28C" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}
