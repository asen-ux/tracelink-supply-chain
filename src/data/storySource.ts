import type { Company, Story, RawMaterial, StoryFile } from "../domain/types";
import { deduplicateMaterials } from "../domain/story";
export interface ShipmentSource {
  project: string;
  po: string;
  supplyCompanyId: string;
  shipment: string;
  pl: string;
  bl: string;
  entry: string;
  etd: string;
  eta: string;
}
/** Demo adapter. Replace this boundary with scoped Logistics + SAP APIs. */
export function shipmentSources(stories: Story[]): ShipmentSource[] {
  const base = stories
    .filter((s) => s.po && s.shipment && s.project)
    .map((s) => ({
      project: s.project,
      po: s.po,
      supplyCompanyId: s.supplyCompanyId || s.nodes[0]?.companyId || "SC-001",
      shipment: s.shipment,
      pl: s.pl,
      bl: s.bl,
      entry: s.entry,
      etd: s.etd,
      eta: s.eta || "2027-01-08",
    }));
  return base.filter(
    (s, i) =>
      base.findIndex((x) => x.po === s.po && x.shipment === s.shipment) === i,
  );
}
export function demoMaterials(
  source: ShipmentSource,
  companies: Company[],
): RawMaterial[] {
  const supplier =
    companies.find((c) => c.id === source.supplyCompanyId) || companies[0];
  return deduplicateMaterials(
    Array.from({ length: 12 }, (_, i) => ({
      id: `${source.shipment}-${i}`,
      code: `RM-${i < 6 ? "CU" : "AL"}-${String(Math.floor(i / 2) + 101)}`,
      batch: `BATCH-${source.shipment.slice(-4)}-${i + 1}`,
      description: i < 6 ? "Copper rod · 8 mm" : "Aluminum alloy · 6063",
      receiptDate: `2026-11-${String(10 + i).padStart(2, "0")}`,
      supplierId:
        i < 6
          ? supplier.id
          : (companies.find((c) => c.material === "铝") || supplier).id,
      supplierName:
        i < 6
          ? supplier.englishName
          : (companies.find((c) => c.material === "铝") || supplier)
              .englishName,
      ingredient: i < 6 ? supplier.material : "铝",
      selected: true,
    })),
  );
}
export function demoFiles(source: ShipmentSource): StoryFile[] {
  return (["packing", "sap"] as const).map((kind) => ({
    id: crypto.randomUUID(),
    kind,
    name: `${kind === "packing" ? "Packing_List" : "SAP_Material_Supplier_File"}_${source.shipment}.xlsx`,
    size: 0,
    uploadedAt: new Date().toISOString(),
    source: "demo",
  }));
}
