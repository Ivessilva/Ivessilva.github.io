import type { ClockStyle, Profile, SourceKey } from './types';
import { keyOf } from './format';

export const C = {
  bg: '#0B110E', panel: '#111A15', card: '#141C18', card2: '#1A2420', line: '#22302A', line2: '#2C3D35',
  ink: '#EAF2ED', mut: '#9AAFA3', dim: '#7F948A', g: '#3DDC97', b: '#8AB4FF', o: '#FF9F6B',
  gDeep: '#12261C', gLine: '#1F4A36', gText: '#9FD8BD', bDeep: '#18223A', bLine: '#2A3E5C', oDeep: '#1E1612', oLine: '#4A3326',
};

export const F = {
  body: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold', displaySemi: 'SpaceGrotesk_600SemiBold',
  mono: 'ShareTechMono_400Regular', led: 'VT323_400Regular', script: 'DancingScript_600SemiBold', serif: 'PlayfairDisplay_600SemiBold',
};

export const SRC: Record<SourceKey, { t: string; d: string; fixed?: boolean; vl?: string }> = {
  clt: { t: 'CLT', d: 'Carteira assinada, salário fixo', fixed: true, vl: 'Salário líquido por mês (R$)' },
  pj: { t: 'PJ', d: 'Contrato com empresa, emite nota', fixed: true, vl: 'Valor do contrato por mês (R$)' },
  free: { t: 'Freelance', d: 'Autônomo, cobra por hora ou serviço', vl: 'Quanto você cobra por hora (R$)' },
  emp: { t: 'Negócio próprio', d: 'Empresário, MEI, loja, comércio', fixed: true, vl: 'Retirada média por mês (R$)' },
  apo: { t: 'Aposentado', d: 'Aposentadoria, pensão ou benefício', vl: 'Valor do benefício por mês (R$)' },
  sem: { t: 'Sem renda agora', d: 'Estudante, do lar ou entre empregos' },
};
export const SOURCE_KEYS = Object.keys(SRC) as SourceKey[];
export const PEOPLE_KIND: Record<SourceKey, string> = { clt: 'CLT', pj: 'PJ', free: 'Freelance', emp: 'Negócio próprio', apo: 'Aposentado', sem: 'Sem renda' };
export const RELATIONS = ['Parceiro(a)', 'Filho(a)', 'Pai / Mãe', 'Outro'];
export const LOSS = ['Redes sociais', 'Trânsito', 'Procrastinação', 'Pausa longa', 'Outro'];
export const PALETTE = ['#3DDC97', '#8AB4FF', '#F5C451', '#E3A6FF', '#FF9F6B', '#7FE0E0'];
export const COLORS: [string, string][] = [['#3DDC97', 'Verde'], ['#8AB4FF', 'Azul'], ['#F5C451', 'Âmbar'], ['#EAF2ED', 'Branco']];
export const PRESETS: [string, number][] = [['Café', 7], ['Almoço', 35], ['Delivery', 55], ['Uber', 22], ['Tênis', 399]];

export const STYLES: Record<ClockStyle, { n: string; d: string; font: string; size: number; spacing: number; glow?: boolean }> = {
  lcd: { n: 'LCD clássico', d: 'Padrão · relógio digital de 7 segmentos', font: F.mono, size: 50, spacing: 1 },
  digital: { n: 'Digital', d: 'Dígitos em quadradinhos', font: F.mono, size: 50, spacing: 1 },
  led: { n: 'Painel LED', d: 'Visor luminoso', font: F.led, size: 72, spacing: 2, glow: true },
  classico: { n: 'Clássico', d: 'Números limpos e arredondados', font: F.display, size: 54, spacing: -1.5 },
  caligrafia: { n: 'Caligrafia', d: 'Escrito à mão', font: F.script, size: 62, spacing: 0 },
  elegante: { n: 'Elegante', d: 'Serifado, relógio de parede', font: F.serif, size: 54, spacing: 0 },
};

export const newProfile = (): Profile => ({
  v: 1, createdAt: keyOf(new Date()), onboarded: false,
  sel: { clt: true },
  src: { clt: { v: '', inH: 8, outH: 17 }, pj: { v: '', inH: 9, outH: 18 }, emp: { v: '', inH: 8, outH: 18 }, free: { v: '', hw: 10 }, apo: { v: '' } },
  goal: { mode: 'hora', hora: 50, dia: 400, mes: 8000 }, together: false,
  clock: { style: 'lcd', color: '#3DDC97', layout: 'anel' },
  kinds: [{ id: 'k1', n: 'Freelance', r: 60 }, { id: 'k2', n: 'Serviço extra', r: 45 }, { id: 'k3', n: 'Bico / entrega', r: 30 }],
  people: [],
});
