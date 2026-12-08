import type { JSX } from 'react';
import './pango.css';

export interface DoorSceneProps {
  solo?: boolean;
  size?: number;
  className?: string;
}

const FONT_DISPLAY = "'Titan One', 'Fredoka', 'Arial Rounded MT Bold', system-ui, sans-serif";
const ASPECT = 210 / 340;

export function DoorScene({
  solo = false,
  size = 260,
  className,
}: DoorSceneProps): JSX.Element {
  const height = Math.round(size * ASPECT);
  const svgClass = className ? `pango-svg door-scene-svg ${className}` : 'pango-svg door-scene-svg';

  const ariaLabel = solo
    ? 'Armoured Pango standing alone at the slightly open classroom 4B door'
    : 'Armoured Pango standing at the slightly open classroom 4B door while a lavender pangolin friend leans on the corridor wall outside giving an encouraging thumbs-up';

  return (
    <svg
      className={svgClass}
      width={size}
      height={height}
      viewBox="0 0 340 210"
      role="img"
      aria-label={ariaLabel}
    >
      {/* Soft open corridor vignette backdrop */}
      <rect x="20" y="16" width="300" height="164" rx="18" fill="#F5EAD6" />
      <path d="M 20 136 L 320 136 L 320 166 Q 320 180 306 180 L 34 180 Q 20 180 20 166 Z" fill="#EDE0C7" />
      <line x1="20" y1="136" x2="320" y2="136" stroke="#D9C5A5" strokeWidth="2.6" />

      {/* Left corridor pillar/wall edge that the friend leans against */}
      <path d="M 32 16 L 48 16 L 48 180 L 32 180 Q 20 180 20 168 L 20 28 Q 20 16 32 16 Z" fill="#E6D5B8" />
      <line x1="48" y1="16" x2="48" y2="180" stroke="#2B2350" strokeWidth="3.6" strokeLinecap="round" />

      {/* Ground floor line & shadows */}
      <line x1="16" y1="180" x2="324" y2="180" stroke="#2B2350" strokeWidth="3.8" strokeLinecap="round" />
      <ellipse cx="174" cy="193" rx="146" ry="11" fill="#2B2350" opacity="0.10" />
      <polygon points="224,180 264,180 242,199 194,199" fill="#FCE8B2" opacity="0.78" />

      {/* Plain room plate "4B" */}
      <g>
        <rect x="148" y="28" width="48" height="31" rx="7" fill="#FFF8EC" stroke="#2B2350" strokeWidth="3.6" />
        <circle cx="154.5" cy="34.5" r="1.7" fill="#8C93AD" />
        <circle cx="189.5" cy="34.5" r="1.7" fill="#8C93AD" />
        <text
          x="172"
          y="50.5"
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
        <rect x="212" y="22" width="98" height="158" rx="5" fill="#E6C9A2" stroke="#2B2350" strokeWidth="4" strokeLinejoin="round" />
        <rect x="222" y="32" width="78" height="148" fill="#FDEBC4" stroke="#2B2350" strokeWidth="3.6" strokeLinejoin="round" />
        <rect x="224" y="54" width="26" height="42" fill="#77A387" opacity="0.82" />
        <line x1="224" y1="96" x2="250" y2="96" stroke="#B88652" strokeWidth="3" />
        <polygon points="246,36 252,36 252,180 246,180" fill="#C49362" stroke="#2B2350" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="252,36 300,32 300,180 252,180" fill="#E8BA82" stroke="#2B2350" strokeWidth="3.8" strokeLinejoin="round" />
        <polygon points="261,48 291,45 291,92 261,94" fill="#D5EDF6" stroke="#2B2350" strokeWidth="3.4" strokeLinejoin="round" />
        <line x1="267" y1="65" x2="278" y2="52" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.88" />
        <line x1="272" y1="76" x2="285" y2="60" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.72" />
        <polygon points="261,110 291,109 291,165 261,164" fill="#DFAF75" stroke="#B98450" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="258" cy="116" r="4.5" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.8" />
        <line x1="258" y1="116" x2="266" y2="116" stroke="#2B2350" strokeWidth="3.2" strokeLinecap="round" />
      </g>

      {/* Lavender friend waiting outside, leaning on wall (omitted when solo) */}
      {!solo && (
        <g data-testid="door-friend">
          <ellipse cx="72" cy="190" rx="30" ry="6.5" fill="#2B2350" opacity="0.14" />
          <g transform="translate(17, 46) scale(0.86) rotate(-8 42 130)">
            <path d="M 46 136 C 35 140, 27 146, 23 141 C 19 137, 16 143, 19 152 C 23 162, 37 166, 51 160 Z" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
            <path d="M 22 153 C 27 160, 39 163, 49 158" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
            <rect x="64" y="148" width="17" height="19" rx="8.5" fill="#7C7FC4" stroke="#2B2350" strokeWidth="4.4" />
            <rect x="44" y="149" width="19" height="19" rx="9" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4.4" />
            <path d="M 38 128 C 34 98, 44 64, 68 60 C 85 57, 96 68, 98 82 C 103 86, 108 91, 108 96 C 108 101, 101 106, 93 108 C 98 126, 95 153, 74 158 C 52 163, 41 148, 38 128 Z" fill="#F6E5D4" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
            <path d="M 38 128 C 34 98, 44 64, 68 60 C 81 58, 91 65, 95 75 C 88 72, 79 73, 72 80 C 65 89, 67 106, 67 123 C 67 139, 61 153, 51 156 C 43 150, 40 139, 38 128 Z" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4" strokeLinejoin="round" />
            <path d="M 41 134 C 46 143, 57 143, 61 133" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 38 115 C 44 125, 54 125, 59 115" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 39 97 C 45 106, 55 106, 60 96" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 45 79 C 52 88, 62 88, 67 78" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 56 66 C 63 74, 74 74, 79 65" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="67" cy="80" rx="4.2" ry="5.2" fill="#A6A8E8" stroke="#2B2350" strokeWidth="3.4" transform="rotate(-14 67 80)" />
            <path d="M 38 128 C 34 98, 44 64, 68 60 C 85 57, 96 68, 98 82 C 103 86, 108 91, 108 96 C 108 101, 101 106, 93 108 C 98 126, 95 153, 74 158 C 52 163, 41 148, 38 128 Z" fill="none" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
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
      )}

      {/* Armoured Pango at the threshold */}
      <g>
        <ellipse cx="192" cy="191" rx="40" ry="7.5" fill="#2B2350" opacity="0.16" />
        <g transform="translate(142, 92) scale(0.86)">
          <path d="M 28 76 C 14 78, 2 81, -2 74 C -5 70, -10 74, -8 83 C -5 95, 10 104, 26 101 C 35 100, 41 96, 46 91 Z" fill="#E0703A" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
          <path d="M -5 87 C 0 96, 12 101, 27 99 C 34 98, 40 95, 44 91 L 41 86 C 30 91, 12 93, -5 87 Z" fill="#B9542A" />
          <path d="M 4 79 C 3 86, 7 92, 13 95" fill="none" stroke="#B9542A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M 16 78 C 15 86, 19 93, 25 96" fill="none" stroke="#B9542A" strokeWidth="3" strokeLinecap="round" />
          <path d="M 28 76 C 14 78, 2 81, -2 74 C -5 70, -10 74, -8 83 C -5 95, 10 104, 26 101 C 35 100, 41 96, 46 91" fill="none" stroke="#2B2350" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="64" y="92" width="18" height="20" rx="9" fill="#B9542A" stroke="#2B2350" strokeWidth="4.4" />
          <path d="M 24 72 C 19 42, 33 14, 62 12 C 83 11, 98 22, 103 38 C 109 43, 115 48, 116 54 C 117 61, 109 67, 99 69 C 98 86, 86 102, 62 104 C 38 106, 27 92, 24 72 Z" fill="#F6D9B8" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
          <path d="M 24 72 C 19 42, 33 14, 62 12 C 79 11, 92 19, 98 31 C 89 27, 79 27, 70 34 C 61 42, 61 58, 60 74 C 59 90, 51 100, 38 102 C 29 96, 26 85, 24 72 Z" fill="#E0703A" stroke="#2B2350" strokeWidth="4" strokeLinejoin="round" />
          <path d="M 27 77 C 33 86, 45 86, 50 76" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 24 58 C 30 68, 42 68, 47 58" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 46 62 C 50 69, 55 69, 59 61" fill="none" stroke="#B9542A" strokeWidth="3" strokeLinecap="round" />
          <path d="M 28 38 C 35 48, 47 48, 52 38" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 40 22 C 48 31, 61 31, 67 21" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 48 16 C 58 40, 62 68, 57 102 L 47 101 C 52 68, 48 42, 38 18 Z" fill="#3D3859" stroke="#2B2350" strokeWidth="3.6" strokeLinejoin="round" />
          <rect x="47" y="60" width="12" height="9" rx="2.5" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" transform="rotate(6 53 64)" />
          <ellipse cx="64" cy="36" rx="4.4" ry="5.4" fill="#E0703A" stroke="#2B2350" strokeWidth="3.4" transform="rotate(-16 64 36)" />
          <path d="M 24 72 C 19 42, 33 14, 62 12 C 83 11, 98 22, 103 38 C 109 43, 115 48, 116 54 C 117 61, 109 67, 99 69 C 98 86, 86 102, 62 104 C 38 106, 27 92, 24 72 Z" fill="none" stroke="#2B2350" strokeWidth="4.4" strokeLinejoin="round" />
          <rect x="38" y="93" width="21" height="20" rx="10" fill="#E0703A" stroke="#2B2350" strokeWidth="4.4" />
          <path d="M 74 74 C 86 73, 98 76, 100 84 C 101 91, 91 95, 76 92" fill="#E0703A" stroke="#2B2350" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="74" cy="64" rx="6.2" ry="3.6" fill="#F2A07B" opacity="0.82" />
          <ellipse cx="97" cy="48" rx="6.5" ry="8.2" fill="#2B2350" />
          <circle cx="95.2" cy="45.6" r="2.4" fill="#FFFFFF" />
          <circle cx="99.2" cy="51.8" r="1.1" fill="#FFFFFF" />
          <path d="M 90 44 C 94 42.5, 100 43, 104 45.5 L 103 38 L 90 38 Z" fill="#F6D9B8" />
          <path d="M 90 44 C 94 42.5, 100 43, 104 45.5" fill="none" stroke="#2B2350" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="79" cy="51" rx="8.4" ry="9.8" fill="#2B2350" />
          <circle cx="76.2" cy="48.2" r="3" fill="#FFFFFF" />
          <circle cx="82.4" cy="55.2" r="1.4" fill="#FFFFFF" />
          <path d="M 70 47.5 C 75 44, 82 43.5, 88 46 L 88 39 L 70 39 Z" fill="#F6D9B8" />
          <path d="M 70 47.5 C 75 44, 82 43.5, 88 46" fill="none" stroke="#2B2350" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="114" cy="54" rx="3.9" ry="3" fill="#2B2350" />
          <path d="M 95 63 C 98 64.5, 102 64.5, 105 63" fill="none" stroke="#2B2350" strokeWidth="3" strokeLinecap="round" />
          <path d="M 96 10 C 96 10, 91 17, 91 20 C 91 23, 93.3 25, 96 25 C 98.7 25, 101 23, 101 20 C 101 17, 96 10, 96 10 Z" fill="#8CD0EB" stroke="#2B2350" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="94.5" cy="20" r="1.2" fill="#FFFFFF" />
          <g transform="translate(-14, -14) rotate(-20 46 20)">
            <rect x="0" y="6" width="88" height="38" rx="8" fill="#33374A" stroke="#2B2350" strokeWidth="4.2" />
            <rect x="0" y="1" width="88" height="37" rx="8" fill="#4A4F63" stroke="#2B2350" strokeWidth="4.2" />
            <path d="M 8 7 L 80 7" stroke="#757C96" strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="9.5" cy="10.5" r="2.6" fill="#8C93AD" stroke="#2B2350" strokeWidth="2" />
            <circle cx="78.5" cy="10.5" r="2.6" fill="#8C93AD" stroke="#2B2350" strokeWidth="2" />
            <circle cx="9.5" cy="29.5" r="2.6" fill="#8C93AD" stroke="#2B2350" strokeWidth="2" />
            <circle cx="78.5" cy="29.5" r="2.6" fill="#8C93AD" stroke="#2B2350" strokeWidth="2" />
            <text
              x="44"
              y="24.5"
              textAnchor="middle"
              fill="#FFF8EC"
              fontSize="11"
              fontWeight="900"
              letterSpacing="0.4"
              fontFamily={FONT_DISPLAY}
            >
              CAN TAHAN
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
}
