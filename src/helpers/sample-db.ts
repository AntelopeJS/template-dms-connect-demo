import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "..", "..");
const SQL = resolve(ROOT, "sample-db", "01-shop.generated.sql");

/** The committed sample database SQL file. */
export function sampleSql(): string {
  return readFileSync(SQL, "utf8");
}

/** The SQL that the generator scripts currently render. */
export function generatedSql(): string {
  const program = `
    import { buildCatalog } from "./scripts/sample-db-catalog.mjs";
    import { buildSales } from "./scripts/sample-db-sales.mjs";
    import { renderSql } from "./scripts/sample-db-sql.mjs";
    import { buildReviews, rateProducts } from "./scripts/sample-db-reviews.mjs";
    import { buildReturns, buildSubscriptions, buildTickets } from "./scripts/sample-db-aftersales.mjs";
    const catalog = buildCatalog();
    const sales = buildSales(catalog);
    const returns = buildReturns(sales.orders, sales.payments);
    const reviews = buildReviews(sales.orders);
    rateProducts(catalog.products, reviews);
    const subscriptions = buildSubscriptions(sales.customers, catalog.products);
    const tickets = buildTickets(sales.orders, returns, subscriptions);
    process.stdout.write(renderSql({ ...catalog, ...sales, returns, reviews, tickets, subscriptions }));
  `;
  return execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", program],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
}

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
