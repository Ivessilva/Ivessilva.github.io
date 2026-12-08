import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C } from '@/lib/constants';

/** Ícone do app: ampulheta cuja areia vira cifrão. */
export function AppIcon({ size = 76 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" accessibilityLabel="Ícone Time i$ Money">
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="58%" r="55%"><Stop offset="0" stopColor="#17402C" /><Stop offset="1" stopColor={C.bg} /></RadialGradient>
        <LinearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#12261C" /><Stop offset="0.5" stopColor="#173426" /><Stop offset="1" stopColor="#12261C" /></LinearGradient>
      </Defs>
      <Rect width={512} height={512} rx={112} fill="url(#glow)" />
      <Path d="M164 128 C164 204 238 228 238 256 C238 284 164 308 164 384 L348 384 C348 308 274 284 274 256 C274 228 348 204 348 128 Z" fill="url(#glass)" stroke={C.g} strokeWidth={16} strokeLinejoin="round" />
      <Path d="M190 152 L322 152 C314 196 270 218 262 240 L250 240 C242 218 198 196 190 152 Z" fill={C.g} opacity={0.45} />
      <Rect x={252} y={240} width={8} height={40} rx={4} fill={C.g} opacity={0.8} />
      <SvgText x={256} y={368} textAnchor="middle" fontWeight="700" fontSize={104} fill={C.g}>$</SvgText>
      <Rect x={132} y={98} width={248} height={32} rx={16} fill={C.g} />
      <Rect x={132} y={382} width={248} height={32} rx={16} fill={C.g} />
    </Svg>
  );
}
