// src/evals/judge.ts — the AI judge (LLM-as-judge).
// Used where code can't decide: is the answer CORRECT in meaning, compared with a person-written reference?
import { llm, MODEL } from "../lib/openai";

const JUDGE_PROMPT = `You grade answers from a customer-support bot against a reference answer written by a person.
Decide if the BOT ANSWER is correct for the QUESTION.
Rules:
- PASS if the bot answer gives the key facts of the reference and says nothing that contradicts it.
- Extra correct detail is fine. Different wording or language is fine.
- FAIL if a key fact is missing, a number is wrong, or the answer contradicts the reference.
- FAIL if the bot refuses ("I don't know") when the reference has an answer.
Return JSON only: {"pass": true or false, "reason": "one short sentence"}`;

export type Verdict = { pass: boolean; reason: string };

export async function judge(question: string, reference: string, answer: string): Promise<Verdict> {
  const res = await llm("judge").chat.completions.create({
    model: MODEL,
    reasoning_effort: "low",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: JUDGE_PROMPT },
      { role: "user", content: `QUESTION:\n${question}\n\nREFERENCE ANSWER:\n${reference}\n\nBOT ANSWER:\n${answer}` },
    ],
  });
  try {
    const data = JSON.parse(res.choices[0]?.message?.content ?? "");
    return { pass: data.pass === true, reason: String(data.reason ?? "") };
  } catch {
    return { pass: false, reason: "judge returned broken JSON" };
  }
}
