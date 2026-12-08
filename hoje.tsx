import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Hero } from '@/components/Clock';
import { PriceSheet, StylePicker } from '@/components/Sheets';
import { Bar, Btn, Card, Chip, Chips, GCard, H1, Label, Mut, Num, Row, Screen, T, XButton } from '@/components/ui';
import { dayStats, fixedDaySec, fixedSecUntil, income, isWorkday } from '@/lib/calc';
import { C, F, LOSS, SRC } from '@/lib/constants';
import { DOW, hm, hmShort, hms, keyOf, MON, money, pad, secOfDay, uid } from '@/lib/format';
import { useProfile, useStore } from '@/store/AppStore';

const clockOf = (ms: number) => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

export default function Hoje() {
  const profile = useProfile();
  const { days, now, updateDay, showToast } = useStore();
  const [heroMoney, setHeroMoney] = useState(false);
  const [picker, setPicker] = useState(false);
  const [lossCat, setLossCat] = useState(LOSS[0]);
  const [sheet, setSheet] = useState<'style' | 'price' | null>(null);

  const date = new Date(now), k = keyOf(date), nowSec = secOfDay(date);
  const dd = days[k] ?? { sessions: [], lost: [], exp: [], off: false };
  const d = dayStats(profile, days, k, nowSec, now, k);
  const inc = income(profile), pm = inc.hourly / 60;
  const weekday = date.getDay() >= 1 && date.getDay() <= 5;
  const running = dd.sessions.some(s => !s.end);

  const startSession = (kindId: string) => {
    const kd = profile.kinds.find(x => x.id === kindId); if (!kd) return;
    const t = Date.now();
    updateDay(k, x => { x.sessions.forEach(s => { if (!s.end) s.end = t; }); x.sessions.push({ id: uid(), n: kd.n, r: kd.r, start: t, end: null }); });
    setPicker(false);
  };
  const stopSession = (id: string) => {
    const s = dd.sessions.find(x => x.id === id); if (!s) return;
    const t = Date.now();
    updateDay(k, x => { const y = x.sessions.find(z => z.id === id); if (y) y.end = t; });
    showToast(`${s.n}: ${hm((t - s.start) / 1000)} somados ao seu dia`);
  };
  const deleteSession = (id: string) => {
    const i = dd.sessions.findIndex(x => x.id === id); if (i < 0) return;
    const s = dd.sessions[i];
    updateDay(k, x => { x.sessions = x.sessions.filter(z => z.id !== id); });
    showToast('Atividade apagada', () => updateDay(k, x => { x.sessions.splice(i, 0, s); }));
  };
  const addLost = (min: number) => {
    const l = { id: uid(), cat: lossCat, min, at: Date.now() };
    updateDay(k, x => { x.lost.push(l); });
    showToast(`${hmShort(min * 60)} em ${l.cat} (−${money(min * pm)})`, () => updateDay(k, x => { x.lost = x.lost.filter(z => z.id !== l.id); }));
  };
  const deleteLost = (id: string) => {
    const i = dd.lost.findIndex(x => x.id === id); if (i < 0) return;
    const l = dd.lost[i];
    updateDay(k, x => { x.lost = x.lost.filter(z => z.id !== id); });
    showToast('Registro apagado', () => updateDay(k, x => { x.lost.splice(i, 0, l); }));
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={40}>
        <Row between style={{ alignItems: 'flex-start' }}>
          <View style={{ gap: 2 }}>
            <T style={{ fontSize: 12, fontFamily: F.display, color: C.mut }}>Time i<T style={{ fontSize: 12, fontFamily: F.display, color: C.g }}>$</T> Money</T>
            <H1 style={{ fontSize: 24 }}>Hoje</H1>
            <Mut size={13}>{DOW[date.getDay()]}, {date.getDate()} de {MON[date.getMonth()]}</Mut>
          </View>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: '#17241D' }}>
            <T style={{ fontSize: 12, fontFamily: F.semi, color: running || (d.fixedSec > 0 && d.fixedSec < d.normal) ? C.g : C.mut }}>● {running ? 'Contando' : 'Ao vivo'}</T>
          </View>
        </Row>

        <Hero profile={profile} d={d} heroMoney={heroMoney} onStyle={() => setSheet('style')} />

        <Row style={{ alignItems: 'stretch' }}>
          <Pressable accessibilityRole="button" onPress={() => setHeroMoney(!heroMoney)} style={{ flex: 1 }}>
            <GCard style={{ flex: 1 }}>
              <T style={{ fontSize: 12, color: C.gText }}>{heroMoney ? 'Em tempo, isso é' : 'Em dinheiro, isso vale'}</T>
              <Num color={C.g}>{heroMoney ? hm(d.total) : money(d.totalMoney + d.apoMoney)}</Num>
              <T style={{ fontSize: 12, color: C.gText }}>{heroMoney ? 'Toque para voltar' : 'Toque para ver no contador'}</T>
            </GCard>
          </Pressable>
          <Card style={{ flex: 1, gap: 4 }}>
            <Mut>Seu minuto vale</Mut>
            <Num>{pm > 0 ? money(pm) : '—'}</Num>
            <Mut>{pm > 0 ? money(inc.hourly) + ' por hora' : 'Configure sua renda'}</Mut>
          </Card>
        </Row>

        <View style={{ gap: 10 }}>
          <Label>Atividades de hoje</Label>
          {inc.fixed.map(f => {
            const sec = fixedSecUntil(f.s, nowSec), full = fixedDaySec(f.s), wd = isWorkday(k, days), shown = wd ? sec : 0;
            const status = !weekday ? 'Fim de semana' : dd.off ? 'Folga hoje' : sec >= full ? 'Concluído' : sec === 0 ? `Começa às ${pad(f.s.inH)}h` : 'Em andamento';
            return (
              <Card key={f.k}>
                <Row between style={{ alignItems: 'flex-start' }}>
                  <View style={{ gap: 2 }}><T style={{ fontFamily: F.bold }}>Trabalho {SRC[f.k].t}</T><Mut>{pad(f.s.inH)}h às {pad(f.s.outH)}h · automático</Mut></View>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: '#17241D' }}><T style={{ fontSize: 11, fontFamily: F.semi, color: C.g }}>{status}</T></View>
                </Row>
                <Bar parts={[{ pct: full ? (100 * shown) / full : 0, color: C.g }]} />
                <Row between><Num size={14}>{hm(shown)}</Num><Mut size={13}>+{money((shown / 3600) * f.rate)}</Mut></Row>
                {weekday && <View style={{ alignSelf: 'flex-start' }}><Chip title={dd.off ? 'Desfazer folga' : 'Hoje não trabalhei (folga/feriado)'} onPress={() => updateDay(k, x => { x.off = !x.off; })} /></View>}
              </Card>
            );
          })}

          {dd.sessions.map(s => {
            const on = !s.end, sec = ((s.end ?? now) - s.start) / 1000;
            return (
              <Card key={s.id} style={{ borderWidth: 1, borderColor: on ? C.bLine : 'transparent' }}>
                <Row between style={{ alignItems: 'flex-start' }}>
                  <View style={{ gap: 2, flex: 1 }}>
                    <T style={{ fontFamily: F.bold }}>{s.n}</T>
                    <Mut>{on ? `Começou às ${clockOf(s.start)}` : `${clockOf(s.start)} – ${clockOf(s.end!)}`} · {money(s.r)}/h</Mut>
                  </View>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: C.bDeep }}><T style={{ fontSize: 11, fontFamily: F.semi, color: C.b }}>{on ? 'Contando agora' : 'Concluído'}</T></View>
                </Row>
                <Row between>
                  <View style={{ gap: 2 }}><Num>{hms(sec)}</Num><Mut>+{money((sec / 3600) * s.r)}</Mut></View>
                  {on ? <Btn title="Parar" kind="blue" onPress={() => stopSession(s.id)} /> : <XButton label="Apagar atividade" onPress={() => deleteSession(s.id)} />}
                </Row>
              </Card>
            );
          })}

          {picker ? (
            <Card style={{ backgroundColor: '#121A26', borderWidth: 1, borderColor: C.bLine }}>
              <Row between><T style={{ fontFamily: F.bold, fontSize: 14 }}>O que você vai fazer agora?</T><XButton label="Fechar" onPress={() => setPicker(false)} /></Row>
              {profile.kinds.map(kd => (
                <Btn key={kd.id} kind="ghost" label={`Começar ${kd.n}`} onPress={() => startSession(kd.id)} style={{ backgroundColor: C.bDeep, borderColor: C.bLine }}>
                  <Row between style={{ width: '100%' }}><T style={{ fontFamily: F.semi }}>{kd.n}</T><T style={{ color: C.b }}>{money(kd.r)}/h ▸</T></Row>
                </Btn>
              ))}
              <T style={{ fontSize: 12, color: '#8C9CB3' }}>O cronômetro começa ao tocar e soma ao seu dia. Valores e tipos ficam em Ajustes.</T>
            </Card>
          ) : <Btn title="+ Começar atividade extra" kind="dash" onPress={() => setPicker(true)} style={{ minHeight: 52 }} />}
          {!inc.fixed.length && !dd.sessions.length && <Mut>Sem trabalho fixo configurado: o contador soma as atividades que você cronometrar.</Mut>}
        </View>

        <View style={{ gap: 10 }}>
          <Row between><Label>Tempo perdido hoje</Label><T style={{ fontSize: 13, color: C.o }}>{hmShort(d.lostMin * 60)} · −{money(d.lostMin * pm)}</T></Row>
          <Chips>{LOSS.map(c => <Chip key={c} tone="o" title={c} on={lossCat === c} onPress={() => setLossCat(c)} />)}</Chips>
          <Row style={{ gap: 8 }}>
            {[15, 30, 60].map(m => <Btn key={m} kind="warn" title={m === 60 ? '+1 hora' : `+${m} min`} onPress={() => addLost(m)} style={{ flex: 1 }} />)}
          </Row>
          {dd.lost.slice().reverse().map(l => (
            <Row key={l.id} style={{ backgroundColor: C.card, borderRadius: 14, paddingLeft: 14, paddingVertical: 6, gap: 8 }}>
              <View style={{ flex: 1, gap: 2 }}><T style={{ fontFamily: F.semi, fontSize: 14 }}>{l.cat}</T><Mut>{hmShort(l.min * 60)} perdidos</Mut></View>
              <Num size={14} color={C.o}>−{money(l.min * pm)}</Num>
              <XButton label="Apagar registro" onPress={() => deleteLost(l.id)} />
            </Row>
          ))}
        </View>

        <Pressable accessibilityRole="button" onPress={() => setSheet('price')}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 2, flex: 1 }}><T style={{ fontFamily: F.bold, fontSize: 14 }}>Quanto custa em tempo?</T><Mut>Converta um preço em horas de trabalho{d.spent ? ' · hoje: ' + money(d.spent) : ''}</Mut></View>
            <T style={{ color: C.g, fontSize: 20 }}>▸</T>
          </Card>
        </Pressable>
      </Screen>
      <StylePicker visible={sheet === 'style'} onClose={() => setSheet(null)} />
      <PriceSheet visible={sheet === 'price'} onClose={() => setSheet(null)} />
    </View>
  );
}
