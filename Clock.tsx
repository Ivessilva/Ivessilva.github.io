import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { C, F, STYLES } from '@/lib/constants';
import { hm, hmShort, hms, money } from '@/lib/format';
import type { DayStats } from '@/lib/calc';
import type { Profile } from '@/lib/types';
import { Bar, Mut, Row, T } from './ui';

const SEGS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
const POLY: Record<string, string> = {
  a: '8,3 32,3 35,6 32,9 8,9 5,6', b: '35,9 38,12 38,31 35,34 32,31 32,12', c: '35,38 38,41 38,60 35,63 32,60 32,41',
  d: '8,63 32,63 35,66 32,69 8,69 5,66', e: '5,38 8,41 8,60 5,63 2,60 2,41', f: '5,9 8,12 8,31 5,34 2,31 2,12', g: '8,33 32,33 35,36 32,39 8,39 5,36',
};
const OFF = '#16231D';

/** Visor LCD de 7 segmentos, com os segmentos apagados visíveis ao fundo. */
export function Lcd({ text, w, h, color, gap = 4 }: { text: string; w: number; h: number; color: string; gap?: number }) {
  const dot = Math.max(3, Math.round(w / 6));
  return (
    <View accessible accessibilityLabel={text} style={{ flexDirection: 'row', alignItems: 'center', gap, paddingVertical: gap * 2, paddingHorizontal: gap * 3, borderRadius: 10, backgroundColor: '#08100C', borderWidth: 1, borderColor: '#1E2B25' }}>
      {text.split('').map((ch, i) => {
        if (ch === ':') return (
          <View key={i} style={{ gap: Math.round(h / 5), paddingHorizontal: 2 }}>
            <View style={{ width: dot, height: dot, borderRadius: 1, backgroundColor: color }} />
            <View style={{ width: dot, height: dot, borderRadius: 1, backgroundColor: color }} />
          </View>
        );
        const on = SEGS[ch] ?? '';
        return (
          <View key={i} style={{ transform: [{ skewX: '-6deg' }] }}>
            <Svg width={w} height={h} viewBox="0 0 40 72">
              {'abcdefg'.split('').map(k => <Polygon key={k} points={POLY[k]} fill={on.includes(k) ? color : OFF} />)}
            </Svg>
          </View>
        );
      })}
    </View>
  );
}

function Tiles({ text, w, h, fs, color }: { text: string; w: number; h: number; fs: number; color: string }) {
  return (
    <View accessible accessibilityLabel={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {text.split('').map((ch, i) => ch === ':'
        ? <Text key={i} style={{ width: Math.round(w / 3.4), textAlign: 'center', fontFamily: F.mono, fontSize: Math.round(fs * 0.82), color: '#5E7A6C' }}>:</Text>
        : <View key={i} style={{ width: w, height: h, borderRadius: 8, backgroundColor: '#16221C', borderWidth: 1, borderColor: '#263830', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.mono, fontSize: fs, color }}>{ch}</Text>
          </View>)}
    </View>
  );
}

export function ClockFace({ profile, text, isMoney, small }: { profile: Profile; text: string; isMoney: boolean; small: boolean }) {
  const { style, color } = profile.clock;
  if (!isMoney && style === 'lcd') return small ? <Lcd text={text} w={20} h={36} color={color} gap={2} /> : <Lcd text={text} w={36} h={64} color={color} />;
  if (!isMoney && style === 'digital') return small ? <Tiles text={text} w={24} h={36} fs={27} color={color} /> : <Tiles text={text} w={42} h={62} fs={46} color={color} />;
  const st = STYLES[style];
  const font = isMoney && (style === 'lcd' || style === 'digital') ? F.mono : st.font;
  const size = Math.round(st.size * (small ? 0.7 : 1) * (isMoney ? 0.72 : 1));
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: font, fontSize: size, letterSpacing: st.spacing, color, fontVariant: ['tabular-nums'], textShadowColor: st.glow ? color + '88' : 'transparent', textShadowRadius: st.glow ? 14 : 0 }}>
      {text}
    </Text>
  );
}

export function Hero({ profile, d, heroMoney, onStyle }: { profile: Profile; d: DayStats; heroMoney: boolean; onStyle: () => void }) {
  const text = heroMoney ? money(d.totalMoney + d.apoMoney) : hms(d.total);
  const FULL = 12 * 3600, CIRC = 2 * Math.PI * 104;
  const fl = Math.min(CIRC, (CIRC * d.fixedSec) / FULL);
  const el = Math.max(0, Math.min(CIRC - fl, (CIRC * d.extraSec) / FULL));
  const diff = d.total - d.normal;
  const diffTxt = d.normal === 0 && d.total === 0 ? 'dia livre' : (diff >= 0 ? '+' : '−') + hmShort(Math.abs(diff)) + (diff >= 0 ? ' acima do normal' : ' para o normal');
  const style = STYLES[profile.clock.style];
  const unitsRow = !heroMoney && (profile.clock.style === 'lcd' || profile.clock.style === 'digital');

  return (
    <View style={{ backgroundColor: '#0F1713', borderWidth: 1, borderColor: C.line, borderRadius: 22, padding: 16, alignItems: 'center', gap: 14 }}>
      <Row between style={{ width: '100%' }}>
        <Mut size={13}>{heroMoney ? 'Em dinheiro, hoje' : 'Tempo produtivo hoje'}</Mut>
        <Pressable accessibilityRole="button" accessibilityLabel="Mudar estilo do contador" onPress={onStyle}
          style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, justifyContent: 'center' }}>
          <T style={{ fontSize: 12, fontFamily: F.semi, color: '#C8D6CE' }}>Aa · {style.n}</T>
        </Pressable>
      </Row>

      {profile.clock.layout === 'anel' ? (
        <View style={{ width: 240, height: 240 }}>
          <Svg width={240} height={240} viewBox="0 0 240 240" style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={120} cy={120} r={104} fill="none" stroke="#1A2621" strokeWidth={16} />
            {fl > 0 && <Circle cx={120} cy={120} r={104} fill="none" stroke={C.g} strokeWidth={16} strokeLinecap="round" strokeDasharray={`${fl} ${CIRC}`} />}
            {el > 0 && <Circle cx={120} cy={120} r={104} fill="none" stroke={C.b} strokeWidth={16} strokeLinecap="round" strokeDasharray={`${el} ${CIRC}`} strokeDashoffset={-fl} />}
          </Svg>
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 28 }}>
            <ClockFace profile={profile} text={text} isMoney={heroMoney} small />
            <Mut>{heroMoney ? 'gerados hoje' : 'de tempo produtivo'}</Mut>
          </View>
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', gap: 6, maxWidth: '100%' }}>
            <ClockFace profile={profile} text={text} isMoney={heroMoney} small={false} />
            {unitsRow && (
              <Row style={{ width: 300, gap: 0 }}>
                {['HORAS', 'MINUTOS', 'SEGUNDOS'].map(u => <T key={u} style={{ flex: 1, textAlign: 'center', fontSize: 10, letterSpacing: 1.5, color: '#6F847A' }}>{u}</T>)}
              </Row>
            )}
          </View>
          <View style={{ width: '100%' }}>
            <Bar parts={[{ pct: (100 * Math.min(d.fixedSec, FULL)) / FULL, color: C.g }, { pct: (100 * Math.min(d.extraSec, Math.max(0, FULL - d.fixedSec))) / FULL, color: C.b }]} />
          </View>
        </>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 14, rowGap: 8 }}>
        <Row style={{ gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: C.g }} /><Mut>Fixo {hm(d.fixedSec)}</Mut></Row>
        <Row style={{ gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: C.b }} /><Mut>Extras {hm(d.extraSec)}</Mut></Row>
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: diff >= 0 ? C.bDeep : '#17241D' }}>
          <T style={{ fontSize: 12, fontFamily: F.semi, color: diff >= 0 ? C.b : C.gText }}>{diffTxt}</T>
        </View>
      </View>
    </View>
  );
}
