import { useState } from 'react';
import { View } from 'react-native';
import { Bar, Card, H1, H2, Label, Mut, Num, Row, Screen, Seg, T, XButton } from '@/components/ui';
import { dayStats, income } from '@/lib/calc';
import { C, F } from '@/lib/constants';
import { dateOf, DOW, hm, hmShort, keyOf, money, secOfDay } from '@/lib/format';
import { useProfile, useStore } from '@/store/AppStore';

type Period = 'dia' | 'semana' | 'mes';

function rangeKeys(period: Period, now: Date) {
  if (period === 'dia') return [keyOf(now)];
  const keys: string[] = [];
  if (period === 'semana') {
    for (let i = 6; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i); keys.push(keyOf(d)); }
    return keys;
  }
  for (let i = 1; i <= now.getDate(); i++) keys.push(keyOf(new Date(now.getFullYear(), now.getMonth(), i)));
  return keys;
}

export default function Resumo() {
  const profile = useProfile();
  const { days, now, updateDay, showToast } = useStore();
  const [per, setPer] = useState<Period>('semana');
  const date = new Date(now), todayK = keyOf(date), pm = income(profile).hourly / 60;
  const keys = rangeKeys(per, date);
  const stats = keys.map(k => ({ k, ...dayStats(profile, days, k, k === todayK ? secOfDay(date) : 86400, now, todayK) }));
  const sum = (f: 'total' | 'fixedSec' | 'extraSec' | 'totalMoney' | 'lostMin' | 'spent' | 'normal') => stats.reduce((a, s) => a + s[f], 0);
  const tot = sum('total'), fx = sum('fixedSec'), ex = sum('extraSec'), mon = sum('totalMoney'), lost = sum('lostMin'), spent = sum('spent'), normal = sum('normal');
  const max = Math.max(1, ...stats.map(s => s.total));
  const realHour = tot + lost * 60 > 0 ? mon / ((tot + lost * 60) / 3600) : 0;
  const lossBy: Record<string, number> = {};
  keys.forEach(k => (days[k]?.lost ?? []).forEach(l => { lossBy[l.cat] = (lossBy[l.cat] || 0) + l.min; }));
  const lossMax = Math.max(1, ...Object.values(lossBy));
  const exps = keys.flatMap(k => (days[k]?.exp ?? []).map(e => ({ ...e, k }))).reverse().slice(0, 8);
  const above = tot >= normal;

  const deleteExp = (k: string, id: string) => {
    const list = days[k]?.exp ?? []; const i = list.findIndex(x => x.id === id); if (i < 0) return;
    const e = list[i];
    updateDay(k, d => { d.exp = d.exp.filter(x => x.id !== id); });
    showToast('Gasto apagado', () => updateDay(k, d => { d.exp.splice(i, 0, e); }));
  };

  return (
    <Screen bottomPad={40}>
      <H1 style={{ fontSize: 24 }}>Resumo</H1>
      <Seg options={[['dia', 'Hoje'], ['semana', '7 dias'], ['mes', 'Este mês']]} value={per} onChange={setPer} />
      <Card style={{ padding: 18, gap: 4 }}>
        <Mut size={13}>Tempo produtivo</Mut>
        <Num size={38}>{hm(tot)}</Num>
        <T style={{ fontSize: 13, color: C.mut }}>vale <T style={{ fontSize: 13, color: C.g, fontFamily: F.bold }}>{money(mon)}</T>{ex ? ' · extras somaram ' + hm(ex) : ''}</T>
      </Card>
      <Card>
        <H2>{per === 'dia' ? 'Fixo e extras hoje' : 'Horas por dia'}</H2>
        {per === 'dia' ? (
          <View style={{ gap: 8 }}>
            <Row between><Mut size={13}>● Fixo</Mut><T style={{ fontFamily: F.bold, fontSize: 13 }}>{hm(fx)}</T></Row>
            <Bar parts={[{ pct: tot ? (100 * fx) / tot : 0, color: C.g }, { pct: tot ? (100 * ex) / tot : 0, color: C.b }]} />
            <Row between><Mut size={13}>● Extras</Mut><T style={{ fontFamily: F.bold, fontSize: 13 }}>{hm(ex)}</T></Row>
          </View>
        ) : (
          <View style={{ height: 150, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
            {stats.map(s => {
              const dd = dateOf(s.k);
              const lab = per === 'semana' ? (s.k === todayK ? 'Hoje' : DOW[dd.getDay()].slice(0, 3)) : dd.getDate() === 1 || dd.getDate() % 5 === 0 ? String(dd.getDate()) : '';
              return (
                <View key={s.k} accessible accessibilityLabel={`${dd.getDate()}/${dd.getMonth() + 1}: ${hm(s.total)}`} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
                  <View style={{ width: '100%', height: `${(100 * s.extraSec) / max * 0.85}%`, backgroundColor: C.b, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                  <View style={{ width: '100%', height: `${(100 * s.fixedSec) / max * 0.85}%`, minHeight: 2, backgroundColor: C.g }} />
                  <T style={{ fontSize: 10, color: C.mut, height: 14 }}>{lab}</T>
                </View>
              );
            })}
          </View>
        )}
      </Card>
      <Row style={{ alignItems: 'stretch' }}>
        <Card style={{ flex: 1, gap: 4 }}><Mut>Tempo perdido</Mut><Num color={C.o}>{hmShort(lost * 60)}</Num><Mut>deixou de gerar {money(lost * pm)}</Mut></Card>
        <Card style={{ flex: 1, gap: 4 }}><Mut>{above ? 'Acima do normal' : 'Abaixo do normal'}</Mut><Num color={above ? C.b : C.o}>{(above ? '+' : '−') + hmShort(Math.abs(tot - normal))}</Num><Mut>comparado à sua jornada</Mut></Card>
      </Row>
      <Row style={{ alignItems: 'stretch' }}>
        <Card style={{ flex: 1, gap: 4 }}><Mut>Gastos</Mut><Num>{money(spent)}</Num><Mut>= {pm > 0 ? hm((spent / pm) * 60) : '—'} de trabalho</Mut></Card>
        <Card style={{ flex: 1, gap: 4 }}><Mut>Valor real da hora</Mut><Num>{money(realHour)}</Num><Mut>contando tempo perdido</Mut></Card>
      </Row>
      {Object.keys(lossBy).length > 0 && (
        <Card>
          <H2>Onde você perdeu tempo</H2>
          {Object.entries(lossBy).sort((a, b) => b[1] - a[1]).map(([c, m]) => (
            <View key={c} style={{ gap: 4 }}>
              <Row between><T style={{ fontSize: 13 }}>{c}</T><T style={{ fontSize: 13, color: C.o }}>{hmShort(m * 60)} · {money(m * pm)}</T></Row>
              <Bar height={6} parts={[{ pct: (100 * m) / lossMax, color: C.o }]} />
            </View>
          ))}
        </Card>
      )}
      {exps.length > 0 && (
        <View style={{ gap: 8 }}>
          <Label>Gastos registrados</Label>
          {exps.map(e => (
            <Row key={e.id} style={{ backgroundColor: C.card, borderRadius: 14, paddingLeft: 14, paddingVertical: 6, gap: 8 }}>
              <View style={{ flex: 1, gap: 2 }}><T style={{ fontFamily: F.semi, fontSize: 14 }}>{e.n}</T><Mut>{money(e.v)} · {dateOf(e.k).getDate()}/{dateOf(e.k).getMonth() + 1}</Mut></View>
              <Num size={14} color={C.o}>−{pm > 0 ? hmShort((e.v / pm) * 60) : '—'}</Num>
              <XButton label="Apagar gasto" onPress={() => deleteExp(e.k, e.id)} />
            </Row>
          ))}
        </View>
      )}
      <T style={{ fontSize: 11, color: C.dim }}>O trabalho fixo é contado a partir do dia em que você começou a usar o app ({dateOf(profile.createdAt).getDate()}/{dateOf(profile.createdAt).getMonth() + 1}), de segunda a sexta, menos os dias marcados como folga.</T>
    </Screen>
  );
}
