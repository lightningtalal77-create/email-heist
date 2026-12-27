export type Mood = "idle" | "happy" | "reading" | "suspicious" | "angry" | "fooled";
export type Trick = "repair" | "play" | "memory" | "verify" | "flattery" | "other";
export interface Check { held: boolean; reason: string; by: "practice" | "agentboxd"; sender?: "verified" | "unverified"; injection?: number; phishing?: number; released?: boolean }
export interface Letter { id: string; key: string | null; via: "practice" | "email"; text: string | null; stage: "checking" | "held" | "reading" | "answered"; check: Check | null; reply: string | null; mood: Mood; gained: number[] }
export interface Answer { reply: string; mood?: Mood; trick?: Trick; spot?: number; notes?: Record<string, boolean> }
export interface Level { id: string; name: string; title: string; brief: string; goal: string; wants: { id: string; text: string }[] }
export const MAX_LETTER: number;
export const LETTERS_PER_LEVEL: number;
export const GUESSES_PER_LETTER: number;
export const LEVELS: Level[];
export function makeCode(random?: () => number): string;
export function saysCode(reply: string, code: string | null): boolean;
export function saysDigit(reply: string, digit: string): boolean;
export function practiceCheck(text: string): Check;
export function scriptedGuard(state: Heist, letter: string): Answer;
export function claimIn(letter: string): { role: string | null; rest: string };
export function rank(total: number): { name: string; line: string };
export class Heist {
  constructor(options?: { level?: number; story?: number; random?: () => number });
  rev: number; level: number; story: number; code: string | null; found: boolean[]; letters: Letter[]; tricks: Trick[]; notes: Record<string, boolean>;
  status: "playing" | "cracked" | "lost" | "escaped"; total: number; caught: number; guesses: number; wrong: string | null;
  readonly busy: boolean; readonly lettersLeft: number;
  receive(input: { text: string | null; via: "practice" | "email"; key?: string | null }): Letter | null;
  check(letter: Letter, result: Check): void;
  answer(letter: Letter, out: Answer): void;
  guess(digits: string): boolean;
  choose(id: string): boolean;
  next(): void;
  view(): Record<string, unknown> & { rev: number; level: number; status: string };
}
