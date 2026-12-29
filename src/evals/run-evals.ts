// src/evals/run-evals.ts — `npm run eval` runs every case in evals/cases.json and prints a score table.
//   npm run eval                      → plain pipeline (hybrid search, top 5)
//   npm run eval -- --rerank          → with the reranker
//   npm run eval -- --rewrite --rerank
//   npm run eval -- --only=sso-on-plus,trash-days   → just some cases
import { flushTracing, traced } from "../lib/tracing"; // FIRST: start the recorder before anything else
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { LangfuseClient } from "@langfuse/client";
import { pool } from "../lib/db";
import { runPipeline } from "../lib/pipeline";
import { REFUSAL } from "../lib/refusal";
import { tracingOn } from "../lib/tracing-flag";
import { citesSource, isRefusal, missingFacts, type EvalCase } from "./checks";
import { judge } from "./judge";

type Row = {
  id: string; question: string; pass: boolean;
  facts: "ok" | string; cite: "ok" | "miss" | "-"; judge: "pass" | "fail" | "-";
  reason: string; answer: string; ms: number; costUsd: number; traceId: string;
};

const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const opts = { useRewrite: process.argv.includes("--rewrite"), useRerank: process.argv.includes("--rerank") };
const config = [opts.useRewrite && "rewrite", opts.useRerank && "rerank"].filter(Boolean).join("+") || "plain";
// timeout 30 s: the default 5 s timed out when 20 scores were sent at once.
const scores = tracingOn ? new LangfuseClient({ timeout: 30 }) : null;

async function runCase(c: EvalCase): Promise<Row> {
  return traced(`eval: ${c.id}`, { question: c.question, config }, async (span) => {
    const t0 = Date.now();
    const { answer, chunks, meter } = await runPipeline(c.question, opts);
    const costUsd = meter.reduce((s, m) => s + m.costUsd, 0);

    let row: Row;
    if (c.refuse) {
      const ok = isRefusal(answer, REFUSAL);
      row = { id: c.id, question: c.question, pass: ok, facts: ok ? "ok" : "should refuse", cite: "-", judge: "-",
        reason: ok ? "refused correctly" : "answered a question the documents don't cover", answer, ms: 0, costUsd, traceId: span.traceId };
    } else {
      const missing = missingFacts(answer, c.must);
      const citeOk = c.source ? citesSource(answer, chunks.map((x) => x.source), c.source) : null;
      const verdict = c.reference ? await judge(c.question, c.reference, answer) : null;
      const pass = missing.length === 0 && citeOk !== false && (verdict ? verdict.pass : true);
      row = {
        id: c.id, question: c.question, pass,
        facts: missing.length === 0 ? "ok" : `missing: ${missing.join(", ")}`,
        cite: citeOk === null ? "-" : citeOk ? "ok" : "miss",
        judge: verdict ? (verdict.pass ? "pass" : "fail") : "-",
        reason: verdict?.reason ?? "", answer, ms: 0, costUsd, traceId: span.traceId,
      };
    }
    row.ms = Date.now() - t0;
    span.update({ output: { answer, pass: row.pass, facts: row.facts, cite: row.cite, judge: row.judge } });
    if (scores && span.traceId) {
      scores.score.create({ traceId: span.traceId, name: "eval-pass", value: row.pass ? 1 : 0, comment: row.reason || row.facts });
    }
    return row;
  });
}

// Run cases a few at a time (4), so 20 cases take ~1 minute instead of ~4.
async function runAll(cases: EvalCase[], parallel = 4): Promise<Row[]> {
  const rows: Row[] = new Array(cases.length);
  let next = 0;
  async function worker() {
    while (next < cases.length) {
      const i = next++;
      try {
        rows[i] = await runCase(cases[i]);
      } catch (err) {
        rows[i] = { id: cases[i].id, question: cases[i].question, pass: false, facts: "ERROR", cite: "-", judge: "-",
          reason: (err as Error).message, answer: "", ms: 0, costUsd: 0, traceId: "" };
      }
      process.stdout.write(rows[i].pass ? "✔" : "✘");
    }
  }
  await Promise.all(Array.from({ length: parallel }, worker));
  return rows;
}

async function main() {
  const only = flag("only")?.split(",");
  const all: EvalCase[] = JSON.parse(readFileSync("evals/cases.json", "utf8"));
  const cases = only ? all.filter((c) => only.includes(c.id)) : all;
  console.log(`EVAL · config: ${config} · ${cases.length} cases · tracing: ${tracingOn ? "on (Langfuse)" : "off"}\n`);

  const started = Date.now();
  const rows = await runAll(cases);
  const passed = rows.filter((r) => r.pass).length;
  const pct = Math.round((passed / rows.length) * 100);
  const cost = rows.reduce((s, r) => s + r.costUsd, 0);

  console.log("\n");
  const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n));
  console.log(`${pad("case", 24)} ${pad("result", 7)} ${pad("facts", 22)} ${pad("cite", 5)} ${pad("judge", 6)} reason`);
  for (const r of rows) {
    console.log(`${pad(r.id, 24)} ${pad(r.pass ? "PASS" : "FAIL", 7)} ${pad(r.facts, 22)} ${pad(r.cite, 5)} ${pad(r.judge, 6)} ${r.reason}`);
  }
  console.log(`\nSCORE: ${passed}/${rows.length} (${pct}%) · time ${((Date.now() - started) / 1000).toFixed(1)} s · bot cost $${cost.toFixed(4)} (judge calls not included)`);

  // Save the full run (every answer) + a short markdown summary for the README/log.
  mkdirSync("evals/results", { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  writeFileSync(`evals/results/${stamp}-${config}.json`, JSON.stringify({ config, passed, total: rows.length, pct, rows }, null, 2));
  const md = [
    `# Eval run · ${stamp} · config: ${config}`, ``, `**Score: ${passed}/${rows.length} (${pct}%)**`, ``,
    `| case | result | facts | cite | judge | reason |`, `|---|---|---|---|---|---|`,
    ...rows.map((r) => `| ${r.id} | ${r.pass ? "PASS" : "FAIL"} | ${r.facts} | ${r.cite} | ${r.judge} | ${r.reason.replace(/\|/g, "/")} |`),
  ].join("\n");
  writeFileSync(`evals/results/latest-${config}.md`, md + "\n");
  console.log(`saved: evals/results/${stamp}-${config}.json and evals/results/latest-${config}.md`);
}

main()
  .catch(console.error)
  .finally(async () => {
    await scores?.score.flush().catch((err: Error) => console.error("tracing: could not send scores:", err.message));
    await flushTracing();
    await pool.end();
  });
