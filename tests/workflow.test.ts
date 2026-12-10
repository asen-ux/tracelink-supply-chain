import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/data/seed";
import { executeCommand } from "../src/data/service";
import { assertTransition } from "../src/domain/workflow";
import { currentActor, type Story, type TraceCase } from "../src/domain/types";
const draft = (): Story => ({
  ...structuredClone(seed.stories[0]),
  id: "TS269999",
  status: "draft",
});
test("Story → Case → archive → complete follows the valid lifecycle", () => {
  let db = executeCommand(structuredClone(seed), {
    type: "createStory",
    story: draft(),
  });
  db = executeCommand(db, {
    type: "transitionStory",
    id: "TS269999",
    target: "pending",
  });
  const s = db.stories[0],
    n = s.nodes[0];
  const item: TraceCase = {
    id: "TC269999",
    storyId: s.id,
    nodeId: n.id,
    companyId: n.companyId,
    material: n.material,
    batch: "TEST-BATCH",
    dueDate: "2026-12-15",
    owner: "陈悦",
    status: "collecting",
  };
  db = executeCommand(db, { type: "createCase", case: item });
  assert.equal(db.stories[0].status, "ongoing");
  assert.throws(
    () =>
      executeCommand(db, {
        type: "transitionStory",
        id: s.id,
        target: "complete",
      }),
    /先完成并归档/,
  );
  db = executeCommand(db, { type: "advanceCase", id: item.id });
  assert.equal(db.cases[0].status, "review");
  db = executeCommand(db, { type: "advanceCase", id: item.id });
  db = executeCommand(db, {
    type: "transitionStory",
    id: s.id,
    target: "complete",
  });
  assert.equal(db.stories[0].status, "complete");
  assert.throws(
    () =>
      executeCommand(db, {
        type: "createCase",
        case: { ...item, id: "TC-OTHER", batch: "OTHER" },
      }),
    /先提交/,
  );
  assert.throws(
    () => executeCommand(db, { type: "advanceCase", id: item.id }),
    /不可修改/,
  );
  assert.throws(
    () =>
      executeCommand(db, {
        type: "comment",
        objectType: "story",
        id: s.id,
        text: "cannot edit",
      }),
    /只读/,
  );
  assert.throws(
    () =>
      executeCommand(db, {
        type: "comment",
        objectType: "case",
        id: item.id,
        text: "cannot edit",
      }),
    /只读/,
  );
});
test("submission requires material scope and complete supplier nodes", () => {
  for (const s of [
    { ...draft(), materials: [] },
    { ...draft(), nodes: [] },
    { ...draft(), nodes: [{ ...draft().nodes[0], companyId: "" }] },
    { ...draft(), materials: ["铝"] },
  ]) {
    const db = executeCommand(structuredClone(seed), {
      type: "createStory",
      story: s,
    });
    assert.throws(() =>
      executeCommand(db, {
        type: "transitionStory",
        id: s.id,
        target: "pending",
      }),
    );
    assert.equal(db.stories[0].status, "draft");
  }
});
test("cannot create case against a foreign node or duplicate node/batch", () => {
  const db = structuredClone(seed);
  const original = db.cases[0];
  assert.throws(
    () =>
      executeCommand(db, {
        type: "createCase",
        case: { ...original, id: "TC-BAD", nodeId: "foreign" },
      }),
    /有效/,
  );
  assert.throws(
    () =>
      executeCommand(db, {
        type: "createCase",
        case: { ...original, id: "TC-DUP" },
      }),
    /已存在/,
  );
});
test("state changes are atomic and scoped audit entries stay on their object", () => {
  const db = structuredClone(seed),
    before = JSON.stringify(db);
  const id = db.cases[0].id;
  const next = executeCommand(db, { type: "advanceCase", id });
  assert.equal(JSON.stringify(db), before);
  assert.equal(next.activities[0].objectType, "case");
  assert.equal(next.activities[0].objectId, id);
  assert.equal(next.activities.length, db.activities.length + 1);
});
test("draft editing retains ID and cannot bypass status transitions", () => {
  const db = executeCommand(structuredClone(seed), {
    type: "createStory",
    story: draft(),
  });
  const next = executeCommand(db, {
    type: "updateStory",
    story: { ...draft(), project: "Updated", status: "complete" },
  });
  assert.equal(next.stories[0].project, "Updated");
  assert.equal(next.stories[0].status, "draft");
  assert.throws(
    () =>
      executeCommand(db, {
        type: "updateStory",
        story: { ...db.stories[1], po: "ILLEGAL" },
      }),
    /Only Supply Chain/,
  );
});
test("company names and abbreviations reject case-insensitive duplicates", () => {
  const c = seed.companies[0];
  assert.throws(
    () =>
      executeCommand(seed, {
        type: "createCompany",
        company: {
          ...c,
          id: "SC-NEW",
          name: "新名称",
          englishName: "New name",
          abbreviation: c.abbreviation.toLowerCase(),
        },
      }),
    /已存在/,
  );
});
test("comments remain separate from change records, require valid targets and nonempty text", () => {
  const id = seed.stories[0].id;
  const next = executeCommand(seed, {
    type: "comment",
    id,
    objectType: "story",
    text: " 测试备注 ",
  });
  assert.equal(next.comments[0].text, "测试备注");
  assert.equal(next.activities.length, seed.activities.length);
  assert.throws(
    () =>
      executeCommand(seed, {
        type: "comment",
        id: "missing",
        objectType: "story",
        text: "hello",
      }),
    /不存在/,
  );
  assert.throws(
    () =>
      executeCommand(seed, {
        type: "comment",
        id,
        objectType: "story",
        text: "  ",
      }),
    /请输入/,
  );
});
test("external role cannot transition a Story", () => {
  assert.throws(
    () =>
      assertTransition(
        draft(),
        "pending",
        { name: "Supplier", role: "external" },
        [],
      ),
    /无权/,
  );
  assert.throws(
    () => assertTransition(draft(), "complete", currentActor, []),
    /不支持/,
  );
});
