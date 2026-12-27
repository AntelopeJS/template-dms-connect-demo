import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StartScript } from "./helpers/start-script";

const options = { timeout: 15_000 };

void describe("docker/start.sh", { skip: process.platform === "win32" }, () => {
  let script: StartScript;

  beforeEach(() => {
    script = new StartScript();
  });
  afterEach(() => script.dispose());

  void it(
    "fails when the backend dies, so a script that waits only for the dashboard keeps a dashboard with no API",
    options,
    async () => {
      await script.started();
      script.crash("backend");
      assert.equal(await script.exitCode(), 1);
      assert.ok(script.shutDown("dashboard"));
    },
  );

  void it(
    "waits for both services on docker stop, so a script that exits after its kill cuts their shutdown short",
    options,
    async () => {
      await script.started();
      script.stop();
      assert.equal(await script.exitCode(), 0);
      assert.ok(script.shutDown("backend"));
      assert.ok(script.shutDown("dashboard"));
    },
  );
});
