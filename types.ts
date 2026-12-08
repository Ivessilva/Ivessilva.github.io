export type SourceKey = 'clt' | 'pj' | 'free' | 'emp' | 'apo' | 'sem';
export type FixedKey = 'clt' | 'pj' | 'emp';

export interface Schedule { inH: number; outH: number }
export interface FixedSource extends Schedule { v: string }

export interface Profile {
  v: 1;
  createdAt: string; // AAAA-MM-DD
  onboarded: boolean;
  sel: Partial<Record<SourceKey, boolean>>;
  src: {
    clt: FixedSource;
    pj: FixedSource;
    emp: FixedSource;
    free: { v: string; hw: number };
    apo: { v: string };
  };
  goal: { mode: GoalMode; hora: number; dia: number; mes: number };
  together: boolean;
  clock: { style: ClockStyle; color: string; layout: 'anel' | 'barra' };
  kinds: ExtraKind[];
  people: Person[];
}

export type GoalMode = 'hora' | 'dia' | 'mes';
export type ClockStyle = 'lcd' | 'digital' | 'led' | 'classico' | 'caligrafia' | 'elegante';

export interface ExtraKind { id: string; n: string; r: number }

export interface Person {
  id: string;
  name: string;
  rel: string;
  kind: SourceKey;
  v: string;
  inH: number;
  outH: number;
  hw: number;
}

export interface Session { id: string; n: string; r: number; start: number; end: number | null }
export interface Lost { id: string; cat: string; min: number; at: number }
export interface Expense { id: string; n: string; v: number; at: number }
export interface Day { sessions: Session[]; lost: Lost[]; exp: Expense[]; off: boolean }
export type Days = Record<string, Day>;
