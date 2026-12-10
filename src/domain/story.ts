import type { ChainNode, RawMaterial, Story, Company } from "./types";
export function deduplicateMaterials(rows: RawMaterial[]) {
  const seen = new Set<string>();
  return rows
    .filter((r) => {
      const key = JSON.stringify([r.code, r.batch]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort(
      (a, b) =>
        a.receiptDate.localeCompare(b.receiptDate) ||
        a.code.localeCompare(b.code),
    );
}
export const chainKey = (r: RawMaterial) =>
  JSON.stringify([r.ingredient, r.supplierId]);
export function generateMap(
  rows: RawMaterial[],
  previous: ChainNode[] = [],
): ChainNode[] {
  const groups = new Map<string, RawMaterial[]>();
  rows
    .filter((r) => r.selected)
    .forEach((r) => {
      const key = chainKey(r);
      groups.set(key, [...(groups.get(key) || []), r]);
    });
  return [...groups.entries()].flatMap(([key, raw]) => {
    const existing = previous.filter((n) => n.chainId === key);
    return existing.length
      ? existing.map((n) => ({ ...n, rawIds: raw.map((r) => r.id) }))
      : [
          {
            id: crypto.randomUUID(),
            chainId: key,
            tier: 1,
            companyId: raw[0].supplierId,
            material: raw[0].ingredient,
            rawIds: raw.map((r) => r.id),
            traders: [],
          },
        ];
  });
}
export function groupNodes(nodes: ChainNode[]) {
  const groups = new Map<string, ChainNode[]>();
  nodes.forEach((n) => {
    let root = n;
    const seen = new Set<string>();
    while (root.parentId && !seen.has(root.id)) {
      seen.add(root.id);
      root = nodes.find((x) => x.id === root.parentId) || {
        ...root,
        parentId: undefined,
      };
    }
    const key = n.chainId || root.id;
    groups.set(key, [...(groups.get(key) || []), n]);
  });
  return [...groups.values()].map((g) => g.sort((a, b) => a.tier - b.tier));
}
export type StoryIssue = { field: string; message: string; step: number };
export function storyIssues(s: Story): StoryIssue[] {
  const errors: StoryIssue[] = [];
  for (const [key, label] of [
    ["project", "Project Name"],
    ["po", "PO# Voltage"],
    ["shipment", "Shipment"],
    ["pl", "PL"],
    ["bl", "Shipment B/L"],
    ["type", "Story Type"],
  ] as const)
    if (!s[key]?.trim())
      errors.push({ field: key, message: `${label} is required.`, step: 0 });
  if (s.rawMaterials !== undefined) {
    for (const [kind, label] of [
      ["packing", "Packing List"],
      ["sap", "SAP Material Supplier File"],
    ])
      if (!s.files?.some((f) => f.kind === kind))
        errors.push({
          field: "files",
          step: 1,
          message: `${label} is required.`,
        });
    if (
      s.rawMaterials
        .filter((r) => r.selected)
        .some((r) => !r.code || !r.batch || !r.ingredient)
    )
      errors.push({
        field: "raw",
        step: 1,
        message:
          "Selected raw materials must include Material Code, Material Batch and Main Ingredient.",
      });
    if (!s.rawMaterials.some((r) => r.selected))
      errors.push({
        field: "raw",
        step: 1,
        message: "Select at least one raw material.",
      });
    const expected = new Set(
      s.rawMaterials.filter((r) => r.selected).map(chainKey),
    );
    const actual = new Set(s.nodes.map((n) => n.chainId));
    if (
      [...expected].some((k) => !actual.has(k)) ||
      [...actual].some((k) => !expected.has(k || ""))
    )
      errors.push({
        field: "map",
        step: 2,
        message:
          "Regenerate the Supply Chain Map from the selected raw materials.",
      });
  }
  if (!s.materials.length)
    errors.push({
      field: "raw",
      step: 1,
      message: "Select at least one raw material.",
    });
  if (!s.nodes.length)
    errors.push({
      field: "map",
      step: 2,
      message: "Configure the Supply Chain Map.",
    });
  groupNodes(s.nodes).forEach((group, i) => {
    if (s.rawMaterials !== undefined) {
      const rows = s.rawMaterials.filter(
        (r) => r.selected && chainKey(r) === group[0].chainId,
      );
      if (!rows.length || rows.some((r) => r.supplierId !== group[0].companyId))
        errors.push({
          field: group[0].id,
          step: 2,
          message: `Supply Chain ${i + 1} must use the Tier 1 Supplier Company from SAP.`,
        });
    }
    const seen = new Set<string>();
    group.forEach((n, j) => {
      const message = !n.companyId
        ? `Tier ${n.tier} Supplier Company is not selected for Supply Chain ${i + 1}.`
        : n.tier !== j + 1
          ? `Supply Chain ${i + 1} must have consecutive tiers.`
          : seen.has(n.companyId)
            ? `Supply Chain ${i + 1} contains a repeated company.`
            : new Set((n.traders || []).filter(Boolean)).size !==
                (n.traders || []).filter(Boolean).length
              ? `Tier ${n.tier} contains duplicate Traders.`
              : "";
      if (message) errors.push({ field: n.id, step: 2, message });
      seen.add(n.companyId);
    });
  });
  if (s.materials.some((m) => !s.nodes.some((n) => n.material === m)))
    errors.push({
      field: "map",
      step: 2,
      message: "Each Main Ingredient needs a Supply Chain.",
    });
  return errors;
}
export function normalizeStory(s: Story): Story {
  return {
    ...s,
    nodes: s.nodes.map((n) => ({
      ...n,
      traders: (n.traders || []).filter(Boolean),
    })),
  };
}
export function validateCompanies(s: Story, companies: Company[]) {
  return s.nodes.every(
    (n) =>
      companies.some((c) => c.id === n.companyId) &&
      (n.traders || []).every(
        (id) => !id || companies.some((c) => c.id === id),
      ),
  );
}
