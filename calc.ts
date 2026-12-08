import { dateOf, keyOf, num } from './format';
import type { Day, Days, FixedKey, Person, Profile, Schedule } from './types';

export const WEEKS = 4.33;
const LUNCH_A = 12 * 3600;
const LUNCH_B = 13 * 3600;

const ov = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));

/** Segundos de uma jornada inteira (desconta 1h de almoço em jornadas acima de 6h). */
export function fixedDaySec(s: Schedule) {
  const a = s.inH * 3600, b = s.outH * 3600;
  return Math.max(0, b - a - (b - a > 6 * 3600 ? ov(a, b, LUNCH_A, LUNCH_B) : 0));
}

/** Segundos já trabalhados até `t` (segundos desde a meia-noite). */
export function fixedSecUntil(s: Schedule, t: number) {
  const a = s.inH * 3600, b = s.outH * 3600;
  let x = ov(a, b, 0, t);
  if (b - a > 6 * 3600) x -= ov(a, Math.min(b, t), LUNCH_A, LUNCH_B);
  return Math.max(0, x);
}

export interface FixedPart { k: FixedKey; s: Schedule; rate: number }
export interface Income { month: number; hours: number; fixed: FixedPart[]; apo: number; hourly: number; fixedMonth: number; fixedHours: number }

export function income(p: Profile): Income {
  let month = 0, hours = 0, fixedMonth = 0, fixedHours = 0;
  const fixed: FixedPart[] = [];
  for (const k of ['clt', 'pj', 'emp'] as FixedKey[]) {
    if (!p.sel[k]) continue;
    const s = p.src[k];
    const v = num(s.v);
    const h = (fixedDaySec(s) / 3600) * 5 * WEEKS;
    month += v; hours += h; fixedMonth += v; fixedHours += h;
    fixed.push({ k, s, rate: h > 0 ? v / h : 0 });
  }
  if (p.sel.free) {
    const r = num(p.src.free.v), h = (p.src.free.hw || 0) * WEEKS;
    month += r * h; hours += h;
  }
  const apo = p.sel.apo ? num(p.src.apo.v) : 0;
  month += apo;
  const hourly = hours > 0 ? month / hours : apo > 0 ? apo / (16 * 30) : 0;
  return { month, hours, fixed, apo, hourly, fixedMonth, fixedHours };
}

export const emptyDay = (): Day => ({ sessions: [], lost: [], exp: [], off: false });

export function isWeekday(k: string) {
  const d = dateOf(k).getDay();
  return d >= 1 && d <= 5;
}
export function isWorkday(k: string, days: Days) {
  return isWeekday(k) && !days[k]?.off;
}

export interface DayStats {
  fixedSec: number; fixedMoney: number; extraSec: number; extraMoney: number; normal: number;
  lostMin: number; spent: number; apoMoney: number; total: number; totalMoney: number;
}

/** Totais de um dia. `nowSec` limita o dia de hoje; `nowMs` fecha sessões em andamento. */
export function dayStats(p: Profile, days: Days, k: string, nowSec: number, nowMs: number, todayKey = keyOf(new Date(nowMs))): DayStats {
  const inc = income(p);
  const dd = days[k] ?? emptyDay();
  const t = k === todayKey ? nowSec : 86400;
  let fixedSec = 0, fixedMoney = 0, normal = 0;
  if (isWorkday(k, days) && k >= p.createdAt) {
    for (const f of inc.fixed) {
      const s = fixedSecUntil(f.s, t);
      fixedSec += s;
      fixedMoney += (s / 3600) * f.rate;
      normal += fixedDaySec(f.s);
    }
  }
  let extraSec = 0, extraMoney = 0;
  for (const s of dd.sessions) {
    const sec = Math.max(0, ((s.end ?? nowMs) - s.start) / 1000);
    extraSec += sec;
    extraMoney += (sec / 3600) * s.r;
  }
  const lostMin = dd.lost.reduce((a, l) => a + l.min, 0);
  const spent = dd.exp.reduce((a, e) => a + e.v, 0);
  return { fixedSec, fixedMoney, extraSec, extraMoney, normal, lostMin, spent, apoMoney: inc.apo / 30, total: fixedSec + extraSec, totalMoney: fixedMoney + extraMoney };
}

/** Tempo e dinheiro de hoje de outra pessoa da casa, estimados pelo que foi informado. */
export function personToday(person: Person, nowSec: number, weekday: boolean) {
  const v = num(person.v);
  if (person.kind === 'apo') return { sec: 0, money: v / 30, live: false, estimated: false };
  if (person.kind === 'sem') return { sec: 0, money: 0, live: false, estimated: false };
  if (person.kind === 'free') {
    const sec = weekday ? ((person.hw || 0) / 5) * 3600 : 0;
    return { sec, money: (sec / 3600) * v, live: false, estimated: true };
  }
  const s = { inH: person.inH ?? 8, outH: person.outH ?? 17 };
  const full = fixedDaySec(s);
  const rate = full ? v / ((full / 3600) * 5 * WEEKS) : 0;
  const sec = weekday ? fixedSecUntil(s, nowSec) : 0;
  return { sec, money: (sec / 3600) * rate, live: sec > 0 && sec < full, estimated: false };
}

export function personMonthly(person: Person) {
  const v = num(person.v);
  if (person.kind === 'free') return v * (person.hw || 0) * WEEKS;
  if (person.kind === 'sem') return 0;
  return v;
}

/** Simulador de metas. Com trabalho fixo, a base é o fixo (+ benefício) e o freelance entra como extra. */
export function simulate(p: Profile, opts: { goalHour: number; extraHoursWeek: number; extraRate: number; lostWeekH: number; recoverWeekH: number }) {
  const inc = income(p);
  const hasFixed = inc.fixed.length > 0;
  const H0 = hasFixed ? inc.fixedHours : inc.hours;
  const I = hasFixed ? inc.fixedMonth + inc.apo : inc.month;
  const L = opts.lostWeekH * WEEKS;
  const E = opts.extraHoursWeek * WEEKS;
  const Lp = Math.max(0, L - opts.recoverWeekH * WEEKS);
  const realHour = H0 + L > 0 ? I / (H0 + L) : 0;
  const baseHour = H0 > 0 ? I / H0 : 0;
  const projMonth = I + E * opts.extraRate;
  const projHour = H0 + E + Lp > 0 ? projMonth / (H0 + E + Lp) : 0;
  const needRate = E > 0 ? (opts.goalHour * (H0 + E + Lp) - I) / E : null;
  const needHoursMonth = opts.extraRate > opts.goalHour ? (opts.goalHour * (H0 + Lp) - I) / (opts.extraRate - opts.goalHour) : null;
  const noLostHour = H0 + E > 0 ? projMonth / (H0 + E) : 0;
  return { hasFixed, H0, I, realHour, baseHour, projMonth, projHour, needRate, needHoursMonth, noLostHour, dayHours: H0 > 0 ? H0 / (5 * WEEKS) : 8, monthHours: H0 > 0 ? H0 : 8 * 5 * WEEKS };
}

export function goalPerHour(p: Profile) {
  const sim = simulate(p, { goalHour: 0, extraHoursWeek: 0, extraRate: 0, lostWeekH: 0, recoverWeekH: 0 });
  const g = p.goal[p.goal.mode];
  return p.goal.mode === 'hora' ? g : p.goal.mode === 'dia' ? g / sim.dayHours : g / sim.monthHours;
}
