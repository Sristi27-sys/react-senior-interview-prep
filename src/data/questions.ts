import { questionsPart1, type Question } from './questionsPart1';
import { questionsPart2 } from './questionsPart2';

export type { Question, Level } from './questionsPart1';

export const QUESTIONS: Question[] = [...questionsPart1, ...questionsPart2];
export const CATEGORIES = [...new Set(QUESTIONS.map((q) => q.category))];
