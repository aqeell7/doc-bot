# Doc Bot

A document Q&A bot (RAG) built from scratch in TypeScript. Ask a question in plain English and it answers **only from your documents**, cites the exact passages it used, and says *"I don't know based on the documents."* when they don't cover it.

The sample docs are the help pages of **Nimbus Notes**, a made-up note-taking app (one Markdown handbook + one PDF admin guide).

> ### Highlights
> - **Evals:** 20 test questions scored by code checks + an AI judge against reference answers. **85% plain, 90% with re-ranking**, with every failure explained. [See the evals](#evals-testing-the-answers)
> - **Tracing with Langfuse:** each question becomes a trace showing every step (rewrite, search, re-rank, answer, judge) with its input, output, tokens, cost and time. Eval results are attached as scores. [See tracing](#tracing-with-langfuse)
> - **Hybrid RAG from scratch:** pgvector + Postgres full-text search, citations down to file and page, honest refusals, streaming UI, semantic cache.

## What it does

- **Hybrid search:** meaning search (pgvector embeddings) + keyword search (Postgres full-text), merged by rank
- **Answers with citations:** every fact is tagged `[1]`, `[2]`… and the sources panel shows which file, page and chunk each one came from
- **Refuses honestly** when the documents don't contain the answer, with no model call at all when nothing is found
- **Streams** the answer into a Next.js chat UI
- **Semantic cache:** an exact repeat of a question is answered in about a second, skipping search and the model
- **CLI extras:** query rewriting, LLM re-ranking, and a per-stage time/token/cost bill
- **Evals:** `npm run eval` scores the bot on 20 test questions with code checks + an AI judge (85% plain, 90% with re-ranking)
- **Tracing:** every question is recorded in [Langfuse](https://langfuse.com): each step's input, output, tokens, cost and time

## Architecture

```mermaid
flowchart LR
  subgraph INGEST["npm run ingest (once per document change)"]
    D["data/docs<br/>.md and .pdf files"] --> P["parse<br/>PDF split per page"]
    P --> C["chunk<br/>500 chars, 100 overlap"]
    C --> E["embed<br/>text-embedding-3-small"]
  end

  E --> DB[("Neon Postgres + pgvector<br/>chunks table: text, embedding,<br/>file, page, word index")]

  subgraph ASK["Chat: POST /api/chat"]
    Q["Question"] --> G["Input guards<br/>empty, too long, not JSON"]
    G --> K{"Semantic cache<br/>score at least 0.95?"}
    K -- "hit" --> A2["Saved answer + sources"]
    K -- "miss" --> H["Hybrid search<br/>vector + keyword, merged by rank"]
    H --> W["Writer<br/>gpt-6-luna, cites passages"]
    W --> S["Streamed to browser<br/>clickable citations"]
    W --> SC["Save answer to cache"]
  end

  DB --> H
  DB --- K
```

| Box | File | What it does |
|---|---|---|
| parse | `src/lib/parse.ts` | Markdown as-is; PDFs split into pages so citations can say "page 3" |
| chunk | `src/lib/chunk.ts` | 500-character pieces; each repeats the last 100 characters of the one before, so facts aren't cut in half |
| embed | `src/lib/embed.ts` | turns text into 1536-number "meaning addresses" |
| hybrid search | `src/lib/retrieve.ts`, `src/lib/merge.ts` | runs both searches, merges them by rank (reciprocal rank fusion) |
| writer | `src/lib/answer.ts` | strict prompt: only use the passages, cite `[n]`, refuse if nothing fits |
| cache | `src/lib/cache.ts`, `src/lib/cache-check.ts` | reuses an answer when a new question is almost identical to a saved one |
| chat route | `src/app/api/chat/route.ts` | guards → cache → search → streamed answer |
| UI | `src/app/page.tsx` | chat box, streaming reader, citation buttons, sources panel |

The CLI (`npm run ask`) adds two optional steps between the question and the writer: **rewrite** (turn the question into clean English search queries) and **re-rank** (search keeps 20 candidates, an LLM picks the best 5).

## Tech stack

TypeScript · Next.js 16 · Node.js · PostgreSQL on Neon with pgvector · OpenAI SDK (`gpt-6-luna`, `text-embedding-3-small`) · Langfuse (tracing, built on OpenTelemetry) · unpdf

## Quick start

**You need:** Node.js 20 or newer, an [OpenAI API key](https://platform.openai.com/api-keys), and a Postgres database that supports pgvector. A free [Neon](https://neon.tech) project works.

**1. Clone and install**
```bash
git clone https://github.com/aqeell7/doc-bot.git
cd doc-bot
npm install
```

**2. Add your two secrets**
```bash
cp .env.example .env
```
(Windows cmd: `copy .env.example .env`)

Open `.env` and fill in:
- `OPENAI_API_KEY`: your OpenAI key
- `DATABASE_URL`: your Postgres connection string (in Neon: your project → **Connect** → copy the connection string)

Optional, for tracing: `LANGFUSE_SECRET_KEY`, `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_BASE_URL` from your Langfuse project (**Settings → API keys**). Leave them empty and the bot works the same with tracing off.

Never commit `.env`; it is already in `.gitignore`.

**3. Create the database tables**
```bash
npm run setup-db
```
Expected: `Database ready: ...`. This turns on pgvector and creates the tables from `src/db/schema.sql`. It is safe to run again.

**4. Ingest the documents**
```bash
npm run ingest
```
Expected (with the sample docs): `TOTAL: 21 chunks, ...` (22 on Windows, where line endings add characters) and a cost of a tiny fraction of a cent.

**5. Ask from the terminal**
```bash
npm run ask -- "How long do I have to ask for a refund?"
```
You should see an answer with `[n]` citations, the sources, and a stage-by-stage time/cost bill.

**6. Open the chat UI**
```bash
npm run dev
```
Go to http://localhost:3000 and ask a question. Try *"What is the capital of France?"* to see an honest refusal.

## Evals: testing the answers

An eval is an exam for the bot: fixed questions, written-down correct answers, and a score you can compare after every change.

```bash
npm run eval                  # plain pipeline (what the web chat uses)
npm run eval -- --rerank      # with LLM re-ranking
npm run eval -- --only=sso-on-plus,trash-days
```

[`evals/cases.json`](evals/cases.json) holds 20 cases, taken from the bot's real failure log plus the handbook and PDF: refund rules, plan limits, a Hindi question, a misspelled question, PDF-only facts, a price that needs arithmetic, and two questions the documents can't answer. Each answer is checked three ways:

| Check | How | Catches |
|---|---|---|
| Facts | code: the answer must contain each key fact (any spelling) | a missing number or rule |
| Citation | code: for PDF facts, a cited passage must come from the PDF | right answer from the wrong place |
| Judge | AI judge compares the answer with a reference answer written by a person | wrong meaning, contradictions, a refusal when an answer exists |

Questions the docs don't cover must get the exact refusal sentence.

**Results (gpt-6-luna, Dec 29 2026):**

| Config | Score | Bot cost for 20 questions | Time |
|---|---|---|---|
| Plain (hybrid search, top 5) | **17/20 (85%)** | $0.0023 | 20 s |
| With re-ranking | **18/20 (90%)** | $0.0072 | 29 s |

Full tables: [`evals/results/latest-plain.md`](evals/results/latest-plain.md), [`evals/results/latest-rerank.md`](evals/results/latest-rerank.md).

What the evals showed:
- Re-ranking fixed the Hindi refund question: plain search missed the yearly-Plus "14 days" rule.
- Two failures remain in both configs: "What can't I do on the Free plan?" leaves out some limits, and "What happens to a removed member's notes?" leaves out that share links keep working. Both look like writer problems, not search problems: the removed-member answer cites the PDF passage that contains the missing fact, and earlier debugging of the Free-plan question (log.md, F2) showed its passages were found too.
- In an earlier run, re-ranking dropped the PDF passage for "Is SSO on Plus?" and the bot refused. Re-ranking is not free: it fixes some questions and can break others, and the evals are how you see both.
- The AI judge is only as good as its reference answer: an incomplete reference once made it fail a correct answer.

## Tracing with Langfuse

With the Langfuse keys in `.env`, `npm run ask` and `npm run eval` record one trace per question:

```
ask / eval: <case>
├── rewrite      (optional)  model call: prompt, reply, tokens, cost
├── search       retriever: the queries and the chunks found
├── rerank       (optional)  model call
├── answer       model call
└── judge        (evals only) model call
```

Each eval trace also gets an `eval-pass` score (1 or 0), so failures can be filtered in Langfuse. The web chat records its model calls too (via `src/instrumentation.ts`). If Langfuse can't be reached, the bot prints a warning and keeps working.

Files: `src/lib/tracing.ts` (starts the recorder, `traced()` helper), `src/lib/openai.ts` (`llm("name")` wraps each model call), `src/instrumentation.ts` (Next.js).

## Use your own documents

1. Put `.md` or `.pdf` files in `data/docs/` (other file types are skipped).
2. Run `npm run ingest`. Each file's old chunks are replaced.
3. Clear old cached answers. In your database's SQL editor run:
   ```sql
   TRUNCATE answer_cache;
   ```
4. If you **removed** a file from `data/docs`, its old chunks are still in the table. Remove them with `npm run remove-source -- <file name>`, or start fresh with `TRUNCATE chunks;` and ingest again.
5. Rewrite `evals/cases.json` for your documents before trusting the eval score.

Note: the query-rewrite prompt (`src/lib/rewrite.ts`, CLI `--rewrite` only) describes the Nimbus Notes handbook. Edit its first lines to describe your documents.

## CLI options

```bash
npm run ask -- "question 1" ["question 2" ...] [options]
```

| Option | What it does |
|---|---|
| `--mode=vector \| keyword \| hybrid` | which search to use (default `hybrid`) |
| `--source=file.pdf` | search only one document |
| `--rewrite` | turn the question into 1–3 clean English search queries first |
| `--rerank` | fetch 20 candidates, let the LLM keep the best 5 |
| `--debug` | print the search lists before and after merging / re-ranking |

With several questions, it also prints the average cost and time per question.

## Project structure

```
data/docs/            sample documents (.md, .pdf)
docs/rag-decisions.md the design write-up: decisions, failures, numbers
NOTES.md              study notes for the whole RAG stack
log.md                before/after test tables from every build session
src/db/schema.sql     every table and index
src/lib/              the bot: parse, chunk, embed, store, retrieve, merge, rerank,
                      rewrite, answer, citations, refusal, cache, meter,
                      pipeline (the full answer path), tracing
src/evals/            eval runner, code checks, AI judge
evals/cases.json      the 20 test questions; evals/results/ holds the latest score tables
src/scripts/          setup-db, ingest, ask (CLI), remove-source
src/app/              Next.js UI (page.tsx) and chat API (api/chat/route.ts)
scratch/              practice drills (not part of the bot)
```

## Measured numbers

Measured in Nov 2026 on `gpt-5-nano` (since deprecated; the bot now runs on `gpt-6-luna`, see the eval table above for current costs):

| | Basic pipeline | With rewrite + re-rank |
|---|---|---|
| Average cost per question | $0.0006 | $0.0015 |
| Cost per 1,000 questions | $0.61 | $1.45 |
| Average time (CLI) | 8.6 s | 21.7 s |

- 95–98% of the model's output tokens are hidden reasoning, so the `reasoning_effort` setting controls most of the cost and the wait. The web writer uses `low` (2–6 s per answer).
- A cache hit answers in about 0.5–1.4 s instead of 4–13 s.
- Why each decision was made, and what failed along the way: [docs/rag-decisions.md](docs/rag-decisions.md).

## Known limitations

- The semantic cache only catches near-exact repeats. Embeddings rate "monthly refund?" and "yearly refund?" as almost identical even though their answers differ, so a looser threshold would serve wrong answers.
- The web route has no re-ranking yet, so a few cross-language questions do worse in the browser than in the CLI.
- Broad questions ("tell me everything about billing") can need more than the 5 passages the writer sees.
- Tested on a small document set (21–22 chunks). The eval set has 20 questions and AI answers vary between runs, so a 1-question change in the score is not meaningful on its own.
- The web chat's search step is not traced yet; only its model calls are.