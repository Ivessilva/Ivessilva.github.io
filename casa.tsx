import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Bar, Btn, Card, Chip, Chips, Field, H1, H2, Label, Mut, Num, Row, Screen, Stepper, T, XButton } from '@/components/ui';
import { dayStats, income, personMonthly, personToday } from '@/lib/calc';
import { C, F, PALETTE, PEOPLE_KIND, RELATIONS, SOURCE_KEYS, SRC } from '@/lib/constants';
import { hm, keyOf, money, money0, num, pad, secOfDay, uid } from '@/lib/format';
import type { Person, SourceKey } from '@/lib/types';
import { useProfile, useStore } from '@/store/AppStore';

type Draft = Omit<Person, 'id'>;
const blank = (): Draft => ({ name: '', rel: RELATIONS[0], kind: 'clt', v: '', inH: 8, outH: 17, hw: 10 });

export default function Casa() {
  const profile = useProfile();
  const { days, now, updateProfile, showToast } = useStore();
  const { add } = useLocalSearchParams<{ add?: string }>();
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => { if (add === '1') setDraft(blank()); }, [add]);

  const date = new Date(now), nowSec = secOfDay(date), weekday = date.getDay() >= 1 && date.getDay() <= 5;
  const me = dayStats(profile, days, keyOf(date), nowSec, now);
  const inc = income(profile);

  const rows = [
    { id: 'me', name: 'Você', rel: 'você', sub: 'Seu dia no app', sec: me.total, money: me.totalMoney + me.apoMoney, right: hm(me.total), status: 'ao vivo', live: true, mine: true },
    ...profile.people.map(p => {
      const t = personToday(p, nowSec, weekday), v = num(p.v);
      const sub = p.kind === 'apo' ? `Aposentadoria · ${money(v)}/mês` : p.kind === 'sem' ? 'Sem renda no momento' : p.kind === 'free' ? `Freelance · ${money(v)}/h` : `${PEOPLE_KIND[p.kind]} · ${pad(p.inH)}h–${pad(p.outH)}h`;
      const right = p.kind === 'apo' ? '+' + money(t.money) : p.kind === 'sem' ? '—' : hm(t.sec);
      const status = p.kind === 'apo' ? 'renda fixa do dia' : p.kind === 'sem' ? '' : t.estimated ? 'média estimada' : t.live ? 'trabalhando agora' : t.sec > 0 ? 'jornada concluída' : 'fora do horário';
      return { id: p.id, name: p.name, rel: p.rel, sub, sec: t.sec, money: t.money, right, status, live: t.live, mine: false };
    }),
  ];
  const tSec = rows.reduce((a, r) => a + r.sec, 0), tMoney = rows.reduce((a, r) => a + r.money, 0);
  const month = inc.month + profile.people.reduce((a, p) => a + personMonthly(p), 0);

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim() || (draft.kind !== 'sem' && !(num(draft.v) > 0))) { showToast('Preencha o nome' + (draft.kind !== 'sem' ? ' e o valor' : '')); return; }
    const person: Person = { ...draft, id: uid(), name: draft.name.trim() };
    updateProfile(p => { p.people.push(person); });
    setDraft(null);
  };
  const remove = (id: string) => {
    const i = profile.people.findIndex(p => p.id === id); if (i < 0) return;
    const person = profile.people[i];
    updateProfile(p => { p.people = p.people.filter(x => x.id !== id); });
    showToast(`${person.name} removido(a)`, () => updateProfile(p => { p.people.splice(i, 0, person); }));
  };
  const setD = (patch: Partial<Draft>) => setDraft(d => (d ? { ...d, ...patch } : d));

  return (
    <Screen bottomPad={40}>
      <View style={{ gap: 2 }}><H1 style={{ fontSize: 24 }}>Renda da casa</H1><Mut size={13}>{rows.length} {rows.length === 1 ? 'pessoa' : 'pessoas'} · tudo somado num lugar só</Mut></View>
      <Card style={{ padding: 18, gap: 14 }}>
        <Mut size={13}>Juntos, hoje vocês já somaram</Mut>
        <Row between style={{ alignItems: 'flex-end' }}>
          <Num size={36}>{hm(tSec)}</Num>
          <View style={{ alignItems: 'flex-end', gap: 2 }}><Mut>em dinheiro</Mut><Num color={C.g}>{money(tMoney)}</Num></View>
        </Row>
        <Bar height={12} parts={rows.map((r, i) => ({ pct: tSec ? (100 * r.sec) / tSec : 0, color: PALETTE[i % PALETTE.length] }))} />
        <Row style={{ alignItems: 'stretch' }}>
          <Card style={{ flex: 1, backgroundColor: C.card2, padding: 10, gap: 2 }}><Mut>Hora média da casa</Mut><Num size={16}>{money(tSec ? tMoney / (tSec / 3600) : 0)}</Num></Card>
          <Card style={{ flex: 1, backgroundColor: C.card2, padding: 10, gap: 2 }}><Mut>Por mês, a casa gera</Mut><Num size={16}>{money0(month)}</Num></Card>
        </Row>
      </Card>

      <View style={{ gap: 8 }}>
        <Label>Pessoas</Label>
        {rows.map((r, i) => (
          <Row key={r.id} style={{ backgroundColor: C.card, borderRadius: 16, paddingLeft: 12, paddingVertical: 10, gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: PALETTE[i % PALETTE.length], alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ color: C.bg, fontFamily: F.display, fontSize: 16 }}>{(r.name || '?').charAt(0).toUpperCase()}</T>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T style={{ fontFamily: F.semi }}>{r.name} <T style={{ fontSize: 12, color: C.mut }}>· {r.rel}</T></T>
              <Mut>{r.sub}</Mut>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Num size={15}>{r.right}</Num>
              {r.status ? <T style={{ fontSize: 12, color: r.live ? C.g : C.mut }}>{r.status}</T> : null}
            </View>
            {r.mine ? <View style={{ width: 40 }} /> : <XButton label={`Remover ${r.name}`} onPress={() => remove(r.id)} />}
          </Row>
        ))}
      </View>

      {draft ? (
        <Card style={{ borderWidth: 1, borderColor: '#2E5A45' }}>
          <Row between><H2>Nova pessoa</H2><XButton label="Fechar" onPress={() => setDraft(null)} /></Row>
          <Field label="Nome" value={draft.name} onChange={v => setD({ name: v })} placeholder="Ex.: Ana" />
          <Mut>Quem é</Mut>
          <Chips>{RELATIONS.map(r => <Chip key={r} title={r} on={draft.rel === r} onPress={() => setD({ rel: r })} />)}</Chips>
          <Mut>Como ganha</Mut>
          <Chips>{SOURCE_KEYS.map(k => <Chip key={k} title={PEOPLE_KIND[k]} on={draft.kind === k} onPress={() => setD({ kind: k as SourceKey })} />)}</Chips>
          {draft.kind !== 'sem' && (
            <Field numeric label={draft.kind === 'free' ? 'Quanto cobra por hora (R$)' : draft.kind === 'apo' ? 'Benefício por mês (R$)' : 'Quanto ganha por mês (R$)'} value={draft.v} onChange={v => setD({ v })} placeholder="0,00" />
          )}
          {SRC[draft.kind].fixed && <>
            <Stepper label="Entrada" value={pad(draft.inH) + 'h'} onMinus={() => setD({ inH: Math.max(0, draft.inH - 1) })} onPlus={() => setD({ inH: Math.min(draft.outH - 1, draft.inH + 1) })} />
            <Stepper label="Saída" value={pad(draft.outH) + 'h'} onMinus={() => setD({ outH: Math.max(draft.inH + 1, draft.outH - 1) })} onPlus={() => setD({ outH: Math.min(24, draft.outH + 1) })} />
          </>}
          {draft.kind === 'free' && <Stepper label="Horas por semana" value={draft.hw + 'h'} onMinus={() => setD({ hw: Math.max(1, draft.hw - 1) })} onPlus={() => setD({ hw: Math.min(70, draft.hw + 1) })} />}
          <Btn title="Adicionar à casa" onPress={save} />
        </Card>
      ) : <Btn title="+ Adicionar pessoa" kind="dash" onPress={() => setDraft(blank())} style={{ minHeight: 52, borderColor: '#2E5A45' }} />}

      <T style={{ fontSize: 11, color: C.dim }}>O tempo das outras pessoas é estimado pelo horário que você informar; freelance usa a média de horas por semana.</T>
    </Screen>
  );
}
