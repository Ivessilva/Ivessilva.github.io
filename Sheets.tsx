import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { COLORS, C, PRESETS, STYLES } from '@/lib/constants';
import { income } from '@/lib/calc';
import { hm, keyOf, money, num, uid, decimalBR } from '@/lib/format';
import type { ClockStyle } from '@/lib/types';
import { useProfile, useStore } from '@/store/AppStore';
import { Lcd } from './Clock';
import { Btn, Card, Chip, Chips, Field, H2, Label, Mut, Num, Row, Seg, Sheet, T } from './ui';

export function StylePicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useProfile();
  const { updateProfile } = useStore();
  const c = profile.clock;
  return (
    <Sheet visible={visible} onClose={onClose}>
      <H2 style={{ fontSize: 18 }}>Estilo do contador</H2>
      <Label>Formato</Label>
      <Seg dark options={[['anel', 'Anel'], ['barra', 'Barra']]} value={c.layout} onChange={v => updateProfile(p => { p.clock.layout = v; })} />
      <Label>Números</Label>
      {(Object.keys(STYLES) as ClockStyle[]).map(k => {
        const st = STYLES[k], on = c.style === k;
        return (
          <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => updateProfile(p => { p.clock.style = k; })}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 64, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: on ? C.g : C.line, backgroundColor: on ? C.gDeep : C.card, gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}><T style={{ fontSize: 14, fontWeight: '600' }}>{st.n}</T><Mut>{st.d}</Mut></View>
            {k === 'lcd'
              ? <Lcd text="08:25" w={14} h={26} color={c.color} gap={2} />
              : <Text style={{ fontFamily: st.font, fontSize: Math.round(st.size * 0.48), color: c.color, textShadowColor: st.glow ? c.color + '88' : 'transparent', textShadowRadius: st.glow ? 10 : 0 }}>08:25</Text>}
          </Pressable>
        );
      })}
      <Label>Cor dos números</Label>
      <Row>
        {COLORS.map(([hex, name]) => (
          <Pressable key={hex} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ selected: c.color === hex }} onPress={() => updateProfile(p => { p.clock.color = hex; })}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: hex, borderWidth: 3, borderColor: c.color === hex ? C.ink : C.panel }} />
        ))}
      </Row>
    </Sheet>
  );
}

export function PriceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useProfile();
  const { updateDay, showToast } = useStore();
  const [item, setItem] = useState('');
  const [price, setPrice] = useState('');
  const inc = income(profile);
  const pm = inc.hourly / 60;
  const p = num(price);
  const dayH = inc.hours > 0 ? inc.hours / (5 * 4.33) : 8;
  const perDay = inc.hourly * dayH;
  const close = () => { setItem(''); setPrice(''); onClose(); };

  const register = () => {
    if (!(p > 0)) return;
    const k = keyOf(new Date());
    const e = { id: uid(), n: item.trim() || 'Gasto', v: p, at: Date.now() };
    updateDay(k, d => { d.exp.push(e); });
    showToast(`${e.n} custou ${pm > 0 ? hm((p / pm) * 60) : money(p)} de trabalho`, () => updateDay(k, d => { d.exp = d.exp.filter(x => x.id !== e.id); }));
    close();
  };

  return (
    <Sheet visible={visible} onClose={close}>
      <H2 style={{ fontSize: 18 }}>Quanto custa em tempo?</H2>
      <Chips>{PRESETS.map(([n, v]) => <Chip key={n} title={`${n} · R$ ${v}`} onPress={() => { setItem(n); setPrice(String(v)); }} />)}</Chips>
      <Field label="O que é" value={item} onChange={setItem} placeholder="Ex.: tênis novo" />
      <Field label="Valor (R$)" numeric value={price} onChange={setPrice} placeholder="0,00" />
      <Card style={{ backgroundColor: C.oDeep, gap: 2 }}>
        <T style={{ fontSize: 12, color: '#C9A898' }}>Isso custa do seu trabalho</T>
        <Num size={28} color={C.o}>{p > 0 && pm > 0 ? hm((p / pm) * 60) : '—'}</Num>
        <T style={{ fontSize: 12, color: '#C9A898' }}>
          {!(p > 0) ? 'Digite um valor ou toque num exemplo' : !(perDay > 0) ? 'Configure sua renda para converter' : `Cerca de ${decimalBR(p / perDay)} dia(s) de trabalho`}
        </T>
      </Card>
      <Btn title="Registrar como gasto de hoje" kind={p > 0 ? 'primary' : 'off'} onPress={register} />
    </Sheet>
  );
}
