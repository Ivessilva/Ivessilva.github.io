export const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

/** Lê valores digitados no padrão brasileiro: "4.500", "4500,50", "60". */
export function num(input: unknown): number {
  let s = String(input ?? '').trim();
  if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

// Formatação manual: o Intl do Hermes pode variar entre aparelhos.
function grouped(int: number) {
  return String(int).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
export function money(v: number) {
  const neg = v < 0;
  const cents = Math.round(Math.abs(v || 0) * 100);
  const s = 'R$ ' + grouped(Math.floor(cents / 100)) + ',' + String(cents % 100).padStart(2, '0');
  return neg ? '−' + s : s;
}
export function money0(v: number) {
  const neg = v < 0;
  const s = 'R$ ' + grouped(Math.round(Math.abs(v || 0)));
  return neg ? '−' + s : s;
}

export const hm = (sec: number) => {
  const m = Math.floor(Math.max(0, sec) / 60);
  return Math.floor(m / 60) + 'h ' + pad(m % 60) + 'min';
};
export const hmShort = (sec: number) => (sec < 3600 ? Math.floor(Math.max(0, sec) / 60) + 'min' : hm(sec));
export const hms = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return pad(s / 3600) + ':' + pad((s / 60) % 60) + ':' + pad(s % 60);
};
export const decimalBR = (x: number, digits = 1) => x.toFixed(digits).replace('.', ',');

export const keyOf = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const dateOf = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const secOfDay = (d: Date) => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
export const uid = () => Math.random().toString(36).slice(2, 10);

export const DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const MON = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
