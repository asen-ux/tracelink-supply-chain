import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  Save,
  Send,
  FileText,
  Layers,
  Network,
} from "lucide-react";
import { t } from "../../i18n";
import { useStore } from "../../app/store";
import { Field, PageHeading, Status } from "../../components/ui";
import { Select, ConfirmDialog } from "../../components/controls";
import {
  currentActor,
  type Story,
  type RawMaterial,
  type StoryFile,
} from "../../domain/types";
import { generateMap, storyIssues, type StoryIssue } from "../../domain/story";
import {
  demoFiles,
  demoMaterials,
  shipmentSources,
} from "../../data/storySource";
import { seed } from "../../data/seed";
import { FilePanel, RawMaterialTable, SupplyChainEditor } from "./StoryParts";
export function StoryWizard({
  onClose,
  onSaved,
  initial,
}: {
  onClose: () => void;
  onSaved: (id: string) => void;
  initial?: Story;
}) {
  const { db, dispatch } = useStore();
  const [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [issues, setIssues] = useState<StoryIssue[]>([]),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(!!initial?.rawMaterials?.length);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    action: () => void;
  } | null>(null);
  const [form, setForm] = useState<Story>(() =>
    initial
      ? structuredClone(initial)
      : {
          id: crypto.randomUUID(),
          project: "",
          po: "",
          shipment: "",
          pl: "",
          bl: "",
          entry: "",
          reason: "",
          type: "Product",
          status: "draft",
          owner: currentActor.name,
          etd: "",
          createdAt: new Date().toISOString(),
          materials: [],
          nodes: [],
          rawMaterials: [],
          files: [],
        },
  );
  const ongoing = initial?.status === "ongoing";
  const sources = shipmentSources([...seed.stories, ...db.stories]);
  const projectOptions = [...new Set(sources.map((s) => s.project))].map(
    (p) => ({ value: p, label: t(p) }),
  );
  const pos = sources.filter((s) => s.project === form.project);
  const shipments = pos.filter((s) => s.po === form.po);
  const source = shipments.find((s) => s.shipment === form.shipment);
  const locked = db.cases
    .filter((c) => c.storyId === form.id)
    .map((c) => c.nodeId);
  useEffect(() => {
    if (!issues.length) return;
    const el =
      document.getElementById("field-" + issues[0].field) ||
      document.getElementById("story-step");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.querySelector<HTMLElement>("input,button.custom-select")?.focus();
  }, [step, issues]);
  function requestRefresh(action: () => void) {
    if (form.nodes.length || form.rawMaterials?.some((r) => r.selected))
      setConfirmation({ title: "Confirm Data Refresh", action });
    else action();
  }
  function changeSource(key: "project" | "po" | "shipment", value: string) {
    if (value === form[key]) return;
    requestRefresh(() => {
      setForm((f) => {
        const selected =
          key === "shipment"
            ? sources.find(
                (s) =>
                  s.project === f.project &&
                  s.po === f.po &&
                  s.shipment === value,
              )
            : undefined;
        return {
          ...f,
          [key]: value,
          bl: "",
          entry: "",
          ...(key === "project" ? { po: "", supplyCompanyId: "" } : {}),
          ...(key !== "shipment"
            ? { shipment: "", pl: "", etd: "", eta: "", entry: "" }
            : {}),
          ...(key === "po"
            ? {
                supplyCompanyId: sources.find(
                  (s) => s.project === f.project && s.po === value,
                )?.supplyCompanyId,
              }
            : {}),
          ...(selected
            ? {
                pl: selected.pl,
                supplyCompanyId: selected.supplyCompanyId,
                etd: selected.etd,
                eta: selected.eta,
                entry: "",
              }
            : {}),
          rawMaterials: [],
          files: [],
          materials: [],
          nodes: [],
        };
      });
      setLoaded(false);
      setIssues([]);
    });
  }
  async function loadMaterials() {
    if (!source || busy) return;
    setBusy(true);
    setError("");
    try {
      const rows = await Promise.resolve(demoMaterials(source, db.companies));
      if (!rows.length)
        throw new Error(
          "Failed to retrieve raw material data. Please check the SAP data.",
        );
      setForm((f) => ({
        ...f,
        rawMaterials: rows,
        files: demoFiles(source),
        materials: [
          ...new Set(rows.filter((r) => r.selected).map((r) => r.ingredient)),
        ],
        nodes: generateMap(rows),
      }));
      setLoaded(true);
      setIssues([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function selectRows(rows: RawMaterial[]) {
    setForm((f) => ({
      ...f,
      rawMaterials: rows,
      materials: [
        ...new Set(rows.filter((r) => r.selected).map((r) => r.ingredient)),
      ],
      nodes: generateMap(rows, f.nodes),
    }));
  }
  function replaceFile(file: StoryFile, rows?: RawMaterial[]) {
    requestRefresh(() =>
      setForm((f) => ({
        ...f,
        files: [...(f.files || []).filter((x) => x.kind !== file.kind), file],
        ...(rows
          ? {
              rawMaterials: rows,
              materials: [
                ...new Set(
                  rows.filter((r) => r.selected).map((r) => r.ingredient),
                ),
              ],
              nodes: generateMap(rows),
            }
          : {}),
      })),
    );
    if (rows) setLoaded(true);
  }
  function showIssues(list: StoryIssue[]) {
    setIssues(list);
    if (list.length) {
      setStep(list[0].step);
      setError(
        `Submission failed. Please complete the following: ${list[0].message}`,
      );
      return true;
    }
    setError("");
    return false;
  }
  function next() {
    const list = storyIssues(form).filter((e) => e.step === step);
    if (showIssues(list)) return;
    setStep(step + 1);
  }
  function save(submit = false) {
    if (submit && showIssues(storyIssues(form))) return;
    setBusy(true);
    try {
      dispatch({ type: "saveStory", story: form, submit });
      onSaved(form.id);
    } catch (e) {
      setError((e as Error).message || "Save failed. Please try again later.");
    } finally {
      setBusy(false);
    }
  }
  const fields = (key: string) => ({
    id: `field-${key}`,
    className: issues.some((e) => e.field === key) ? "invalid-field" : "",
  });
  return (
    <div className="story-editor">
      <a href="#/stories" className="back-link">
        <ArrowLeft size={15} />
        {t("Back to Stories")}
      </a>
      <PageHeading
        title={t(initial ? "Edit Story" : "Create Story")}
        description={[
          initial?.storyNo,
          t(
            "Define the shipment, select raw materials and build the supply chain.",
          ),
        ]
          .filter(Boolean)
          .join(" · ")}
      >
        <Status status={form.status} />
      </PageHeading>
      <div className="editor-layout">
        <aside className="editor-steps">
          {[
            {
              title: "Project Info",
              desc: "Project and shipment",
              icon: FileText,
            },
            {
              title: "Raw Material List",
              desc: "Source files and materials",
              icon: Layers,
            },
            {
              title: "Supply Chain Map",
              desc: "Suppliers, Tiers and Traders",
              icon: Network,
            },
          ].map((item, i) => (
            <button
              key={item.title}
              className={step === i ? "active" : step > i ? "done" : ""}
              onClick={() => {
                setStep(i);
                setError("");
              }}
            >
              <span>
                {step > i ? <Check size={17} /> : <item.icon size={18} />}
              </span>
              <div>
                <strong>{t(item.title)}</strong>
                <small>{t(item.desc)}</small>
              </div>
            </button>
          ))}
          <div className="editor-note">
            <strong>{t("Drafts save your progress")}</strong>
            <p>
              {t(
                "Save at any step. Required fields are checked when you Submit.",
              )}
            </p>
          </div>
        </aside>
        <div>
          <section className="panel editor-panel" id="story-step">
            {step === 0 && (
              <>
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">STEP 01</span>
                    <h2>{t("Project Info")}</h2>
                    <p>{t("Fields marked * are required for Submit.")}</p>
                  </div>
                </div>
                <div className="form-grid">
                  <div {...fields("project")}>
                    <Field label="Project Name" required>
                      <Select
                        aria-label="Project Name"
                        disabled={ongoing}
                        value={form.project}
                        options={projectOptions}
                        placeholder="Select Project Name"
                        onChange={(e) =>
                          changeSource("project", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                  <div {...fields("po")}>
                    <Field label="PO# Voltage" required>
                      <Select
                        aria-label="PO# Voltage"
                        disabled={ongoing || !form.project}
                        value={form.po}
                        options={[...new Set(pos.map((s) => s.po))].map(
                          (value) => ({ value, label: value }),
                        )}
                        placeholder="Select PO# Voltage"
                        onChange={(e) => changeSource("po", e.target.value)}
                      />
                    </Field>
                  </div>
                  <Field label="Supply Company">
                    <div className="readonly-value">
                      {db.companies.find((c) => c.id === form.supplyCompanyId)
                        ?.englishName || "—"}
                    </div>
                  </Field>
                  <div {...fields("shipment")}>
                    <Field label="Shipment" required>
                      <Select
                        aria-label="Shipment"
                        disabled={ongoing || !form.po}
                        value={form.shipment}
                        options={shipments.map((s) => ({
                          value: s.shipment,
                          label: s.shipment,
                        }))}
                        placeholder="Select Shipment"
                        onChange={(e) =>
                          changeSource("shipment", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                  <div {...fields("pl")}>
                    <Field label="PL" required>
                      <div className="readonly-value">{form.pl || "—"}</div>
                    </Field>
                  </div>
                  <div {...fields("bl")}>
                    <Field label="Shipment B/L" required>
                      <input
                        aria-label="Shipment B/L"
                        disabled={ongoing}
                        value={form.bl}
                        placeholder={t("Enter Shipment B/L")}
                        onChange={(e) => {
                          const value = e.target.value;
                          setForm((f) => ({
                            ...f,
                            bl: value,
                            ...(source?.bl === value
                              ? { entry: source.entry }
                              : {}),
                          }));
                        }}
                      />
                    </Field>
                  </div>
                  <Field label="Entry No.">
                    <input
                      aria-label="Entry No."
                      disabled={ongoing}
                      value={form.entry}
                      placeholder={t("Optional")}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, entry: e.target.value }))
                      }
                    />
                  </Field>
                  <Field label="Story Type" required>
                    <Select
                      aria-label="Story Type"
                      disabled={ongoing}
                      value={form.type}
                      options={["Product", "BOM"].map((value) => ({
                        value,
                        label: value,
                      }))}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          type: e.target.value as Story["type"],
                        }))
                      }
                    />
                  </Field>
                </div>
                <div className="info-note">
                  {t(
                    "Demo data source · Project, PO and Shipment are linked using sample Logistics data.",
                  )}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">STEP 02</span>
                    <h2>{t("Raw Material List")}</h2>
                    <p>
                      {t("Select the material batches included in this Story.")}
                    </p>
                  </div>
                  {!ongoing && (
                    <button
                      className="button primary"
                      disabled={!source || busy}
                      onClick={() => requestRefresh(() => void loadMaterials())}
                    >
                      <RefreshCw size={16} className={busy ? "spin" : ""} />
                      {t(
                        busy
                          ? "Loading…"
                          : error
                            ? "Try Again"
                            : "Get Raw Material List",
                      )}
                    </button>
                  )}
                </div>
                <div
                  id="field-files"
                  className={
                    issues.some((e) => e.field === "files")
                      ? "invalid-field"
                      : ""
                  }
                >
                  <FilePanel
                    story={form}
                    onReplace={ongoing ? undefined : replaceFile}
                  />
                </div>
                <div className="raw-section" id="field-raw">
                  <div className="section-heading">
                    <div>
                      <h3>{t("Raw Material Table")}</h3>
                      <p>
                        {t(
                          "Unique by Material Code + Material Batch. Sorted by Receipt Date.",
                        )}
                      </p>
                    </div>
                    <span className="tag">
                      {form.rawMaterials?.filter((r) => r.selected).length || 0}{" "}
                      {t("selected")}
                    </span>
                  </div>
                  <RawMaterialTable
                    rows={form.rawMaterials || []}
                    onChange={ongoing ? undefined : selectRows}
                  />
                </div>
                {!loaded && (
                  <p className="muted">
                    {t(
                      "Choose a PO and Shipment in Project Info, then retrieve the source files.",
                    )}
                  </p>
                )}
              </>
            )}
            {step === 2 && (
              <>
                <span className="eyebrow">STEP 03</span>
                {ongoing && (
                  <div className="info-note">
                    {t(
                      "Nodes linked to a Case are locked. You can edit other nodes.",
                    )}
                  </div>
                )}
                <SupplyChainEditor
                  story={form}
                  lockedIds={locked}
                  invalidIds={issues.map((e) => e.field)}
                  onChange={(nodes) => setForm((f) => ({ ...f, nodes }))}
                />
              </>
            )}
            {error && (
              <div className="form-error" role="alert">
                {t(error)}
              </div>
            )}
          </section>
          <div className="editor-actions">
            <div>
              <button className="button" onClick={onClose} disabled={busy}>
                {t("Cancel")}
              </button>
              {step > 0 && (
                <button
                  className="button"
                  onClick={() => {
                    setStep(step - 1);
                    setError("");
                  }}
                >
                  <ArrowLeft size={15} />
                  {t("Back")}
                </button>
              )}
            </div>
            <div>
              <button
                className="button"
                disabled={busy}
                onClick={() => save(false)}
              >
                <Save size={16} />
                {t("Save")}
              </button>
              {step < 2 ? (
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={next}
                >
                  {t("Continue")}
                  <ArrowRight size={16} />
                </button>
              ) : (
                form.status === "draft" && (
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => save(true)}
                  >
                    <Send size={16} />
                    {t("Submit")}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
      {confirmation && (
        <ConfirmDialog
          title={confirmation.title}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            confirmation.action();
            setConfirmation(null);
          }}
        >
          <p>
            {t(
              "Refreshing the data will replace the current information with the latest data.",
            )}
          </p>
          <p>
            {t(
              "Your existing selections and related configurations may be affected.",
            )}
          </p>
          <p>{t("This action may impact:")}</p>
          <ul>
            <li>{t("Current selections")}</li>
            <li>{t("Existing configurations")}</li>
          </ul>
          <p>{t("Do you want to continue?")}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
