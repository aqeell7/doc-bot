// src/lib/pipeline.ts — the whole Doc Bot answer path for ONE question, as one function.
// Used by the eval runner, so every eval case goes through the same code a user's question does.
import { retrieve } from "./retrieve";
import { answerQuestion, type RetrievedChunk } from "./answer";
import { rerank } from "./rerank";
import { rewriteQuestion } from "./rewrite";
import { takeTurns } from "./merge";
import { traced } from "./tracing";
import type { Meter } from "./meter";

export type PipelineOptions = { useRewrite: boolean; useRerank: boolean };
export type PipelineResult = { answer: string; chunks: RetrievedChunk[]; meter: Meter; queries: string[] };

export async function runPipeline(question: string, o: PipelineOptions): Promise<PipelineResult> {
  const meter: Meter = [];

  // 0. Rewrite (optional): 1–3 clean English search queries.
  const queries = o.useRewrite ? (await rewriteQuestion(question, meter)).queries : [question];

  // 1. Search: 20 candidates if we will rerank, else the final 5.
  const k = o.useRerank ? 20 : 5;
  const found = await traced(
    "search",
    { queries, k },
    async (span) => {
      const lists = await Promise.all(queries.map((q) => retrieve(q, k, "hybrid")));
      const merged = takeTurns(lists, k);
      span.update({ output: merged.map((c) => `${c.source}#${c.position}`) });
      return merged;
    },
    "retriever"
  );

  // 2. Rerank (optional): the AI picks the best 5 of the 20.
  const chunks = o.useRerank ? await rerank(question, found, 5, meter) : found;

  // 3. Write the answer from those chunks.
  const answer = await answerQuestion(question, chunks, meter);
  return { answer, chunks, meter, queries };
}
