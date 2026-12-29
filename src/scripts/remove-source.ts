// Remove every chunk of one source file from the database.
// Use it when a file leaves data/docs (ingest only replaces files that are still there).
//   npm run remove-source -- rag-decisions.md
import { pool } from "../lib/db";

async function main() {
  const source = process.argv[2];
  if (!source) {
    console.log("usage: npm run remove-source -- <file name, e.g. rag-decisions.md>");
    return;
  }
  const result = await pool.query("DELETE FROM chunks WHERE source = $1", [source]);
  console.log(`removed ${result.rowCount ?? 0} chunks for "${source}"`);
}

main().catch(console.error).finally(() => pool.end());
