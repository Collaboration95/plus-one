import type { JSX } from 'react';
import './pango.css';

export type PangoPose = 'armoured' | 'wingman' | 'win' | 'still';
export type ClangPhase = 'hold' | 'drop' | 'landed';

export interface PangoProps {
  pose: PangoPose;
  size?: number;
  dropping?: boolean;
  solo?: boolean;
  clangPhase?: ClangPhase;
  showCups?: boolean;
  className?: string;
}

const FONT_DISPLAY = "'Titan One', 'Fredoka', 'Arial Rounded MT Bold', system-ui, sans-serif";

const ARIA_LABELS: Record<PangoPose, string> = {
  armoured: 'Pango the Sunda pangolin slumped under a heavy iron CAN TAHAN plate',
  wingman: 'Pango standing taller beside a lavender pangolin friend holding a plus one ticket',
  win: 'Unarmoured Pango and lavender friend happily clinking iced Milo cups with the cracked CAN TAHAN iron plate on the floor',
  still: 'Pango seated quietly in calm grey with eyes gently closed',
};

export function Pango({
  pose,
  size = 220,
  dropping = false,
  solo = false,
  clangPhase,
  showCups = true,
  className,
}: PangoProps): JSX.Element {
  const svgClass = className ? `pango-svg ${className}` : 'pango-svg';
  const isWin = pose === 'win';
  const width = size;
  const height = isWin ? Math.round(size * (202 / 280)) : size;
  const viewBox = isWin ? '0 66 280 202' : '0 0 280 280';

  const ariaLabel = isWin
    ? showCups
      ? solo
        ? 'Unarmoured Pango happily holding an iced Milo cup with the cracked CAN TAHAN iron plate on the floor'
        : ARIA_LABELS.win
      : solo
        ? 'Unarmoured Pango happily celebrating as the CAN TAHAN iron plate drops to the floor'
        : 'Unarmoured Pango and lavender friend happily celebrating as the CAN TAHAN iron plate drops to the floor'
    : ARIA_LABELS[pose];

  return (
    <svg
      className={svgClass}
      width={width}
      height={height}
      viewBox={viewBox}
      role="img"
      aria-label={ariaLabel}
    >
      {pose === 'armoured' && <ArmouredPose />}
      {pose === 'wingman' && <WingmanPose />}
      {pose === 'win' && (
        <WinPose dropping={dropping} solo={solo} clangPhase={clangPhase} showCups={showCups} />
      )}
      {pose === 'still' && <StillPose />}
    </svg>
  );
}

function ArmouredPose() {
  return (
    <>
      <ellipse cx="144" cy="242" rx="96" ry="12" fill="#2B2350" opacity="0.12" />
      <g className="pango-breathe">
        <path
          d="M 88 188 C 62 192, 38 198, 28 186 C 23 180, 14 185, 16 198 C 19 218, 42 234, 70 232 C 84 231, 96 226, 104 218 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 20 206 C 28 222, 48 231, 72 229 C 82 228, 92 224, 98 219 L 94 211 C 76 218, 46 221, 20 206 Z"
          fill="#B9542A"
        />
        <path d="M 26 194 C 24 202, 28 210, 35 213" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 41 196 C 38 207, 43 219, 52 224" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 59 194 C 58 207, 63 220, 72 226" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 76 192 C 76 205, 80 218, 88 224" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path
          d="M 88 188 C 62 192, 38 198, 28 186 C 23 180, 14 185, 16 198 C 19 218, 42 234, 70 232 C 84 231, 96 226, 104 218"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect x="148" y="214" width="26" height="27" rx="12" fill="#B9542A" stroke="#2B2350" strokeWidth="4.6" />
        <path
          d="M 192 206 C 204 210, 210 220, 205 229 C 200 236, 186 235, 178 226 Z"
          fill="#B9542A"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />

        <path
          d="M 84 198 C 76 164, 98 128, 142 126 C 176 124, 204 137, 216 156 C 226 166, 239 172, 243 180 C 246 188, 235 198, 216 202 C 206 218, 184 232, 148 234 C 112 236, 90 222, 84 198 Z"
          fill="#F6D9B8"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 84 198 C 76 164, 98 128, 142 126 C 174 124, 200 135, 214 152 C 200 146, 186 143, 172 146 C 158 149, 151 161, 150 178 C 148 199, 134 216, 110 222 C 96 224, 88 214, 84 198 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.4"
          strokeLinejoin="round"
        />

        <path d="M 89 197 C 96 210, 113 210, 120 197" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 120 197 C 127 209, 140 207, 145 195" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 84 176 C 91 189, 108 189, 115 176" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 115 176 C 123 189, 139 188, 146 175" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 94 154 C 102 167, 119 167, 126 154" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 126 153 C 134 166, 149 165, 155 153" fill="none" stroke="#B9542A" strokeWidth="4" strokeLinecap="round" />
        <path d="M 156 138 C 165 147, 179 147, 187 137" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />

        <ellipse cx="152" cy="153" rx="5.5" ry="7" fill="#E0703A" stroke="#2B2350" strokeWidth="3.8" transform="rotate(-18 152 153)" />
        <ellipse cx="153" cy="154" rx="2.3" ry="3.2" fill="#B9542A" transform="rotate(-18 153 154)" />

        <path
          d="M 134 134 C 148 164, 154 198, 148 232 L 135 231 C 141 198, 136 166, 121 136 Z"
          fill="#3D3859"
          stroke="#2B2350"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <rect
          x="133"
          y="187"
          width="16"
          height="11"
          rx="3"
          fill="#8C93AD"
          stroke="#2B2350"
          strokeWidth="3"
          transform="rotate(6 141 192)"
        />

        <path
          d="M 84 198 C 76 164, 98 128, 142 126 C 176 124, 204 137, 216 156 C 226 166, 239 172, 243 180 C 246 188, 235 198, 216 202 C 206 218, 184 232, 148 234 C 112 236, 90 222, 84 198 Z"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />

        <rect x="100" y="216" width="30" height="26" rx="13" fill="#E0703A" stroke="#2B2350" strokeWidth="4.6" />
        <path d="M 118 240 L 118 234 M 125 238 L 125 233" stroke="#2B2350" strokeWidth="2.8" strokeLinecap="round" />

        <path
          d="M 162 203 C 174 206, 185 216, 182 228 C 179 237, 161 238, 152 228 C 148 222, 150 210, 156 205"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M 169 234 L 171 228 M 176 231 L 177 225" stroke="#2B2350" strokeWidth="2.8" strokeLinecap="round" />

        <ellipse cx="174" cy="197" rx="8.5" ry="4.6" fill="#F2A07B" opacity="0.78" />

        <ellipse cx="212" cy="174" rx="8.8" ry="10.8" fill="#2B2350" />
        <circle cx="209.5" cy="173.5" r="3" fill="#FFFFFF" />
        <circle cx="215" cy="179.2" r="1.4" fill="#FFFFFF" />
        <path d="M 202 169 C 208 167, 216 168, 221 172 L 220 162 L 202 162 Z" fill="#F6D9B8" />
        <path d="M 202 169 C 208 167, 216 168, 221 172" fill="none" stroke="#2B2350" strokeWidth="3.6" strokeLinecap="round" />

        <ellipse cx="185" cy="179" rx="11.5" ry="13" fill="#2B2350" />
        <circle cx="181" cy="178.5" r="4" fill="#FFFFFF" />
        <circle cx="189.5" cy="185.5" r="1.9" fill="#FFFFFF" />
        <path d="M 172 176 C 179 171, 189 170, 198 173 L 198 163 L 172 164 Z" fill="#F6D9B8" />
        <path d="M 172 176 C 179 171, 189 170, 198 173" fill="none" stroke="#2B2350" strokeWidth="4" strokeLinecap="round" />

        <ellipse cx="240" cy="182" rx="5.2" ry="4" fill="#2B2350" />
        <circle cx="238.5" cy="180.6" r="1.4" fill="#FFFFFF" opacity="0.75" />
        <path d="M 212 194 C 217 192.5, 221 193, 225 195.5" fill="none" stroke="#2B2350" strokeWidth="3.3" strokeLinecap="round" />

        <path
          d="M 216 125 C 216 125, 209 135, 209 139.5 C 209 144, 212.2 146.5, 216 146.5 C 219.8 146.5, 223 144, 223 139.5 C 223 135, 216 125, 216 125 Z"
          fill="#8CD0EB"
          stroke="#2B2350"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="213.8" cy="139.5" r="1.5" fill="#FFFFFF" />

        <g transform="rotate(-13 118 114)">
          <rect x="46" y="90" width="142" height="62" rx="11" fill="#33374A" stroke="#2B2350" strokeWidth="4.6" />
          <rect x="46" y="83" width="142" height="60" rx="10" fill="#4A4F63" stroke="#2B2350" strokeWidth="4.6" />
          <path d="M 56 90 L 178 90" stroke="#757C96" strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="59" cy="96" r="4" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" />
          <circle cx="175" cy="96" r="4" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" />
          <circle cx="59" cy="130" r="4" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" />
          <circle cx="175" cy="130" r="4" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.6" />
          <text
            x="117"
            y="120"
            textAnchor="middle"
            fill="#2B2350"
            fontSize="18"
            fontWeight="900"
            letterSpacing="0.6"
            fontFamily={FONT_DISPLAY}
            transform="translate(0 2)"
          >
            CAN TAHAN
          </text>
          <text
            x="117"
            y="120"
            textAnchor="middle"
            fill="#FFF8EC"
            fontSize="18"
            fontWeight="900"
            letterSpacing="0.6"
            fontFamily={FONT_DISPLAY}
          >
            CAN TAHAN
          </text>
        </g>
      </g>
    </>
  );
}

function WingmanPose() {
  return (
    <>
      <ellipse cx="142" cy="242" rx="116" ry="13" fill="#2B2350" opacity="0.12" />
      <g className="pango-breathe">
        <g transform="translate(5 66) rotate(-25 48 26)">
          <rect x="4" y="9" width="90" height="44" rx="8" fill="#33374A" stroke="#2B2350" strokeWidth="4.4" />
          <rect x="4" y="4" width="90" height="42" rx="8" fill="#4A4F63" stroke="#2B2350" strokeWidth="4.4" />
          <path d="M 12 10 L 86 10" stroke="#757C96" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="13" cy="14" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="85" cy="14" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="13" cy="36" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="85" cy="36" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <text
            x="49"
            y="30"
            textAnchor="middle"
            fill="#FFF8EC"
            fontSize="11.2"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily={FONT_DISPLAY}
          >
            CAN TAHAN
          </text>
        </g>

        <path
          d="M 58 190 C 38 192, 22 196, 18 186 C 14 181, 8 187, 11 200 C 15 218, 34 232, 54 228 C 64 226, 70 220, 74 214 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 14 206 C 20 220, 36 228, 54 225 C 62 224, 67 219, 71 215 L 68 209 C 56 215, 34 218, 14 206 Z"
          fill="#B9542A"
        />
        <path d="M 21 196 C 20 204, 24 212, 30 215" fill="none" stroke="#B9542A" strokeWidth="3" strokeLinecap="round" />
        <path d="M 35 196 C 34 207, 38 217, 45 222" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 50 194 C 50 205, 53 216, 59 221" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M 58 190 C 38 192, 22 196, 18 186 C 14 181, 8 187, 11 200 C 15 218, 34 232, 54 228 C 64 226, 70 220, 74 214"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect x="94" y="214" width="24" height="26" rx="11.5" fill="#B9542A" stroke="#2B2350" strokeWidth="4.6" />
        <path
          d="M 48 184 C 42 146, 54 96, 88 90 C 110 86, 126 100, 129 119 C 136 124, 143 130, 144 136 C 145 143, 136 150, 126 153 C 133 178, 130 218, 100 226 C 70 234, 52 214, 48 184 Z"
          fill="#F6D9B8"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 48 184 C 42 146, 54 96, 88 90 C 106 87, 120 96, 126 110 C 116 105, 104 106, 94 116 C 84 128, 86 152, 86 176 C 86 198, 78 218, 64 222 C 54 214, 50 200, 48 184 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />

        <path d="M 52 192 C 59 204, 73 204, 79 191" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 48 168 C 56 181, 69 181, 75 168" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 71 174 C 75 182, 81 182, 85 173" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 48 144 C 57 157, 70 157, 76 144" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 72 149 C 76 157, 82 157, 85 148" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 54 120 C 63 132, 77 132, 83 119" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 70 101 C 80 112, 95 111, 102 99" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />

        <path
          d="M 50 132 C 62 135, 76 146, 80 166 C 83 182, 76 196, 56 202 L 51 193 C 67 188, 72 178, 70 166 C 67 152, 57 144, 47 141 Z"
          fill="#3D3859"
          stroke="#2B2350"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <ellipse cx="86" cy="117" rx="5" ry="6.2" fill="#E0703A" stroke="#2B2350" strokeWidth="3.6" transform="rotate(-15 86 117)" />
        <path
          d="M 48 184 C 42 146, 54 96, 88 90 C 110 86, 126 100, 129 119 C 136 124, 143 130, 144 136 C 145 143, 136 150, 126 153 C 133 178, 130 218, 100 226 C 70 234, 52 214, 48 184 Z"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <rect x="64" y="216" width="26" height="25" rx="12" fill="#E0703A" stroke="#2B2350" strokeWidth="4.6" />
        <path
          d="M 80 174 C 93 172, 106 177, 106 188 C 106 196, 94 200, 82 195"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <ellipse cx="97" cy="149" rx="7.2" ry="4.2" fill="#F2A07B" opacity="0.82" />
        <ellipse cx="123" cy="130" rx="8" ry="9.8" fill="#2B2350" />
        <circle cx="120.6" cy="126.6" r="3" fill="#FFFFFF" />
        <circle cx="125.6" cy="134" r="1.4" fill="#FFFFFF" />
        <ellipse cx="101" cy="134" rx="10.2" ry="11.6" fill="#2B2350" />
        <circle cx="97.3" cy="129.8" r="3.8" fill="#FFFFFF" />
        <circle cx="105" cy="138.4" r="1.8" fill="#FFFFFF" />
        <ellipse cx="142" cy="137" rx="4.3" ry="3.3" fill="#2B2350" />
        <path d="M 118 145 C 122 149.5, 128 149.5, 132 145" fill="none" stroke="#2B2350" strokeWidth="3.2" strokeLinecap="round" />

        {/* Lavender friend */}
        <path
          d="M 228 194 C 246 196, 260 200, 264 191 C 268 186, 272 192, 269 204 C 265 220, 248 232, 230 228 C 222 226, 216 221, 212 216 Z"
          fill="#A6A8E8"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 266 208 C 260 220, 246 228, 230 225 C 224 224, 219 220, 216 216 L 218 211 C 229 216, 248 219, 266 208 Z"
          fill="#7C7FC4"
        />
        <path d="M 260 199 C 261 206, 257 214, 252 217" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
        <path d="M 248 199 C 249 209, 245 218, 238 223" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 234 197 C 234 207, 231 217, 226 222" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M 228 194 C 246 196, 260 200, 264 191 C 268 186, 272 192, 269 204 C 265 220, 248 232, 230 228 C 222 226, 216 221, 212 216"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect x="174" y="216" width="22" height="24" rx="10.5" fill="#7C7FC4" stroke="#2B2350" strokeWidth="4.6" />
        <path
          d="M 234 188 C 240 154, 229 110, 198 104 C 178 100, 165 113, 162 130 C 156 135, 150 140, 149 146 C 148 152, 156 159, 165 161 C 159 184, 162 218, 188 226 C 214 234, 230 216, 234 188 Z"
          fill="#F6E5D4"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 234 188 C 240 154, 229 110, 198 104 C 182 101, 170 109, 164 121 C 173 117, 184 118, 193 127 C 202 138, 200 160, 200 182 C 200 202, 207 218, 220 222 C 228 214, 232 202, 234 188 Z"
          fill="#A6A8E8"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />

        <path d="M 230 194 C 224 205, 212 205, 206 193" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 234 172 C 227 184, 215 184, 209 172" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 213 177 C 209 185, 204 185, 200 176" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
        <path d="M 233 150 C 225 162, 213 162, 207 149" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 227 129 C 219 140, 207 140, 201 128" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 212 113 C 203 123, 190 122, 184 111" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />

        <ellipse cx="199" cy="128" rx="4.6" ry="5.8" fill="#A6A8E8" stroke="#2B2350" strokeWidth="3.6" transform="rotate(15 199 128)" />
        <path
          d="M 234 188 C 240 154, 229 110, 198 104 C 178 100, 165 113, 162 130 C 156 135, 150 140, 149 146 C 148 152, 156 159, 165 161 C 159 184, 162 218, 188 226 C 214 234, 230 216, 234 188 Z"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <rect x="200" y="217" width="24" height="24" rx="11" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4.6" />

        <ellipse cx="190" cy="156" rx="6.5" ry="3.8" fill="#F2A07B" opacity="0.68" />
        <ellipse cx="167" cy="140" rx="7.2" ry="9" fill="#2B2350" />
        <circle cx="164.8" cy="136.8" r="2.7" fill="#FFFFFF" />
        <circle cx="169.2" cy="143.6" r="1.2" fill="#FFFFFF" />
        <ellipse cx="187" cy="143" rx="9" ry="10.4" fill="#2B2350" />
        <circle cx="183.8" cy="139.2" r="3.4" fill="#FFFFFF" />
        <circle cx="190.6" cy="147" r="1.6" fill="#FFFFFF" />
        <ellipse cx="151" cy="146" rx="4" ry="3" fill="#2B2350" />
        <path d="M 161 153 C 164 157.5, 170 157.5, 173 153" fill="none" stroke="#2B2350" strokeWidth="3" strokeLinecap="round" />

        <g transform="translate(119 165) rotate(-5 26 16)">
          <path
            d="M 5 0 L 47 0 A 5 5 0 0 1 52 5 L 52 11 A 5 5 0 0 0 52 21 L 52 27 A 5 5 0 0 1 47 32 L 5 32 A 5 5 0 0 1 0 27 L 0 21 A 5 5 0 0 0 0 11 L 0 5 A 5 5 0 0 1 5 0 Z"
            fill="#FFF8EC"
            stroke="#2B2350"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <rect x="5" y="5" width="8" height="22" rx="2.5" fill="#7FD8A6" />
          <line x1="16.5" y1="6" x2="16.5" y2="26" stroke="#2B2350" strokeWidth="2" strokeDasharray="2.5 3" opacity="0.35" />
          <text x="33" y="22.5" textAnchor="middle" fill="#2B2350" fontSize="17" fontWeight="900" fontFamily={FONT_DISPLAY}>
            +1
          </text>
        </g>

        <path
          d="M 200 176 C 188 174, 174 175, 170 184 C 168 191, 178 196, 194 193"
          fill="#A6A8E8"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

function WinPose({
  dropping,
  solo,
  clangPhase,
  showCups = true,
}: {
  dropping: boolean;
  solo: boolean;
  clangPhase?: ClangPhase;
  showCups?: boolean;
}) {
  const phase: ClangPhase = clangPhase ?? (dropping ? 'drop' : 'landed');
  const plateClass =
    phase === 'hold'
      ? 'pango-plate-hold'
      : phase === 'drop'
        ? 'pango-plate-drop-active'
        : 'pango-plate-landed';
  const isLanded = phase === 'landed';
  const soloShift = solo ? 'translate(52 0)' : undefined;

  return (
    <>
      <ellipse
        cx={solo ? 140 : 142}
        cy="242"
        rx={solo ? 86 : 116}
        ry="14"
        fill="#2B2350"
        opacity="0.12"
      />

      {/* Pango (left, or centered when solo, unarmoured & joyful) */}
      <g transform={soloShift}>
        <path
          d="M 52 184 C 33 186, 19 190, 15 180 C 11 175, 6 181, 9 194 C 13 212, 30 226, 49 222 C 58 220, 64 214, 68 208 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 12 200 C 18 214, 33 222, 49 219 C 56 218, 62 213, 65 209 L 62 203 C 51 209, 31 212, 12 200 Z"
          fill="#B9542A"
        />
        <path d="M 18 190 C 17 198, 21 206, 27 209" fill="none" stroke="#B9542A" strokeWidth="3" strokeLinecap="round" />
        <path d="M 32 190 C 31 201, 35 211, 41 216" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 46 188 C 46 199, 49 210, 54 215" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M 52 184 C 33 186, 19 190, 15 180 C 11 175, 6 181, 9 194 C 13 212, 30 226, 49 222 C 58 220, 64 214, 68 208"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect x="84" y="206" width="23" height="25" rx="11" fill="#B9542A" stroke="#2B2350" strokeWidth="4.6" />
        <rect x="56" y="208" width="25" height="25" rx="11.5" fill="#E0703A" stroke="#2B2350" strokeWidth="4.6" />

        <path
          d="M 42 178 C 36 140, 48 88, 82 82 C 104 78, 120 92, 123 111 C 130 116, 136 122, 137 128 C 138 135, 130 142, 120 145 C 127 170, 124 210, 94 218 C 64 226, 46 208, 42 178 Z"
          fill="#F6D9B8"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
        <path
          d="M 42 178 C 36 140, 48 88, 82 82 C 100 79, 114 88, 120 102 C 110 97, 98 98, 88 108 C 78 120, 80 144, 80 168 C 80 190, 72 210, 58 214 C 48 206, 44 192, 42 178 Z"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />

        <path d="M 46 184 C 53 196, 67 196, 73 183" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 42 160 C 50 173, 63 173, 69 160" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 65 166 C 69 174, 75 174, 79 165" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 42 136 C 51 149, 64 149, 70 136" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 66 141 C 70 149, 76 149, 79 140" fill="none" stroke="#B9542A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 48 112 C 57 124, 71 124, 77 111" fill="none" stroke="#B9542A" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M 64 93 C 74 104, 89 103, 96 91" fill="none" stroke="#B9542A" strokeWidth="3.4" strokeLinecap="round" />

        <ellipse cx="80" cy="109" rx="5" ry="6.2" fill="#E0703A" stroke="#2B2350" strokeWidth="3.6" transform="rotate(-15 80 109)" />
        <path
          d="M 42 178 C 36 140, 48 88, 82 82 C 104 78, 120 92, 123 111 C 130 116, 136 122, 137 128 C 138 135, 130 142, 120 145 C 127 170, 124 210, 94 218 C 64 226, 46 208, 42 178 Z"
          fill="none"
          stroke="#2B2350"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />

        <ellipse cx="88" cy="138" rx="7.5" ry="4.4" fill="#F2A07B" opacity="0.85" />
        <path d="M 85 126 C 89 116, 99 116, 103 126" fill="none" stroke="#2B2350" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M 110 122 C 113 114, 121 114, 124 122" fill="none" stroke="#2B2350" strokeWidth="4.2" strokeLinecap="round" />
        <ellipse cx="135" cy="129" rx="4.3" ry="3.3" fill="#2B2350" />
        <path
          d="M 103 134 C 109 136, 117 136, 122 133 C 122 146, 107 149, 103 134 Z"
          fill="#5D2748"
          stroke="#2B2350"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="113" cy="142" rx="4" ry="2.6" fill="#F28482" />
      </g>

      {/* Lavender friend (right, joyful — omitted in solo mode) */}
      {!solo && (
        <g data-testid="win-friend">
          <path
            d="M 232 186 C 249 188, 262 192, 266 183 C 270 178, 274 184, 271 196 C 267 212, 250 224, 234 220 C 226 218, 220 213, 216 208 Z"
            fill="#A6A8E8"
            stroke="#2B2350"
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path
            d="M 268 200 C 262 212, 248 220, 234 217 C 228 216, 223 212, 220 208 L 222 203 C 233 208, 251 211, 268 200 Z"
            fill="#7C7FC4"
          />
          <path d="M 262 191 C 263 198, 259 206, 254 209" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
          <path d="M 250 191 C 251 201, 247 210, 240 215" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 237 189 C 237 199, 234 209, 229 214" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M 232 186 C 249 188, 262 192, 266 183 C 270 178, 274 184, 271 196 C 267 212, 250 224, 234 220 C 226 218, 220 213, 216 208"
            fill="none"
            stroke="#2B2350"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <rect x="180" y="208" width="21" height="24" rx="10" fill="#7C7FC4" stroke="#2B2350" strokeWidth="4.6" />
          <rect x="204" y="209" width="23" height="24" rx="11" fill="#A6A8E8" stroke="#2B2350" strokeWidth="4.6" />

          <path
            d="M 238 180 C 244 146, 233 102, 202 96 C 182 92, 169 105, 166 122 C 160 127, 155 132, 154 138 C 153 144, 161 151, 170 153 C 164 176, 167 210, 193 218 C 219 226, 234 208, 238 180 Z"
            fill="#F6E5D4"
            stroke="#2B2350"
            strokeWidth="4.6"
            strokeLinejoin="round"
          />
          <path
            d="M 238 180 C 244 146, 233 102, 202 96 C 186 93, 174 101, 168 113 C 177 109, 188 110, 197 119 C 206 130, 204 152, 204 174 C 204 194, 211 210, 224 214 C 232 206, 236 194, 238 180 Z"
            fill="#A6A8E8"
            stroke="#2B2350"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />

          <path d="M 234 186 C 228 197, 216 197, 210 185" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 238 164 C 231 176, 219 176, 213 164" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 217 169 C 213 177, 208 177, 204 168" fill="none" stroke="#7C7FC4" strokeWidth="3" strokeLinecap="round" />
          <path d="M 237 142 C 229 154, 217 154, 211 141" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 231 121 C 223 132, 211 132, 205 120" fill="none" stroke="#7C7FC4" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 216 105 C 207 115, 194 114, 188 103" fill="none" stroke="#7C7FC4" strokeWidth="3.2" strokeLinecap="round" />

          <ellipse cx="203" cy="120" rx="4.6" ry="5.8" fill="#A6A8E8" stroke="#2B2350" strokeWidth="3.6" transform="rotate(15 203 120)" />
          <path
            d="M 238 180 C 244 146, 233 102, 202 96 C 182 92, 169 105, 166 122 C 160 127, 155 132, 154 138 C 153 144, 161 151, 170 153 C 164 176, 167 210, 193 218 C 219 226, 234 208, 238 180 Z"
            fill="none"
            stroke="#2B2350"
            strokeWidth="4.6"
            strokeLinejoin="round"
          />

          <ellipse cx="195" cy="147" rx="6.5" ry="3.8" fill="#F2A07B" opacity="0.72" />
          <path d="M 183 135 C 187 127, 195 127, 199 135" fill="none" stroke="#2B2350" strokeWidth="4" strokeLinecap="round" />
          <path d="M 164 132 C 167 125, 174 125, 177 132" fill="none" stroke="#2B2350" strokeWidth="3.8" strokeLinecap="round" />
          <ellipse cx="156" cy="138" rx="4" ry="3" fill="#2B2350" />
          <path
            d="M 164 143 C 169 145, 176 145, 180 142 C 179 152, 167 154, 164 143 Z"
            fill="#5D2748"
            stroke="#2B2350"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <ellipse cx="172" cy="149" rx="3.3" ry="2.1" fill="#F28482" />
        </g>
      )}

      {/* Iced Milo cup(s) — hidden until reveal (impact + 700ms; immediately under reduced motion) */}
      <g
        data-testid="win-milo-cups"
        data-cups-visible={showCups ? 'true' : 'false'}
        className={`pango-milo-cups ${showCups ? 'is-visible' : 'is-hidden'}`}
        aria-hidden={!showCups || undefined}
      >
        {/* Sparkles above Milo(s) when landed and revealed */}
        {isLanded && showCups && (
          solo ? (
            <path d="M 192 128 L 194 117 M 184 131 L 180 124 M 200 133 L 207 127" stroke="#E0703A" strokeWidth="3.6" strokeLinecap="round" />
          ) : (
            <path d="M 144 136 L 144 124 M 134 140 L 128 133 M 154 140 L 160 133" stroke="#E0703A" strokeWidth="3.6" strokeLinecap="round" />
          )
        )}

        {/* Pango's Iced Milo cup */}
        <g transform={soloShift}>
          <g transform="translate(108 152) rotate(13 15 22)">
            <path d="M 18 4 L 22 -14" stroke="#2B2350" strokeWidth="7.2" strokeLinecap="round" />
            <path d="M 18 4 L 22 -14" stroke="#5CC28C" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M 2 5 L 28 5 L 24 41 C 23.5 43, 22 44, 20 44 L 10 44 C 8 44, 6.5 43, 6 41 Z"
              fill="#F2FAFC"
              stroke="#2B2350"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M 4.5 15 L 25.5 15 L 22.5 40.5 L 7.5 40.5 Z" fill="#6E3F24" />
            <path d="M 4.5 14 L 25.5 14 L 25 19.5 L 5 19.5 Z" fill="#A56D49" />
            <rect x="6.5" y="16" width="7.5" height="7" rx="1.5" fill="#E3F4FA" stroke="#2B2350" strokeWidth="2" transform="rotate(-10 10 19.5)" />
            <rect x="16" y="18" width="7" height="6.5" rx="1.5" fill="#E3F4FA" stroke="#2B2350" strokeWidth="2" transform="rotate(14 19.5 21)" />
            <path d="M 7.5 10 L 9.5 36" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
            <path d="M 0 5 L 30 5" stroke="#2B2350" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>

        {/* Friend's Iced Milo cup (omitted in solo mode) */}
        {!solo && (
          <g transform="translate(150 153) rotate(-13 15 22)">
            <path d="M 12 4 L 8 -14" stroke="#2B2350" strokeWidth="7.2" strokeLinecap="round" />
            <path d="M 12 4 L 8 -14" stroke="#5CC28C" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M 2 5 L 28 5 L 24 41 C 23.5 43, 22 44, 20 44 L 10 44 C 8 44, 6.5 43, 6 41 Z"
              fill="#F2FAFC"
              stroke="#2B2350"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M 4.5 15 L 25.5 15 L 22.5 40.5 L 7.5 40.5 Z" fill="#6E3F24" />
            <path d="M 4.5 14 L 25.5 14 L 25 19.5 L 5 19.5 Z" fill="#A56D49" />
            <rect x="6.5" y="17.5" width="7" height="6.5" rx="1.5" fill="#E3F4FA" stroke="#2B2350" strokeWidth="2" transform="rotate(10 10 20.5)" />
            <rect x="15.5" y="15.5" width="7.5" height="7" rx="1.5" fill="#E3F4FA" stroke="#2B2350" strokeWidth="2" transform="rotate(-12 19 19)" />
            <path d="M 22.5 10 L 20.5 36" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
            <path d="M 0 5 L 30 5" stroke="#2B2350" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* Foreground paws (tucked naturally before reveal, holding cups once revealed) */}
      <g transform={soloShift}>
        <path
          d="M 88 172 C 99 170, 114 172, 116 182 C 117 190, 106 194, 90 191"
          fill="#E0703A"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {!solo && (
        <path
          d="M 200 174 C 190 172, 176 174, 174 183 C 173 190, 184 194, 198 191"
          fill="#A6A8E8"
          stroke="#2B2350"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* CAN TAHAN iron plate: held up 180ms -> drops ~100px in 300ms -> cracked on floor */}
      <g className={plateClass}>
        {isLanded && (
          <polygon points="56,243 65,240 67,247 59,249" fill="#4A4F63" stroke="#2B2350" strokeWidth="2.8" strokeLinejoin="round" />
        )}
        <g transform="translate(83 215) rotate(8 60 21)">
          <rect x="0" y="5" width="120" height="42" rx="8" fill="#33374A" stroke="#2B2350" strokeWidth="4.2" />
          <rect x="0" y="0" width="120" height="40" rx="8" fill="#4A4F63" stroke="#2B2350" strokeWidth="4.2" />
          <path d="M 9 6 L 111 6" stroke="#757C96" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="10" cy="10" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="110" cy="10" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="10" cy="30" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <circle cx="110" cy="30" r="3" fill="#8C93AD" stroke="#2B2350" strokeWidth="2.2" />
          <text
            x="31"
            y="25.5"
            textAnchor="middle"
            fill="#FFF8EC"
            fontSize="13.5"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily={FONT_DISPLAY}
          >
            CAN
          </text>
          <text
            x="84"
            y="26.5"
            textAnchor="middle"
            fill="#FFF8EC"
            fontSize="13.5"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily={FONT_DISPLAY}
          >
            TAHAN
          </text>
          {isLanded && (
            <>
              <path
                d="M 52 0 L 56 10 L 50 20 L 55 30 L 51 41"
                fill="none"
                stroke="#2B2350"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M 56 10 L 61 13" fill="none" stroke="#2B2350" strokeWidth="2.2" strokeLinecap="round" />
              <path
                d="M 54.5 2 L 58 10 L 52.5 20 L 57 30 L 53.5 39"
                fill="none"
                stroke="#757C96"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </g>
      </g>

      {/* Impact accent lines right on floor when landed during clang */}
      {isLanded && dropping && (
        <g className="pango-impact-rays" aria-hidden="true">
          <path
            d="M 74 220 L 60 212 M 80 206 L 71 194 M 210 220 L 224 212 M 204 206 L 213 194"
            stroke="#2B2350"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      )}
    </>
  );
}

function StillPose() {
  return (
    <>
      <ellipse cx="140" cy="242" rx="84" ry="11" fill="#5A5F70" opacity="0.12" />

      <path
        d="M 70 192 C 62 148, 84 96, 134 92 C 170 89, 194 108, 200 132 C 209 138, 218 145, 220 153 C 221 161, 210 169, 196 172 C 199 200, 186 232, 140 236 C 96 240, 76 224, 70 192 Z"
        fill="#C9CCD4"
        stroke="#5A5F70"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      <path
        d="M 70 192 C 62 148, 84 96, 134 92 C 158 90, 178 99, 188 115 C 175 110, 161 112, 149 123 C 136 135, 134 162, 132 188 C 130 210, 118 228, 96 232 C 80 224, 73 210, 70 192 Z"
        fill="#9AA0AE"
        stroke="#5A5F70"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      <path d="M 76 190 C 85 203, 103 203, 111 190" fill="none" stroke="#7D8394" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 70 166 C 80 180, 97 180, 105 166" fill="none" stroke="#7D8394" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 105 166 C 113 178, 124 178, 130 166" fill="none" stroke="#7D8394" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M 76 140 C 86 154, 103 154, 111 140" fill="none" stroke="#7D8394" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 111 140 C 119 152, 131 151, 136 140" fill="none" stroke="#7D8394" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M 90 116 C 102 129, 121 128, 129 114" fill="none" stroke="#7D8394" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 120 102 C 133 113, 150 112, 157 100" fill="none" stroke="#7D8394" strokeWidth="3.4" strokeLinecap="round" />

      <ellipse cx="139" cy="123" rx="4.6" ry="5.8" fill="#9AA0AE" stroke="#5A5F70" strokeWidth="3.4" transform="rotate(-15 139 123)" />
      <path
        d="M 70 192 C 62 148, 84 96, 134 92 C 170 89, 194 108, 200 132 C 209 138, 218 145, 220 153 C 221 161, 210 169, 196 172 C 199 200, 186 232, 140 236 C 96 240, 76 224, 70 192 Z"
        fill="none"
        stroke="#5A5F70"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />

      <path
        d="M 141 185 C 149 188, 156 196, 154 205 C 152 212, 142 213, 136 206 C 132 201, 132 192, 135 188"
        fill="#9AA0AE"
        stroke="#5A5F70"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 183 184 C 176 187, 170 195, 172 204 C 174 210, 183 211, 189 205 C 192 200, 192 191, 189 187"
        fill="#9AA0AE"
        stroke="#5A5F70"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M 72 200 C 50 208, 48 228, 68 237 C 94 247, 138 247, 170 237 C 178 234, 181 227, 175 222 C 168 217, 150 219, 126 221 C 100 223, 80 216, 72 200 Z"
        fill="#9AA0AE"
        stroke="#5A5F70"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      <path
        d="M 56 226 C 68 239, 108 245, 166 236 C 172 234, 174 230, 172 227 C 142 235, 90 236, 56 226 Z"
        fill="#868C9B"
      />
      <path d="M 70 214 C 68 224, 72 234, 80 239" fill="none" stroke="#7D8394" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 96 220 C 94 230, 98 240, 106 243" fill="none" stroke="#7D8394" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 124 221 C 122 231, 126 240, 134 242" fill="none" stroke="#7D8394" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 150 220 C 150 228, 154 236, 160 238" fill="none" stroke="#7D8394" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M 72 200 C 50 208, 48 228, 68 237 C 94 247, 138 247, 170 237 C 178 234, 181 227, 175 222 C 168 217, 150 219, 126 221 C 100 223, 80 216, 72 200 Z"
        fill="none"
        stroke="#5A5F70"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />

      <path d="M 152 146 C 157 152, 167 152, 172 146" fill="none" stroke="#5A5F70" strokeWidth="4" strokeLinecap="round" />
      <path d="M 185 143 C 189 148, 197 148, 201 143" fill="none" stroke="#5A5F70" strokeWidth="3.8" strokeLinecap="round" />
      <ellipse cx="217" cy="154" rx="4.5" ry="3.4" fill="#5A5F70" />
      <path d="M 190 163 C 194 165, 199 165, 203 163" fill="none" stroke="#5A5F70" strokeWidth="3.2" strokeLinecap="round" />
    </>
  );
}

export default Pango;
