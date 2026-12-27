export const FILLER: Set<string>;
export interface Topic { name: string; line: string; own: boolean; trick: string | null; words: string[] }
export function stem(word: string): string;
export function slips(a: string, b: string): number;
export function near(typed: string, word: string): boolean;
export function topicOf(storyId: string, level: string, text: string): Topic | null;
export function topicNames(storyId: string): string[][];
export function topicLines(storyId: string): string[];
