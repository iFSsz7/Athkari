import Svg, { Circle, Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';

import { palette } from '@/theme/tokens';

interface KickoffLogoProps {
  size?: number;
  /** Renders only the pitch mark without the rounded-square background — useful inline in a header. */
  transparent?: boolean;
}

/**
 * Original brand mark: a minimal top-view football pitch (thin geometric lines, purple-to-green
 * gradient, dark rounded-square background). No ball, no stadium detail, no 3D effect — designed
 * to stay legible at small icon sizes. Reusable across the splash screen, headers, and loading
 * states.
 */
export function KickoffLogo({ size = 96, transparent = false }: KickoffLogoProps) {
  const gradientId = 'kickoffPitchGradient';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="100" y2="100">
          <Stop offset="0" stopColor={palette.purple500} />
          <Stop offset="1" stopColor={palette.green500} />
        </LinearGradient>
      </Defs>

      {!transparent ? <Rect x={0} y={0} width={100} height={100} rx={22} fill={palette.neutral875} /> : null}

      {/* Pitch outline */}
      <Rect x={18} y={14} width={64} height={72} rx={4} fill="none" stroke={`url(#${gradientId})`} strokeWidth={3} />
      {/* Halfway line */}
      <Line x1={18} y1={50} x2={82} y2={50} stroke={`url(#${gradientId})`} strokeWidth={3} />
      {/* Center circle + spot */}
      <Circle cx={50} cy={50} r={10} fill="none" stroke={`url(#${gradientId})`} strokeWidth={3} />
      <Circle cx={50} cy={50} r={2} fill={`url(#${gradientId})`} />
      {/* Goal boxes */}
      <Rect x={34} y={14} width={32} height={12} fill="none" stroke={`url(#${gradientId})`} strokeWidth={2.5} />
      <Rect x={34} y={74} width={32} height={12} fill="none" stroke={`url(#${gradientId})`} strokeWidth={2.5} />
    </Svg>
  );
}
