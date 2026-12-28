import assert from "node:assert/strict";
import { it } from "node:test";
import { fixesComposeProjectName } from "./helpers/project";

void it("names the Compose stack after the project's folder, so a fixed name makes two projects share their volumes", () => {
  assert.equal(fixesComposeProjectName(), false);
});
