import { translate } from "../i18n";
import type { Company, RawMaterial, Story, StoryFile } from "../domain/types";
import { deduplicateMaterials } from "../domain/story";
export const MAX_FILE_SIZE = 100 * 1024 * 1024;
export function validateWorkbook(file: Pick<File, "name" | "size">) {
  if (!/\.xlsx$/i.test(file.name))
    throw new Error("Please upload a single .xlsx file.");
  if (file.size > MAX_FILE_SIZE)
    throw new Error("File size must not exceed 100 MB.");
  if (!file.size) throw new Error("The file is empty.");
}
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("tracelink.files", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function putFile(id: string, blob: Blob) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
async function readFile(id: string) {
  const db = await database();
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const req = db.transaction("files").objectStore("files").get(id);
      req.onsuccess = () =>
        req.result
          ? resolve(req.result)
          : reject(
              new Error(
                "File unavailable in this browser. Please upload it again.",
              ),
            );
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function workbookRows(blob: Blob): Promise<string[][]> {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await blob.arrayBuffer());
  const sheet = wb.worksheets[0];
  if (!sheet) throw new Error("The workbook has no worksheet.");
  const rows: string[][] = [];
  sheet.eachRow((row) => {
    const cells: string[] = [];
    for (let c = 1; c <= sheet.columnCount; c++) {
      const cell = row.getCell(c);
      cells.push(
        cell.value instanceof Date
          ? cell.value.toISOString().slice(0, 10)
          : cell.text,
      );
    }
    rows.push(cells);
  });
  return rows;
}
export function parseMaterials(
  rows: string[][],
  companies: Company[],
): RawMaterial[] {
  const columns = [
    ["Material Code", "Item No", "材料编码"],
    ["Material Batch", "采购收货批次"],
    [
      "Material Description",
      "Material Descriptions",
      "Material Name",
      "材料名称",
    ],
    ["Tier 1 Supplier Name", "Tier1Supplier Name", "供应商公司名称"],
    ["Receipt Date", "收货日期"],
    ["Main Ingredient", "主要成分"],
  ];
  const headerIndex = rows.findIndex((row) =>
    columns
      .slice(0, 3)
      .every((aliases) =>
        row.some((cell) =>
          aliases.some((a) => a.toLowerCase() === cell.trim().toLowerCase()),
        ),
      ),
  );
  if (headerIndex < 0)
    throw new Error("Failed to parse the BOM File. Please check the SAP data.");
  const header = rows[headerIndex];
  const indexes = columns.map((aliases) =>
    header.findIndex((cell) =>
      aliases.some((a) => a.toLowerCase() === cell.trim().toLowerCase()),
    ),
  );
  return deduplicateMaterials(
    rows
      .slice(headerIndex + 1)
      .filter((row) => row[indexes[0]] && row[indexes[1]])
      .map((row) => {
        const [
          code,
          batch,
          description,
          supplierName,
          receiptDate,
          ingredient,
        ] = indexes.map((i) => row[i]?.trim() || "");
        const company = companies.find((c) =>
          [c.name, c.englishName, c.id, c.abbreviation].some(
            (n) => n.toLowerCase() === supplierName.toLowerCase(),
          ),
        );
        return {
          id: crypto.randomUUID(),
          code,
          batch,
          description,
          supplierName,
          supplierId: company?.id || "",
          receiptDate,
          ingredient: ingredient || company?.material || "",
          selected: true,
        };
      }),
  );
}
export async function fileBlob(file: StoryFile, story: Story): Promise<Blob> {
  if (file.source === "upload") return readFile(file.id);
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet(
    file.kind === "packing" ? "Packing List" : "Raw Material List",
  );
  if (file.kind === "packing") {
    sheet.addRow(["Project Name", "PO# Voltage", "Shipment", "PL"]);
    sheet.addRow([
      translate(story.project, "en"),
      story.po,
      story.shipment,
      story.pl,
    ]);
  } else {
    sheet.addRow([
      "Material Code",
      "Material Batch",
      "Material Description",
      "Tier 1 Supplier Name",
      "Receipt Date",
      "Main Ingredient",
    ]);
    (story.rawMaterials || []).forEach((r) =>
      sheet.addRow([
        r.code,
        r.batch,
        r.description,
        r.supplierName,
        r.receiptDate,
        translate(r.ingredient, "en"),
      ]),
    );
  }
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((c) => (c.width = 28));
  return new Blob([(await wb.xlsx.writeBuffer()) as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
export async function downloadFile(file: StoryFile, story: Story) {
  const url = URL.createObjectURL(await fileBlob(file, story));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
