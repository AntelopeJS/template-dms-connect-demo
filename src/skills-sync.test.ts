import assert from "node:assert/strict";
import { it } from "node:test";
import { hasSyncedSkill, runsOnPostinstall } from "./helpers/project";

void it("runs agent-skills sync from postinstall, so a project without it gets no skills", () => {
  assert.ok(runsOnPostinstall("agent-skills sync"));
});

for (const folder of [".claude/skills", ".agents/skills"]) {
  void it(`links the dms skill into ${folder}, so a sync that skips the project's dependencies leaves it empty`, () => {
    assert.ok(hasSyncedSkill(folder, "dms--dms"));
  });
}
