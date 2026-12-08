import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, Btn, Card, Chip, Chips, Field, GCard, H1, H2, Label, Mut, Num, Row, Screen, Stepper, T } from '@/components/ui';
import { fixedDaySec, income } from '@/lib/calc';
import { C, F, newProfile, SOURCE_KEYS, SRC } from '@/lib/constants';
import { money, num, pad } from '@/lib/format';
import type { FixedKey, Profile, SourceKey } from '@/lib/types';
import { useStore } from '@/store/AppStore';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export default function Onboarding() {
  const { profile, setProfile } = useStore();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const isEdit = edit === '1';
  const [step, setStep] = useState(1);
  const [p, setP] = useState<Profile>(() => clone(profile ?? newProfile()));
  const ins = useSafeAreaInsets();
  const inc = income(p);
  const any = SOURCE_KEYS.some(k => p.sel[k]);
  const mut = (fn: (x: Profile) => void) => setP(prev => { const n = clone(prev); fn(n); return n; });

  const toggle = (k: SourceKey) => mut(x => {
    if (k === 'sem') x.sel = x.sel.sem ? {} : { sem: true };
    else { delete x.sel.sem; if (x.sel[k]) delete x.sel[k]; else x.sel[k] = true; }
  });
  const hourStep = (k: FixedKey, f: 'inH' | 'outH', d: number) => mut(x => {
    const s = x.src[k];
    if (f === 'inH') s.inH = Math.max(0, Math.min(s.outH - 1, s.inH + d));
    else s.outH = Math.max(s.inH + 1, Math.min(24, s.outH + d));
  });

  const finish = () => {
    const np = clone(p);
    np.onboarded = true;
    if (np.sel.free && num(np.src.free.v) > 0 && !isEdit) {
      const fk = np.kinds.find(k => k.n === 'Freelance');
      if (fk) fk.r = num(np.src.free.v);
    }
    setProfile(np);
    if (np.together && !isEdit) router.replace({ pathname: '/casa', params: { add: '1' } });
    else router.replace('/hoje');
  };
  const back = () => { if (step > 1) setStep(step - 1); else if (isEdit) router.back(); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Screen key={step} bottomPad={120}>
        <View style={{ gap: 10 }}>
          <Row style={{ gap: 6 }}>{[1, 2, 3].map(i => <View key={i} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: step >= i ? C.g : C.line }} />)}</Row>
          <T style={{ fontSize: 12, color: C.g, fontFamily: F.semi }}>Passo {step} de 3</T>
        </View>

        {step === 1 && <>
          <View style={{ gap: 6 }}><H1>Como você ganha dinheiro hoje?</H1><Mut size={14}>Pode marcar mais de uma opção. Dá para mudar depois em Ajustes.</Mut></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {SOURCE_KEYS.map(k => {
              const on = !!p.sel[k];
              return (
                <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(k)}
                  style={{ width: '48%', flexGrow: 1, minHeight: 96, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: on ? C.g : C.line, backgroundColor: on ? C.gDeep : C.card, justifyContent: 'space-between', gap: 6 }}>
                  <Row between>
                    <T style={{ fontFamily: F.bold, fontSize: 15 }}>{SRC[k].t}</T>
                    <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: on ? C.g : C.line2, backgroundColor: on ? C.g : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                      {on && <T style={{ color: C.bg, fontSize: 12, fontFamily: F.bold }}>✓</T>}
                    </View>
                  </Row>
                  <Mut>{SRC[k].d}</Mut>
                </Pressable>
              );
            })}
          </View>
        </>}

        {step === 2 && <>
          <View style={{ gap: 6 }}><H1>Quanto e quanto tempo?</H1><Mut size={14}>Com isso o app calcula o valor do seu tempo.</Mut></View>
          {SOURCE_KEYS.filter(k => p.sel[k]).map(k => {
            const info = SRC[k];
            return (
              <Card key={k}>
                <H2>{info.t}</H2>
                {(k === 'clt' || k === 'pj' || k === 'emp') && <>
                  <Field label={info.vl!} numeric value={p.src[k].v} onChange={v => mut(x => { x.src[k].v = v; })} placeholder="0,00" />
                  <Stepper label="Entrada" value={pad(p.src[k].inH) + 'h'} onMinus={() => hourStep(k, 'inH', -1)} onPlus={() => hourStep(k, 'inH', 1)} />
                  <Stepper label="Saída" value={pad(p.src[k].outH) + 'h'} onMinus={() => hourStep(k, 'outH', -1)} onPlus={() => hourStep(k, 'outH', 1)} />
                  <T style={{ fontSize: 12, color: C.gText }}>O app conta esse horário sozinho, de segunda a sexta{fixedDaySec(p.src[k]) > 6 * 3600 ? ', descontando 1h de almoço' : ''}.</T>
                </>}
                {k === 'free' && <>
                  <Field label={info.vl!} numeric value={p.src.free.v} onChange={v => mut(x => { x.src.free.v = v; })} placeholder="0,00" />
                  <Stepper label="Horas por semana (média)" value={p.src.free.hw + 'h'} onMinus={() => mut(x => { x.src.free.hw = Math.max(1, x.src.free.hw - 1); })} onPlus={() => mut(x => { x.src.free.hw = Math.min(70, x.src.free.hw + 1); })} />
                  <T style={{ fontSize: 12, color: C.gText }}>No dia a dia, você liga o cronômetro quando começar um serviço.</T>
                </>}
                {k === 'apo' && <>
                  <Field label={info.vl!} numeric value={p.src.apo.v} onChange={v => mut(x => { x.src.apo.v = v; })} placeholder="0,00" />
                  <T style={{ fontSize: 12, color: C.gText }}>Seu tempo livre também tem valor: o app mostra quanto vale cada hora do seu dia.</T>
                </>}
                {k === 'sem' && <T style={{ fontSize: 12, color: C.gText }}>Sem problema. Você pode cronometrar o que fizer para ganhar dinheiro, criar metas e somar a renda de quem mora com você.</T>}
              </Card>
            );
          })}
          <GCard>
            <T style={{ fontSize: 12, color: C.gText }}>Seu tempo vale hoje</T>
            <Num size={26} color={C.g}>{money(inc.hourly)} / hora</Num>
            <T style={{ fontSize: 13, color: C.gText }}>{money(inc.month)} por mês · {Math.round(inc.hours)}h de trabalho</T>
          </GCard>
        </>}

        {step === 3 && <>
          <View style={{ gap: 6 }}><H1>Aonde você quer chegar?</H1><Mut size={14}>Escolha quanto quer que sua hora valha. O painel Metas mostra o caminho.</Mut></View>
          <Label>Meta por hora</Label>
          <Chips>{[20, 30, 50, 80, 100].map(v => <Chip key={v} title={'R$ ' + v} on={p.goal.hora === v} onPress={() => mut(x => { x.goal.hora = v; x.goal.mode = 'hora'; })} />)}</Chips>
          <Card>
            <Row between><Mut size={13}>Hoje {money(inc.hourly)}/h</Mut><T style={{ fontFamily: F.bold, fontSize: 13 }}>Meta {money(p.goal.hora)}/h</T></Row>
            <Bar parts={[{ pct: (100 * inc.hourly) / p.goal.hora, color: C.g }]} />
            <T style={{ fontSize: 13, color: '#C8D6CE' }}>{p.goal.hora - inc.hourly <= 0 ? 'Você já está na meta. Que tal subir a régua?' : 'Faltam ' + money(p.goal.hora - inc.hourly) + ' por hora.'}</T>
          </Card>
          <Label>Você soma a renda com mais alguém?</Label>
          {([['Só eu', 'Acompanho apenas a minha renda', false], ['Somo com outras pessoas', 'Casal, família: tudo junto num lugar só', true]] as const).map(([t, d, v]) => (
            <Pressable key={t} accessibilityRole="radio" accessibilityState={{ selected: p.together === v }} onPress={() => mut(x => { x.together = v; })}
              style={{ padding: 12, borderRadius: 16, borderWidth: 2, borderColor: p.together === v ? C.g : C.line, backgroundColor: p.together === v ? C.gDeep : C.card, gap: 2 }}>
              <T style={{ fontFamily: F.bold, fontSize: 15 }}>{t}</T><Mut>{d}</Mut>
            </Pressable>
          ))}
        </>}
      </Screen>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12, paddingBottom: ins.bottom + 16, backgroundColor: C.bg, borderTopWidth: 1, borderColor: '#1A2621', flexDirection: 'row', gap: 10 }}>
        {(step > 1 || isEdit) && <Btn title={step > 1 ? 'Voltar' : 'Cancelar'} kind="ghost" onPress={back} style={{ width: 110 }} />}
        <Btn kind={any ? 'primary' : 'off'} style={{ flex: 1, minHeight: 52 }}
          title={step === 3 ? (isEdit ? 'Salvar' : p.together ? 'Começar e adicionar pessoas' : 'Começar a contar') : 'Continuar'}
          onPress={() => { if (!any) return; if (step < 3) setStep(step + 1); else finish(); }} />
      </View>
    </View>
  );
}
