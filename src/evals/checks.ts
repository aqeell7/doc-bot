// src/evals/checks.ts — the CODE checks. Free, fast, and the same result every time.
// No imports from the bot, no API: safe to test by hand (scratch/eval-checks-drill.ts).

export type EvalCase = {
  id: string;
  question: string;
  must?: string[][];   // every inner list = one fact; ANY of its spellings counts
  source?: string;     // the answer must cite at least one chunk from this file
  refuse?: boolean;    // the right answer is the refusal sentence
  reference?: string;  // a correct answer, written by a person, for the AI judge
};

// Facts: every group must appear (any spelling, any case). Returns the groups that are missing.
export function missingFacts(answer: string, must: string[][] = []): string[] {
  const a = answer.toLowerCase();
  return must.filter((group) => !group.some((s) => a.includes(s.toLowerCase()))).map((g) => g[0]);
}

// Refusal: the bot must say the exact refusal sentence (it may add nothing else of substance).
export function isRefusal(answer: string, refusal: string): boolean {
  return answer.trim().toLowerCase().includes(refusal.toLowerCase());
}

// Citations: which [n] numbers appear in the answer (only real ones: 1..chunkCount).
export function citedNumbers(answer: string, chunkCount: number): number[] {
  const nums = [...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  return [...new Set(nums)].filter((n) => n >= 1 && n <= chunkCount);
}

// Source check: at least one cited chunk comes from the expected file.
export function citesSource(answer: string, chunkSources: string[], expected: string): boolean {
  return citedNumbers(answer, chunkSources.length).some((n) => chunkSources[n - 1] === expected);
}
