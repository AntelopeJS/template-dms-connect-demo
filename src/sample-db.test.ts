import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleRows } from "./helpers/sample-db";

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
