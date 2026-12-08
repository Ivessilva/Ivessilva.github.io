import { dayStats, fixedDaySec, fixedSecUntil, income, personToday, simulate } from '../calc';
import { newProfile } from '../constants';
import { hm, hms, money, num } from '../format';
import type { Profile } from '../types';

const cltFree = (): Profile => {
  const p = newProfile();
  p.createdAt = '2026-01-01';
  p.sel = { clt: true, free: true };
  p.src.clt = { v: '4.500', inH: 8, outH: 17 };
  p.src.free = { v: '60', hw: 10 };
  return p;
};

describe('format', () => {
  test('lê valores brasileiros', () => {
    expect(num('4.500')).toBe(4500);
    expect(num('4500,50')).toBe(4500.5);
    expect(num('60')).toBe(60);
    expect(num('')).toBe(0);
  });
  test('formata dinheiro e tempo', () => {
    expect(money(1234.5)).toBe('R$ 1.234,50');
    expect(money(0.03)).toBe('R$ 0,03');
    expect(hms(8 * 3600 + 25 * 60 + 12)).toBe('08:25:12');
    expect(hm(730 * 60)).toBe('12h 10min');
  });
});

describe('jornada fixa', () => {
  test('8h às 17h desconta 1h de almoço', () => {
    expect(fixedDaySec({ inH: 8, outH: 17 })).toBe(8 * 3600);
  });
  test('jornada curta não tem almoço', () => {
    expect(fixedDaySec({ inH: 8, outH: 12 })).toBe(4 * 3600);
  });
  test('conta até agora, pausando no almoço', () => {
    const s = { inH: 8, outH: 17 };
    expect(fixedSecUntil(s, 7 * 3600)).toBe(0);
    expect(fixedSecUntil(s, 12.5 * 3600)).toBe(4 * 3600);
    expect(fixedSecUntil(s, 14 * 3600)).toBe(5 * 3600);
    expect(fixedSecUntil(s, 20 * 3600)).toBe(8 * 3600);
  });
});

describe('valor do tempo', () => {
  test('CLT R$ 4.500 + 10h de freelance a R$ 60 = R$ 32,79/h', () => {
    expect(money(income(cltFree()).hourly)).toBe('R$ 32,79');
  });
  test('tênis de R$ 399 custa 12h 10min', () => {
    const pm = income(cltFree()).hourly / 60;
    expect(hm((399 / pm) * 60)).toBe('12h 10min');
  });
  test('aposentado sem trabalho usa as horas do dia ativo', () => {
    const p = newProfile(); p.sel = { apo: true }; p.src.apo = { v: '2800' };
    expect(income(p).hourly).toBeCloseTo(2800 / 480, 5);
  });
});

describe('dia', () => {
  test('terça às 18:05 com freelance desde 17:40', () => {
    const p = cltFree();
    const now = new Date(2026, 11, 8, 18, 5, 0).getTime(); // terça
    const start = new Date(2026, 11, 8, 17, 40, 0).getTime();
    const days = { '2026-12-08': { sessions: [{ id: 's', n: 'Freelance', r: 60, start, end: null }], lost: [{ id: 'l', cat: 'Trânsito', min: 30, at: now }], exp: [], off: false } };
    const d = dayStats(p, days, '2026-12-08', 18 * 3600 + 5 * 60, now, '2026-12-08');
    expect(d.fixedSec).toBe(8 * 3600);
    expect(d.extraSec).toBe(25 * 60);
    expect(d.total - d.normal).toBe(25 * 60);
    expect(money(d.extraMoney)).toBe('R$ 25,00');
    expect(d.lostMin).toBe(30);
  });
  test('folga zera o trabalho fixo', () => {
    const p = cltFree();
    const days = { '2026-12-08': { sessions: [], lost: [], exp: [], off: true } };
    expect(dayStats(p, days, '2026-12-08', 86400, Date.now(), 'x').fixedSec).toBe(0);
  });
  test('fim de semana não conta jornada', () => {
    expect(dayStats(cltFree(), {}, '2026-12-06', 86400, Date.now(), 'x').fixedSec).toBe(0);
  });
});

describe('casa e metas', () => {
  test('pessoa PJ às 14h', () => {
    const t = personToday({ id: 'a', name: 'Ana', rel: 'Parceira', kind: 'pj', v: '8000', inH: 8, outH: 17, hw: 0 }, 14 * 3600, true);
    expect(t.sec).toBe(5 * 3600);
    expect(t.live).toBe(true);
  });
  test('simulador: meta de R$ 50/h com CLT R$ 4.500', () => {
    const sim = simulate(cltFree(), { goalHour: 50, extraHoursWeek: 10, extraRate: 60, lostWeekH: 0, recoverWeekH: 0 });
    expect(sim.hasFixed).toBe(true);
    expect(money(sim.realHour)).toBe('R$ 25,98');
    expect(sim.needRate!).toBeGreaterThan(60);
    expect(sim.projHour).toBeGreaterThan(sim.realHour);
  });
});
