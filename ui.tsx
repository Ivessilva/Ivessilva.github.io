import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/constants';
import { useStore } from '@/store/AppStore';

export function T({ style, ...p }: TextProps & { style?: StyleProp<TextStyle> }) {
  return <Text {...p} style={[s.t, style]} />;
}
export const H1 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <T accessibilityRole="header" style={[s.h1, style]}>{children}</T>
);
export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <T style={[s.h2, style]}>{children}</T>;
export const Label = ({ children }: { children: ReactNode }) => <T style={s.label}>{children}</T>;
export const Mut = ({ children, size = 12, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) => (
  <T style={[{ color: C.mut, fontSize: size }, style]}>{children}</T>
);
export const Num = ({ children, size = 20, color = C.ink, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) => (
  <T style={[{ fontFamily: F.display, fontSize: size, color, fontVariant: ['tabular-nums'] }, style]} numberOfLines={1}>{children}</T>
);

export function Screen({ children, bottomPad = 110 }: { children: ReactNode; bottomPad?: number }) {
  const ins = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: ins.top + 16, paddingHorizontal: 18, paddingBottom: bottomPad, gap: 16 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;
export const GCard = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.gcard, style]}>{children}</View>;
export const Row = ({ children, style, between }: { children: ReactNode; style?: StyleProp<ViewStyle>; between?: boolean }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, between && { justifyContent: 'space-between' }, style]}>{children}</View>
);
export const Grid2 = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;

type BtnKind = 'primary' | 'ghost' | 'dash' | 'warn' | 'off' | 'blue';
export function Btn({ title, onPress, kind = 'primary', style, children, label }: { title?: string; onPress?: () => void; kind?: BtnKind; style?: StyleProp<ViewStyle>; children?: ReactNode; label?: string }) {
  const k = btnKinds[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} onPress={onPress} disabled={kind === 'off'}
      style={({ pressed }) => [s.btn, k.box, pressed && { opacity: 0.75 }, style]}>
      {children ?? <T style={[s.btnText, { color: k.color }]}>{title}</T>}
    </Pressable>
  );
}
const btnKinds: Record<BtnKind, { box: ViewStyle; color: string }> = {
  primary: { box: { backgroundColor: C.g }, color: C.bg },
  blue: { box: { backgroundColor: C.b }, color: '#0B1220' },
  ghost: { box: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line2 }, color: C.ink },
  dash: { box: { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#34506A' }, color: C.b },
  warn: { box: { backgroundColor: C.oDeep, borderWidth: 1, borderColor: C.oLine }, color: C.o },
  off: { box: { backgroundColor: C.line2 }, color: C.dim },
};

export function Chip({ title, on, onPress, tone = 'g' }: { title: string; on?: boolean; onPress?: () => void; tone?: 'g' | 'o' }) {
  const onBg = tone === 'o' ? C.o : C.g;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[s.chip, on && { backgroundColor: onBg, borderColor: onBg }]}>
      <T style={{ fontFamily: F.semi, fontSize: 13, color: on ? (tone === 'o' ? '#1A0F08' : C.bg) : '#C8D6CE' }}>{title}</T>
    </Pressable>
  );
}
export const Chips = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

export function Seg<K extends string>({ options, value, onChange, dark }: { options: [K, string][]; value: K; onChange: (k: K) => void; dark?: boolean }) {
  return (
    <View style={[s.seg, dark && { backgroundColor: C.bg }]}>
      {options.map(([k, l]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)}
          style={[s.segBtn, value === k && { backgroundColor: '#2A3B33' }]}>
          <T style={{ fontFamily: F.semi, fontSize: 14, color: value === k ? C.ink : C.mut }}>{l}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Stepper({ label, hint, value, onMinus, onPlus, width = 56 }: { label: string; hint?: string; value: string; onMinus: () => void; onPlus: () => void; width?: number }) {
  return (
    <Row between>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontSize: 14 }}>{label}</T>
        {hint ? <Mut>{hint}</Mut> : null}
      </View>
      <Row style={{ gap: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Diminuir ' + label} onPress={onMinus} style={s.step}><T style={s.stepT}>−</T></Pressable>
        <T style={{ width, textAlign: 'center', fontFamily: F.displaySemi, fontSize: 16 }}>{value}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={'Aumentar ' + label} onPress={onPlus} style={s.step}><T style={s.stepT}>+</T></Pressable>
      </Row>
    </Row>
  );
}

export function Field({ label, value, onChange, placeholder, numeric }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <T style={{ fontSize: 12, color: C.mut }}>{label}</T>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#6F847A" accessibilityLabel={label}
        keyboardType={numeric ? 'decimal-pad' : 'default'} style={s.input} />
    </View>
  );
}

export function Bar({ parts, height = 8 }: { parts: { pct: number; color: string }[]; height?: number }) {
  return (
    <View style={[s.bar, { height }]}>
      {parts.map((p, i) => <View key={i} style={{ width: `${Math.max(0, Math.min(100, p.pct))}%`, backgroundColor: p.color, height: '100%' }} />)}
    </View>
  );
}

export function XButton({ onPress, label }: { onPress: () => void; label: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.x}><T style={{ color: C.dim, fontSize: 20 }}>×</T></Pressable>;
}

export function Sheet({ visible, onClose, children, closeLabel = 'Pronto' }: { visible: boolean; onClose: () => void; children: ReactNode; closeLabel?: string }) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.veil} onPress={onClose} accessibilityLabel="Fechar">
        <Pressable style={[s.sheet, { paddingBottom: ins.bottom + 20 }]} onPress={() => {}}>
          <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
            <View style={s.grab} />
            {children}
            <Btn title={closeLabel} kind="ghost" onPress={onClose} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ToastHost() {
  const { toast, dismissToast } = useStore();
  const ins = useSafeAreaInsets();
  useEffect(() => {}, [toast]);
  if (!toast) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[s.toast, { bottom: ins.bottom + 78 }]}>
      <T style={{ color: C.bg, fontSize: 13, flex: 1, fontFamily: F.medium }}>{toast.text}</T>
      {toast.undo ? (
        <Pressable accessibilityRole="button" onPress={() => { toast.undo?.(); dismissToast(); }} style={s.toastBtn}>
          <T style={{ color: C.g, fontFamily: F.bold, fontSize: 13 }}>Desfazer</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export const s = StyleSheet.create({
  t: { color: C.ink, fontFamily: F.body, fontSize: 15 },
  h1: { fontFamily: F.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.4 },
  h2: { fontFamily: F.displaySemi, fontSize: 16 },
  label: { fontFamily: F.semi, fontSize: 13, color: C.mut },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14, gap: 10 },
  gcard: { backgroundColor: C.gDeep, borderWidth: 1, borderColor: C.gLine, borderRadius: 16, padding: 14, gap: 4 },
  btn: { minHeight: 48, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.bold, fontSize: 15 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card2, justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: C.card },
  segBtn: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  step: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#1D2924', alignItems: 'center', justifyContent: 'center' },
  stepT: { fontSize: 20, color: C.ink },
  input: { height: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.bg, color: C.ink, fontSize: 16, fontFamily: F.body },
  bar: { borderRadius: 999, backgroundColor: C.line, overflow: 'hidden', flexDirection: 'row', gap: 2 },
  x: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  veil: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', backgroundColor: C.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: C.line2, paddingHorizontal: 18, paddingTop: 14 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 4, backgroundColor: C.line2 },
  toast: { position: 'absolute', left: 16, right: 16, paddingVertical: 6, paddingLeft: 14, paddingRight: 6, borderRadius: 14, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  toastBtn: { height: 40, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.bg, justifyContent: 'center' },
});
