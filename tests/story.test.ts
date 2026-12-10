import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/data/seed";
import { executeCommand } from "../src/data/service";
import {
  demoFiles,
  demoMaterials,
  shipmentSources,
} from "../src/data/storySource";
import {
  deduplicateMaterials,
  generateMap,
  storyIssues,
} from "../src/domain/story";
import {
  parseMaterials,
  validateWorkbook,
  fileBlob,
  workbookRows,
} from "../src/data/files";
import type { Story } from "../src/domain/types";
const source = shipmentSources(seed.stories)[0];
function story(): Story {
  const rows = demoMaterials(source, seed.companies);
  return {
    ...structuredClone(seed.stories[0]),
    id: "test-story",
    storyNo: undefined,
    status: "draft",
    ...source,
    rawMaterials: rows,
    files: demoFiles(source),
    nodes: generateMap(rows),
    materials: [...new Set(rows.map((r) => r.ingredient))],
  };
}
test("incomplete Draft saves, resaves in place, and failed Submit is atomic", () => {
  const s = {
    ...story(),
    project: "",
    po: "",
    bl: "",
    nodes: [],
    materials: [],
    files: [],
    rawMaterials: [],
  };
  const db = executeCommand(seed, { type: "saveStory", story: s });
  assert.equal(db.stories[0].status, "draft");
  assert.equal(db.stories[0].storyNo, undefined);
  const next = executeCommand(db, {
    type: "saveStory",
    story: { ...s, project: "Work in progress" },
  });
  assert.equal(next.stories.length, db.stories.length);
  assert.throws(
    () => executeCommand(next, { type: "saveStory", story: s, submit: true }),
    /Project Name/,
  );
  assert.equal(next.stories[0].project, "Work in progress");
});
test("Submit validates files and map, assigns unique Story No, and removes empty Traders", () => {
  const s = story();
  s.nodes[0].traders = [""];
  const next = executeCommand(seed, {
    type: "saveStory",
    story: s,
    submit: true,
  });
  assert.equal(next.stories[0].status, "pending");
  assert.match(next.stories[0].storyNo!, /^TS26\d+$/);
  assert.deepEqual(next.stories[0].nodes[0].traders, []);
  assert.throws(
    () =>
      executeCommand(seed, {
        type: "saveStory",
        story: { ...s, files: [] },
        submit: true,
      }),
    /Packing List/,
  );
});
test("raw materials deduplicate by Code + Batch, sort by receipt, and aggregate by ingredient + supplier ID", () => {
  const s = story(),
    rows = s.rawMaterials!;
  const result = deduplicateMaterials([rows[3], rows[0], rows[0], rows[1]]);
  assert.equal(result.length, 3);
  assert.equal(result[0].id, rows[0].id);
  assert.equal(generateMap(rows).length, 2);
  assert.equal(
    generateMap(rows.map((r) => ({ ...r, selected: false }))).length,
    0,
  );
  const before = generateMap(rows);
  before[0].traders = ["SC-003"];
  const changed = generateMap(rows.slice(1), before);
  assert.equal(changed[0].id, before[0].id);
  assert.deepEqual(changed[0].traders, ["SC-003"]);
  assert.equal(changed[0].rawIds?.length, 5);
});
test("map rejects missing tier, cycles, duplicate Traders and changed immutable Tier 1", () => {
  const s = story(),
    first = s.nodes[0];
  assert.equal(storyIssues(s).length, 0);
  for (const patch of [
    { tier: 3, companyId: "SC-002" },
    { tier: 2, companyId: "" },
    { tier: 2, companyId: first.companyId },
  ]) {
    assert.ok(
      storyIssues({
        ...s,
        nodes: [
          ...s.nodes,
          { ...first, id: "extra", parentId: first.id, ...patch },
        ],
      }).length,
    );
  }
  assert.ok(
    storyIssues({
      ...s,
      nodes: s.nodes.map((n, i) =>
        i ? n : { ...n, traders: ["SC-003", "SC-003"] },
      ),
    }).some((e) => e.message.includes("duplicate")),
  );
  assert.ok(
    storyIssues({
      ...s,
      nodes: s.nodes.map((n, i) => (i ? n : { ...n, companyId: "SC-003" })),
    }).some((e) => e.message.includes("from SAP")),
  );
});
test("Ongoing locks nodes referenced by Cases but allows an unlinked added Tier", () => {
  const db = structuredClone(seed);
  const s = db.stories.find((s) => s.status === "ongoing")!;
  const linked = db.cases.find((c) => c.storyId === s.id)!;
  const invalid = {
    ...s,
    nodes: s.nodes.filter((n) => n.id !== linked.nodeId),
  };
  assert.throws(
    () => executeCommand(db, { type: "saveStory", story: invalid }),
    /cannot be changed/,
  );
  const last = s.nodes.at(-1)!;
  const next = executeCommand(db, {
    type: "saveStory",
    story: {
      ...s,
      nodes: [
        ...s.nodes,
        {
          id: "new-tier",
          tier: last.tier + 1,
          companyId: "SC-006",
          material: last.material,
          parentId: last.id,
        },
      ],
    },
  });
  assert.equal(
    next.stories.find((x) => x.id === s.id)?.nodes.length,
    s.nodes.length + 1,
  );
});
test("Complete disallows edits and file updates, only Draft can be deleted", () => {
  const complete = seed.stories.find((s) => s.status === "complete")!;
  assert.throws(
    () => executeCommand(seed, { type: "saveStory", story: complete }),
    /read-only/,
  );
  assert.throws(
    () =>
      executeCommand(seed, { type: "storyFiles", id: complete.id, files: [] }),
    /Ongoing/,
  );
  assert.throws(
    () => executeCommand(seed, { type: "deleteStory", id: complete.id }),
    /Draft/,
  );
  const draft = seed.stories.find((s) => s.status === "draft")!;
  assert.equal(
    executeCommand(seed, { type: "deleteStory", id: draft.id }).stories.length,
    seed.stories.length - 1,
  );
});
test("xlsx rules and parser accept required English fields and identify supplier by master ID", async () => {
  assert.throws(() => validateWorkbook({ name: "a.csv", size: 100 }), /xlsx/);
  assert.throws(
    () => validateWorkbook({ name: "a.xlsx", size: 101 * 1024 * 1024 }),
    /100 MB/,
  );
  assert.throws(
    () => parseMaterials([["Wrong columns"]], seed.companies),
    /parse/,
  );
  const s = story(),
    file = s.files!.find((f) => f.kind === "sap")!;
  const blob = await fileBlob(file, s);
  const rows = await workbookRows(blob);
  const parsed = parseMaterials(rows, seed.companies);
  assert.equal(parsed.length, 12);
  assert.equal(parsed[0].supplierId, source.supplyCompanyId);
  assert.equal(parsed[0].code, s.rawMaterials![0].code);
});
