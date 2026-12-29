import assert from "node:assert/strict";
import { it } from "node:test";
import { hasSyncedSkill } from "./helpers/project";

for (const folder of [".claude/skills", ".agents/skills"]) {
  void it(`links the dms skill into ${folder}, so a sync that skips the project's dependencies leaves it empty`, () => {
    assert.ok(hasSyncedSkill(folder, "dms"));
  });
}
