import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SQL = resolve(
  __dirname,
  "..",
  "..",
  "sample-db",
  "01-shop.generated.sql",
);

/** The rows of `table` in the generated sample database, each value as its COPY text. */
export function sampleRows(table: string): Record<string, string>[] {
  const sql = readFileSync(SQL, "utf8");
  const block = new RegExp(
    `^COPY ${table} \\(([^)]*)\\) FROM stdin;\\n([\\s\\S]*?)\\n\\\\\\.$`,
    "m",
  ).exec(sql);
  if (!block) throw new Error(`No COPY block for ${table}`);
  const columns = block[1].split(", ");
  return block[2].split("\n").map((line) => {
    const values = line.split("\t");
    return Object.fromEntries(
      columns.map((column, index) => [column, values[index]]),
    );
  });
}
