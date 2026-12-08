import type { JSX } from 'react';

export function Pango(props: {
  pose: 'armoured' | 'wingman' | 'win' | 'still';
  size?: number;
  dropping?: boolean;
  className?: string;
}): JSX.Element {
  const size = props.size ?? 112;
  const fill = props.pose === 'still' ? '#9AA0B0' : '#E0703A';
  const stroke = props.pose === 'still' ? '#4A4F63' : '#2B2350';
  const label = props.pose === 'win' && props.dropping ? 'win · CLANG' : props.pose;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Pango ${props.pose}`}
      className={props.className}
    >
      <circle cx="60" cy="60" r="50" fill={fill} stroke={stroke} strokeWidth="5" />
      <text
        x="60"
        y="65"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="14"
        fontWeight="600"
        fontFamily="Fredoka, system-ui, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}
