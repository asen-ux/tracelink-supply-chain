import { useRef, useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  Download,
  Eye,
  Plus,
  Trash2,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Network,
} from "lucide-react";
import { t } from "../../i18n";
import { useStore } from "../../app/store";
import { Empty, Modal, Field } from "../../components/ui";
import { Select, ConfirmDialog } from "../../components/controls";
import type {
  Story,
  StoryFile,
  RawMaterial,
  ChainNode,
} from "../../domain/types";
import { groupNodes } from "../../domain/story";
import {
  fileBlob,
  downloadFile,
  workbookRows,
  validateWorkbook,
  parseMaterials,
  putFile,
} from "../../data/files";
export function RawMaterialTable({
  rows,
  onChange,
}: {
  rows: RawMaterial[];
  onChange?: (rows: RawMaterial[]) => void;
}) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / 10)),
    current = Math.min(page, pages);
  return (
    <>
      <div className="table-scroll">
        <table className="raw-table">
          <thead>
            <tr>
              {onChange && (
                <th>
                  <input
                    aria-label={t("Select all raw materials")}
                    type="checkbox"
                    checked={rows.length > 0 && rows.every((r) => r.selected)}
                    onChange={(e) =>
                      onChange(
                        rows.map((r) => ({ ...r, selected: e.target.checked })),
                      )
                    }
                  />
                </th>
              )}
              {[
                "Material Code",
                "Material Batch",
                "Material Description",
                "Tier 1 Supplier Name",
                "Receipt Date",
              ].map((h) => (
                <th key={h}>{t(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * 10, current * 10).map((r) => (
              <tr key={r.id} className={r.selected ? "selected-row" : ""}>
                {onChange && (
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${r.code} ${r.batch}`}
                      checked={r.selected}
                      onChange={(e) =>
                        onChange(
                          rows.map((x) =>
                            x.id === r.id
                              ? { ...x, selected: e.target.checked }
                              : x,
                          ),
                        )
                      }
                    />
                  </td>
                )}
                <td className="mono">{r.code}</td>
                <td className="mono">{r.batch}</td>
                <td>{t(r.description)}</td>
                <td>
                  {r.supplierName || "—"}
                  {!r.supplierId && (
                    <small className="field-error">
                      {t("Supplier not matched")}
                    </small>
                  )}
                </td>
                <td>{r.receiptDate || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <Empty
          title={t("No raw materials yet")}
          description={t("Get the Raw Material List to load shipment data.")}
        />
      )}
      <div className="pagination">
        <span>
          {rows.filter((r) => r.selected).length} / {rows.length}{" "}
          {t("selected")} · 10 {t("rows per page")}
        </span>
        <div>
          <button
            className="icon-button"
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          {current} / {pages}
          <button
            className="icon-button"
            disabled={current === pages}
            aria-label="Next page"
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
export function FilePanel({
  story,
  onReplace,
  exhibits = false,
  onDelete,
}: {
  story: Story;
  onReplace?: (file: StoryFile, rows?: RawMaterial[]) => void;
  exhibits?: boolean;
  onDelete?: (id: string) => void;
}) {
  const { db } = useStore();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState<{ name: string; rows: string[][] } | null>(
      null,
    ),
    [remove, setRemove] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null),
    kind = useRef<StoryFile["kind"]>("packing");
  const files = (story.files || []).filter((f) =>
    exhibits ? f.kind === "exhibit" : f.kind !== "exhibit",
  );
  async function upload(file?: File) {
    if (!file || !onReplace) return;
    setBusy(true);
    setError("");
    try {
      validateWorkbook(file);
      const rows = await workbookRows(file);
      let parsed: RawMaterial[] | undefined;
      if (kind.current === "sap") {
        parsed = parseMaterials(rows, db.companies);
        if (!parsed.length)
          throw new Error(
            "Failed to retrieve raw material data. Please check the SAP data.",
          );
      }
      const metadata: StoryFile = {
        id: crypto.randomUUID(),
        name: file.name,
        kind: kind.current,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        source: "upload",
      };
      await putFile(metadata.id, file);
      onReplace(metadata, parsed);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  async function view(file: StoryFile) {
    setBusy(true);
    setError("");
    try {
      setPreview({
        name: file.name,
        rows: await workbookRows(await fileBlob(file, story)),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="source-files">
      <input
        ref={input}
        hidden
        type="file"
        accept=".xlsx"
        onChange={(e) => void upload(e.target.files?.[0])}
      />
      {(exhibits
        ? files
        : (["packing", "sap"] as const).map(
            (k) => files.find((f) => f.kind === k) || { kind: k },
          )
      ).map((item, i) => {
        const file = "id" in item ? (item as StoryFile) : undefined;
        return (
          <div
            className="source-file"
            key={file?.id || i}
            onDragOver={(e) => {
              if (onReplace) e.preventDefault();
            }}
            onDrop={(e) => {
              if (!onReplace) return;
              e.preventDefault();
              kind.current = item.kind;
              if (e.dataTransfer.files.length !== 1) {
                setError("Please upload a single .xlsx file.");
                return;
              }
              void upload(e.dataTransfer.files[0]);
            }}
          >
            <span className="file-symbol">
              <FileSpreadsheet size={22} />
            </span>
            <div className="file-description">
              <strong>
                {t(
                  exhibits
                    ? file?.name || "Internal Exhibits"
                    : item.kind === "packing"
                      ? "Packing List"
                      : "SAP Material Supplier File",
                )}
              </strong>
              <small>
                {file ? file.name : t("No file loaded")}{" "}
                {file?.source === "demo" ? ` · ${t("Sample file")}` : ""}
              </small>
            </div>
            <div className="file-actions">
              <button
                className="text-button"
                disabled={!file || busy}
                onClick={() => file && void view(file)}
              >
                <Eye size={15} />
                {t("Preview")}
              </button>
              <button
                className="text-button"
                disabled={!file || busy}
                onClick={() =>
                  file &&
                  void downloadFile(file, story).catch((e) =>
                    setError(e.message),
                  )
                }
              >
                <Download size={15} />
                {t("Download")}
              </button>
              {onReplace && !exhibits && (
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => {
                    kind.current = item.kind;
                    input.current?.click();
                  }}
                >
                  <Upload size={15} />
                  {t("Upload")}
                </button>
              )}
              {onDelete && file && (
                <button
                  className="icon-button"
                  disabled={busy}
                  aria-label={`Delete ${file.name}`}
                  onClick={() => setRemove(file.id)}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        );
      })}
      {exhibits && !files.length && (
        <Empty
          title={t("No Internal Exhibits")}
          description={t("Uploaded supporting files will appear here.")}
        />
      )}{" "}
      {exhibits && onReplace && (
        <button
          className="button"
          disabled={busy}
          onClick={() => {
            kind.current = "exhibit";
            input.current?.click();
          }}
        >
          <Upload size={16} />
          {t("Upload")}
        </button>
      )}
      {onReplace && (
        <p className="muted upload-caption">
          {t(
            "One .xlsx file at a time, up to 100 MB. Drag a file onto its row or choose Upload.",
          )}
        </p>
      )}
      {busy && (
        <p role="status" className="muted">
          {t("Processing file…")}
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {t(error)}
        </p>
      )}
      {preview && (
        <Modal wide title={preview.name} onClose={() => setPreview(null)}>
          <div className="modal-body">
            <div className="table-scroll workbook-preview">
              <table>
                <thead>
                  <tr>
                    {preview.rows[0]?.map((v, i) => (
                      <th key={i}>{v || "—"}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.slice(1, 101).map((row, i) => (
                    <tr key={i}>
                      {row.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">
              {t(
                "Preview shows the first 100 rows. Download to view the full workbook.",
              )}
            </p>
          </div>
        </Modal>
      )}
      {remove && (
        <ConfirmDialog
          title="Delete file?"
          confirmLabel="Delete"
          danger
          onCancel={() => setRemove(null)}
          onConfirm={() => {
            onDelete?.(remove);
            setRemove(null);
          }}
        >
          <p>{t("Remove this file from the Story?")}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
export function SupplyChainEditor({
  story,
  onChange,
  lockedIds = [],
  invalidIds = [],
}: {
  story: Story;
  onChange?: (nodes: ChainNode[]) => void;
  lockedIds?: string[];
  invalidIds?: string[];
}) {
  const { db } = useStore();
  const [remove, setRemove] = useState<ChainNode | null>(null),
    [map, setMap] = useState(false);
  const groups = groupNodes(story.nodes);
  const companyOptions = db.companies.map((c) => ({
    value: c.id,
    label: `${c.englishName} · ${c.id}`,
  }));
  function update(id: string, patch: Partial<ChainNode>) {
    onChange?.(story.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }
  return (
    <>
      <div className="section-heading">
        <div>
          <h3>{t("Supply Chain Map")}</h3>
          <p>
            {t(
              "Trace each Main Ingredient through its supplier tiers and Traders.",
            )}
          </p>
        </div>
        <button
          className="button"
          disabled={!groups.length}
          onClick={() => setMap(true)}
        >
          <Network size={16} />
          {t("View Map")}
        </button>
      </div>
      {groups.map((group, i) => (
        <section className="supply-chain-group" key={group[0].id}>
          <header>
            <span className="chain-number">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <strong>
                {t("Supply Chain")} {i + 1}
              </strong>
              <small>
                {t("Main Ingredient")} · {t(group[0].material) || "—"}
              </small>
            </div>
            <span className="tag">
              {group.length} {t("Tiers")}
            </span>
          </header>
          <div className="supplier-tiers">
            {group.map((node, j) => {
              const locked = lockedIds.includes(node.id);
              const downstreamLocked = group
                .slice(j)
                .some((n) => lockedIds.includes(n.id));
              return (
                <div
                  className={`supplier-tier ${locked ? "locked" : ""} ${invalidIds.includes(node.id) ? "invalid-field" : ""}`}
                  key={node.id}
                  id={`field-${node.id}`}
                >
                  <div className="tier-heading">
                    <strong>Tier {node.tier}</strong>
                    {locked ? (
                      <span className="muted">
                        <LockKeyhole size={13} /> {t("Case linked")}
                      </span>
                    ) : (
                      onChange &&
                      j > 0 && (
                        <button
                          className="icon-button"
                          aria-label={`Delete Tier ${node.tier} in Supply Chain ${i + 1}`}
                          disabled={downstreamLocked}
                          onClick={() => setRemove(node)}
                        >
                          <Trash2 size={15} />
                        </button>
                      )
                    )}
                  </div>
                  <Field
                    label={`Tier ${node.tier} Supplier Company`}
                    required={j > 0}
                  >
                    {onChange && j > 0 && !locked ? (
                      <Select
                        aria-label={`Supply Chain ${i + 1} Tier ${node.tier} Supplier Company`}
                        value={node.companyId}
                        placeholder="Select Supply Company"
                        options={companyOptions.map((o) => ({
                          ...o,
                          disabled: group.some(
                            (n) => n.id !== node.id && n.companyId === o.value,
                          ),
                        }))}
                        onChange={(e) =>
                          update(node.id, { companyId: e.target.value })
                        }
                      />
                    ) : (
                      <div className="readonly-value">
                        {db.companies.find((c) => c.id === node.companyId)
                          ?.englishName || t("Supplier not matched")}
                      </div>
                    )}
                  </Field>
                  <div className="traders">
                    <span className="field-caption">{t("Trader")}</span>
                    {(node.traders || []).map((trader, k) => (
                      <div className="trader-row" key={k}>
                        {onChange && !locked ? (
                          <>
                            <Select
                              aria-label={`Supply Chain ${i + 1} Tier ${node.tier} Trader ${k + 1}`}
                              placeholder="Select Trader"
                              value={trader}
                              options={companyOptions.map((o) => ({
                                ...o,
                                disabled: (node.traders || []).some(
                                  (v, index) => index !== k && v === o.value,
                                ),
                              }))}
                              onChange={(e) =>
                                update(node.id, {
                                  traders: (node.traders || []).map(
                                    (v, index) =>
                                      index === k ? e.target.value : v,
                                  ),
                                })
                              }
                            />
                            <button
                              className="icon-button"
                              aria-label={`Delete Trader ${k + 1}`}
                              onClick={() =>
                                update(node.id, {
                                  traders: node.traders?.filter(
                                    (_, index) => index !== k,
                                  ),
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <span>
                            {db.companies.find((c) => c.id === trader)
                              ?.englishName || "—"}
                          </span>
                        )}
                      </div>
                    ))}
                    {onChange && !locked && (
                      <button
                        className="text-button"
                        onClick={() =>
                          update(node.id, {
                            traders: [...(node.traders || []), ""],
                          })
                        }
                      >
                        <Plus size={14} />
                        {t("Add Trader")}
                      </button>
                    )}
                    {!onChange && !node.traders?.length && (
                      <span className="muted">—</span>
                    )}
                  </div>
                </div>
              );
            })}
            {onChange && (
              <button
                className="add-tier"
                disabled={group.some((n) => !n.companyId)}
                onClick={() => {
                  const previous = group[group.length - 1];
                  onChange([
                    ...story.nodes,
                    {
                      id: crypto.randomUUID(),
                      tier: previous.tier + 1,
                      companyId: "",
                      material: previous.material,
                      parentId: previous.id,
                      chainId: previous.chainId,
                      rawIds: previous.rawIds,
                      traders: [],
                    },
                  ]);
                }}
              >
                <Plus size={20} />
                {t("Add Tier")} {group.length + 1}
              </button>
            )}
          </div>
          {story.rawMaterials && (
            <details className="chain-material-details">
              <summary>
                {t("Material Details")} · {group[0].rawIds?.length || 0}
              </summary>
              <RawMaterialTable
                rows={story.rawMaterials.filter((r) =>
                  group[0].rawIds?.includes(r.id),
                )}
              />
            </details>
          )}
        </section>
      ))}
      {!groups.length && (
        <Empty
          title={t("No Supply Chain Map")}
          description={t(
            "Select raw materials and generate the map to continue.",
          )}
        />
      )}{" "}
      {remove && (
        <ConfirmDialog
          title="Delete Tier?"
          confirmLabel="Delete"
          danger
          onCancel={() => setRemove(null)}
          onConfirm={() => {
            const group =
              groups.find((g) => g.some((n) => n.id === remove.id)) || [];
            const ids = group
              .filter((n) => n.tier >= remove.tier)
              .map((n) => n.id);
            onChange?.(story.nodes.filter((n) => !ids.includes(n.id)));
            setRemove(null);
          }}
        >
          <p>
            {t(
              "This removes the selected Tier, all following Tiers and their Traders.",
            )}
          </p>
        </ConfirmDialog>
      )}
      {map && (
        <Modal
          wide
          title="Supply Chain Map"
          subtitle={t(story.project)}
          onClose={() => setMap(false)}
        >
          <div className="modal-body">
            <SupplyChainDiagram story={story} />
          </div>
        </Modal>
      )}
    </>
  );
}
export function SupplyChainDiagram({ story }: { story: Story }) {
  const { db } = useStore();
  return (
    <div className="map-lanes">
      {groupNodes(story.nodes).map((group, i) => (
        <div className="map-lane" key={group[0].id}>
          <h4>
            {t("Supply Chain")} {i + 1} <span>{t(group[0].material)}</span>
          </h4>
          <div className="map-lane-nodes">
            {group.map((n, j) => (
              <div className="map-node-wrap" key={n.id}>
                {j > 0 && <ArrowRight size={22} />}
                <article>
                  <small>Tier {n.tier}</small>
                  <strong>
                    {db.companies.find((c) => c.id === n.companyId)
                      ?.englishName || t("Not selected")}
                  </strong>
                  <span>{t(n.material)}</span>
                  {n.traders?.filter(Boolean).map((id, k) => (
                    <div className="map-trader" key={k}>
                      <small>
                        {t("Trader")} {k + 1}
                      </small>
                      {db.companies.find((c) => c.id === id)?.englishName}
                    </div>
                  ))}
                </article>
              </div>
            ))}
          </div>
          <p className="muted">
            {story.rawMaterials
              ?.filter((r) => group[0].rawIds?.includes(r.id))
              .map((r) => `${r.code} / ${r.batch}`)
              .join(" · ")}
          </p>
        </div>
      ))}
    </div>
  );
}
