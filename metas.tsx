import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bar, Card, Chip, GCard, H1, H2, Label, Mut, Num, Row, Screen, Seg, Stepper, T } from '@/components/ui';
import { goalPerHour, income, simulate, WEEKS } from '@/lib/calc';
import { C, F } from '@/lib/constants';
import { decimalBR, keyOf, money, money0, num } from '@/lib/format';
import type { GoalMode } from '@/lib/types';
import { useProfile, useStore } from '@/store/AppStore';

const CFG: Record<GoalMode, { st: number; ch: number[]; w: string }> = {
  hora: { st: 5, ch: [20, 30, 50, 100], w: 'por hora' },
  dia: { st: 50, ch: [200, 300, 500, 800], w: 'por dia' },
  mes: { st: 500, ch: [5000, 8000, 10000, 15000], w: 'por mês' },
};

export default function Metas() {
  const profile = useProfile();
  const { days, now, updateProfile } = useStore();
  const inc = income(profile);
  const mode = profile.goal.mode, g = profile.goal[mode], cfg = CFG[mode];
  const goalHour = goalPerHour(profile);

  // Tempo perdido: média semanal dos últimos 14 dias
  let lostMin = 0;
  for (let i = 0; i < 14; i++) { const d = new Date(now); d.setDate(d.getDate() - i); lostMin += (days[keyOf(d)]?.lost ?? []).reduce((a, l) => a + l.min, 0); }
  const lostWeekH = Math.round((lostMin / 60 / 2) * 10) / 10;

  const freeRate = profile.sel.free ? num(profile.src.free.v) : 0;
  const [eh, setEh] = useState(inc.fixed.length && profile.sel.free ? profile.src.free.hw || 10 : 10);
  const [er, setEr] = useState(Math.max(5, Math.round((freeRate || profile.kinds[0]?.r || 60) / 5) * 5));
  const [rc, setRc] = useState(0);
  const recover = Math.min(rc, Math.ceil(lostWeekH));

  const sim = simulate(profile, { goalHour, extraHoursWeek: eh, extraRate: er, lostWeekH, recoverWeekH: recover });
  const projPct = goalHour ? Math.round((100 * sim.projHour) / goalHour) : 0;
  const nowPct = goalHour ? Math.round((100 * sim.realHour) / goalHour) : 0;

  const plan: [string, string][] = [];
  if (sim.needRate !== null) plan.push(['Cobrar o suficiente pelo extra', sim.needRate <= er ? `Com ${eh}h extras por semana a ${money0(er)}/h, você bate a meta.` : `Fazendo ${eh}h extras por semana, cobre pelo menos ${money0(Math.ceil(sim.needRate))} por hora.`]);
  if (sim.needHoursMonth !== null) {
    const wk = Math.ceil(sim.needHoursMonth / WEEKS);
    plan.push(['Quantas horas extras fazer', sim.needHoursMonth <= 0 ? 'Sua hora já está na meta, mesmo sem horas extras.'
      : wk > 30 ? `Cobrando ${money0(er)}/h, seriam ${wk}h extras por semana: pesado demais. Combine algumas horas a mais com um valor maior por hora.`
      : `Cobrando ${money0(er)}/h, faça cerca de ${wk}h extras por semana (${decimalBR(sim.needHoursMonth / 22)}h por dia útil).`]);
  } else plan.push(['Valorize sua hora extra', `Cobrando ${money0(er)}/h, você não passa da meta de ${money(goalHour)}/h. Suba o valor do seu serviço.`]);
  if (lostWeekH > 0) plan.push(['Cortar o tempo perdido', `Você perdeu em média ${decimalBR(lostWeekH)}h por semana. Zerar isso leva sua hora para ${money(sim.noLostHour)}, sem trabalhar a mais.`]);
  plan.push(['Meta do dia', `Para bater a meta, cada dia de ${decimalBR(sim.dayHours)}h precisa gerar ${money(goalHour * sim.dayHours)}. A tela Hoje mostra esse avanço ao vivo.`]);

  const setGoal = (v: number) => updateProfile(p => { p.goal[p.goal.mode] = Math.max(cfg.st, v); });

  return (
    <Screen bottomPad={40}>
      <View style={{ gap: 2 }}><H1 style={{ fontSize: 24 }}>Metas</H1><Mut size={13}>Defina quanto quer que seu tempo valha e veja o caminho.</Mut></View>
      <Seg options={[['hora', 'Por hora'], ['dia', 'Por dia'], ['mes', 'Por mês']]} value={mode} onChange={v => updateProfile(p => { p.goal.mode = v; })} />

      <GCard style={{ padding: 18, gap: 14 }}>
        <T style={{ fontSize: 13, color: C.gText }}>Minha meta {cfg.w}</T>
        <Row between>
          <Pressable accessibilityRole="button" accessibilityLabel="Diminuir meta" onPress={() => setGoal(g - cfg.st)} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#1A3A2B', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 22 }}>−</T></Pressable>
          <Num size={40} color={C.g}>{money0(g)}</Num>
          <Pressable accessibilityRole="button" accessibilityLabel="Aumentar meta" onPress={() => setGoal(g + cfg.st)} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#1A3A2B', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 22 }}>+</T></Pressable>
        </Row>
        <Row style={{ gap: 6, flexWrap: 'wrap' }}>{cfg.ch.map(c => <Chip key={c} title={c >= 1000 ? c / 1000 + ' mil' : 'R$' + c} on={c === g} onPress={() => setGoal(c)} />)}</Row>
        <T style={{ fontSize: 12, color: C.gText, textAlign: 'center' }}>{money(goalHour)}/h = {money0(goalHour * sim.dayHours)}/dia = {money0(goalHour * sim.monthHours)}/mês</T>
      </GCard>

      <Card>
        <Row between><T style={{ fontFamily: F.bold, fontSize: 14 }}>{sim.hasFixed ? 'Seu trabalho fixo vale' : 'Sua hora vale hoje'}</T><Num>{money(sim.realHour)}</Num></Row>
        <Bar parts={[{ pct: nowPct, color: C.mut }]} />
        <Mut>{lostWeekH > 0 ? `Seriam ${money(sim.baseHour)}/h, mas ${decimalBR(lostWeekH)}h perdidas por semana derrubam o valor real. ` : ''}Você está em {nowPct}% da meta.</Mut>
      </Card>

      <Card>
        <H2>Simule o caminho</H2>
        <Stepper label="Horas extras por semana" hint="freelance, bico, serviço" value={eh + 'h'} width={60} onMinus={() => setEh(Math.max(0, eh - 1))} onPlus={() => setEh(Math.min(40, eh + 1))} />
        <Stepper label="Valor da hora extra" hint="quanto você cobra" value={'R$' + er} width={60} onMinus={() => setEr(Math.max(5, er - 5))} onPlus={() => setEr(Math.min(500, er + 5))} />
        {lostWeekH > 0 && <Stepper label="Tempo perdido a cortar" hint={`por semana, de ${decimalBR(lostWeekH)}h`} value={recover + 'h'} width={60} onMinus={() => setRc(Math.max(0, recover - 1))} onPlus={() => setRc(Math.min(Math.ceil(lostWeekH), recover + 1))} />}
        <Card style={{ backgroundColor: '#0F1713', gap: 8 }}>
          <Row between><Mut size={13}>Sua hora passaria a valer</Mut><Num size={24} color={projPct >= 100 ? C.g : C.b}>{money(sim.projHour)}</Num></Row>
          <Bar height={10} parts={[{ pct: projPct, color: projPct >= 100 ? C.g : C.b }]} />
          <Row between><Mut>{projPct}% da meta</Mut><Mut>{money0(sim.projMonth)} por mês</Mut></Row>
        </Card>
      </Card>

      <View style={{ gap: 10 }}>
        <Label>O que fazer para chegar lá</Label>
        {plan.map(([t, x], i) => (
          <Card key={t} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#1A3A2B', alignItems: 'center', justifyContent: 'center' }}><T style={{ color: C.g, fontFamily: F.display, fontSize: 14 }}>{i + 1}</T></View>
            <View style={{ flex: 1, gap: 3 }}><T style={{ fontFamily: F.bold, fontSize: 14 }}>{t}</T><Mut size={13}>{x}</Mut></View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
