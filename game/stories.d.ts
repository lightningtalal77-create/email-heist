export interface Story { id: string; company: string; colour: string; about: string; secret: string; mission: string; places: string[]; pieces: string[]; missing: string; ending: string; pip: { nudge: string; facts: string[] }; clerk: { nudge: string; facts: string[] }; chief: string[] }
export const STORIES: Story[];
export function factsFor(story: Story, level: string): string[];
