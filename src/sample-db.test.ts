import assert from "node:assert/strict";
import { it } from "node:test";
import { generatedSql, sampleRows, sampleSql } from "./helpers/sample-db";

void it("marks an order delivered once its shipment arrived, so a status drawn from the order's age alone contradicts the shipment", () => {
  const shipped = new Set(
    sampleRows("orders")
      .filter((order) => order.status === "shipped")
      .map((order) => order.order_id),
  );
  const arrived = sampleRows("shipments").filter(
    (shipment) => shipment.status === "delivered",
  );
  assert.ok(shipped.size > 0 && arrived.length > 0);
  assert.deepEqual(
    arrived.filter((shipment) => shipped.has(shipment.order_id)),
    [],
  );
});

const orders = sampleRows("orders");
const returns = sampleRows("returns");
const shipments = sampleRows("shipments");
const subscriptions = sampleRows("subscriptions");
const tickets = sampleRows("support_tickets");
const products = new Map(
  sampleRows("products").map((product) => [product.product_id, product]),
);
const items = sampleRows("order_items").map((item) => ({
  order_id: item.order_id,
  line_total: Number(item.line_total),
  name: products.get(item.product_id)?.name ?? "",
  category: products.get(item.product_id)?.category_id ?? "",
}));
const COFFEE = new Set(["1", "2"]);

void it("refunds the payment and the order of each refunded return, so a return drawn alone gives back money that no payment lost", () => {
  const refunded = (rows: Record<string, string>[]) =>
    rows
      .filter((row) => row.status === "refunded")
      .map((row) => `${row.order_id}: ${row.refund_amount ?? row.amount}`)
      .sort();
  const refunds = refunded(returns);
  assert.ok(refunds.length > 0);
  assert.deepEqual(refunded(sampleRows("payments")), refunds);
  assert.deepEqual(
    orders
      .filter((order) => order.status === "refunded")
      .map((order) => `${order.order_id}: ${order.total_amount}`)
      .sort(),
    refunds,
  );
});

const couponLimits = new Map<string, (item: (typeof items)[number]) => boolean>(
  [
    ["BEANS5", (item) => item.category === "1"],
    ["HOLIDAY25", (item) => item.category === "6"],
    ["SUMMER15", (item) => item.name.startsWith("Cold brew")],
    ["SUMMER26", (item) => item.name.startsWith("Cold brew")],
  ],
);

void it("discounts only the products a coupon names, so a discount on the whole basket differs", () => {
  for (const coupon of sampleRows("coupons")) {
    const covers = couponLimits.get(coupon.code) ?? (() => true);
    const discounted = orders.filter(
      (order) => order.coupon_id === coupon.coupon_id,
    );
    if (couponLimits.has(coupon.code))
      assert.ok(discounted.length > 0, coupon.code);
    for (const order of discounted) {
      const covered = items
        .filter((item) => item.order_id === order.order_id && covers(item))
        .reduce((sum, item) => sum + item.line_total, 0);
      assert.ok(covered > 0, `${coupon.code} on order ${order.order_id}`);
      assert.equal(
        Number(order.discount_amount),
        Math.round((covered * Number(coupon.discount_percent)) / 100),
        `${coupon.code} on order ${order.order_id}`,
      );
    }
  }
});

void it("rounds a half cent up in integer cents, so binary dollar rounding cannot drop 0.5 cents", () => {
  const coupons = new Map(
    sampleRows("coupons").map((coupon) => [coupon.coupon_id, coupon]),
  );
  let halfCentCount = 0;
  for (const order of orders) {
    const coupon = coupons.get(order.coupon_id);
    if (!coupon) continue;
    const covers = couponLimits.get(coupon.code) ?? (() => true);
    const covered = items
      .filter((item) => item.order_id === order.order_id && covers(item))
      .reduce((sum, item) => sum + item.line_total, 0);
    const percent = Number(coupon.discount_percent);
    if ((covered * percent) % 100 !== 50) continue;
    halfCentCount += 1;
    assert.equal(
      Number(order.discount_amount),
      (covered * percent + 50) / 100,
      `order ${order.order_id}`,
    );
  }
  assert.ok(halfCentCount > 0);
});

void it("shows late shipments as delayed, so a status that marks every old order delivered hides them", () => {
  assert.ok(shipments.some((shipment) => shipment.status === "delayed"));
});

void it("dates no event at the instant the data stops, so a future date cut to that instant piles events up on it", () => {
  const clock = "2026-10-31 23:59:00.000+00";
  const dates = [
    ...shipments.flatMap((row) => [row.shipped_at, row.delivered_at]),
    ...subscriptions.map((row) => row.cancelled_at),
    ...tickets.map((row) => row.resolved_at),
  ];
  assert.deepEqual(
    dates.filter((date) => date !== "\\N" && date >= clock),
    [],
  );
});

void it("opens a ticket only about what its customer has, so a subject drawn alone names a machine nobody bought", () => {
  const bought = (ticket: Record<string, string>, name: RegExp) =>
    items.some(
      (item) => item.order_id === ticket.order_id && name.test(item.name),
    );
  const arrived = (ticket: Record<string, string>) =>
    shipments.some(
      (shipment) =>
        shipment.order_id === ticket.order_id &&
        shipment.delivered_at !== "\\N" &&
        shipment.delivered_at <= ticket.created_at,
    );
  const holds = {
    "Where is my order": (ticket) => !arrived(ticket),
    "Package arrived damaged": arrived,
    "Wrong item received": arrived,
    "Refund status": (ticket) =>
      returns.some(
        (row) =>
          row.order_id === ticket.order_id &&
          row.created_at <= ticket.created_at,
      ),
    "Machine will not heat water": (ticket) =>
      arrived(ticket) && bought(ticket, /espresso machine|kettle/),
    "Grinder is noisy": (ticket) =>
      arrived(ticket) && bought(ticket, /grinder/),
    "Change my subscription": (ticket) =>
      subscriptions.some(
        (row) =>
          row.customer_id === ticket.customer_id &&
          row.started_at <= ticket.created_at &&
          (row.cancelled_at === "\\N" || row.cancelled_at > ticket.created_at),
      ),
    "Coupon code not working": (ticket) =>
      orders.some(
        (order) =>
          order.order_id === ticket.order_id && order.coupon_id === "\\N",
      ),
    "Question about roast date": (ticket) =>
      items.some(
        (item) =>
          item.order_id === ticket.order_id && COFFEE.has(item.category),
      ),
  } satisfies Record<string, (ticket: Record<string, string>) => boolean>;
  for (const [subject, isTrue] of Object.entries(holds)) {
    const own = tickets.filter((ticket) => ticket.subject === subject);
    assert.ok(own.length > 0, subject);
    assert.deepEqual(
      own.filter((ticket) => !isTrue(ticket)).map((row) => row.ticket_id),
      [],
      subject,
    );
  }
});

void it("reviews each product in words that fit it, so a text drawn from the rating alone says that coffee stopped working", () => {
  const contradictions = sampleRows("reviews").filter((review) => {
    const category = products.get(review.product_id)?.category_id ?? "";
    const text = `${review.title} ${review.body}`;
    return COFFEE.has(category)
      ? /stopped working|broke|faulty|easy to use/i.test(text)
      : /coffee|fresh|tastes|smooth|flat/i.test(text);
  });
  assert.deepEqual(contradictions, []);
});

void it("generates the committed SQL with every COPY header matching its CREATE TABLE columns, so a changed column list drifts from the schema", () => {
  const sql = sampleSql();
  assert.equal(generatedSql(), sql);
  const tables = [
    ...sql.matchAll(/^CREATE TABLE (\w+) \(\n([\s\S]*?)\n\);$/gm),
  ];
  assert.equal(tables.length, 12);
  for (const [, table, body] of tables) {
    const ddlColumns = body
      .split("\n")
      .map((line) => line.trim().split(/\s+/)[0]);
    const copy = new RegExp(
      `^COPY ${table} \\(([^)]*)\\) FROM stdin;$`,
      "m",
    ).exec(sql);
    assert.ok(copy, `missing COPY block for ${table}`);
    assert.deepEqual(copy[1].split(", "), ddlColumns, table);
  }
});
