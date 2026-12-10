import { Select } from "../../components/controls";
import { t, searchText } from "../../i18n";
import { useState } from "react";
import { Plus, Building2, MapPin, ArrowUpRight } from "lucide-react";
import { useStore } from "../../app/store";
import {
  PageHeading,
  SearchBox,
  Empty,
  Modal,
  Field,
} from "../../components/ui";
import type { Company } from "../../domain/types";
export function CompaniesPage({ selectedId }: { selectedId?: string }) {
  const { db, dispatch } = useStore();
  const [query, setQuery] = useState("");
  const [material, setMaterial] = useState("all");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [company, setCompany] = useState<Company>({
    id: "",
    name: "",
    englishName: "",
    abbreviation: "",
    chineseAbbreviation: "",
    country: "中国",
    address: "",
    material: "铜",
    role: "原材料加工商",
    product: "",
    rawMaterial: "",
  });
  const selected = db.companies.find((c) => c.id === selectedId);
  const items = db.companies.filter(
    (c) =>
      (material === "all" || c.material === material) &&
      [c.name, c.englishName, c.abbreviation, c.chineseAbbreviation, c.country]
        .map(searchText)
        .join(" ")
        .includes(query.toLowerCase()),
  );
  function field(key: keyof Company, label: string, placeholder: string) {
    return (
      <Field label={t(label)} required>
        <input
          required
          value={key === "country" ? t(company[key]) : company[key]}
          placeholder={t(placeholder)}
          onChange={(e) => setCompany({ ...company, [key]: e.target.value })}
        />
      </Field>
    );
  }
  return (
    <>
      <PageHeading
        eyebrow={t("SUPPLY COMPANIES")}
        title={t("供应商管理")}
        description={t("统一维护供应链企业信息，让每一层合作都有据可查。")}
      >
        <button
          className="button primary"
          onClick={() => {
            setAdding(true);
            setError("");
          }}
        >
          <Plus size={16} />
          {t("新增供应商 ")}
        </button>
      </PageHeading>
      <div className="panel company-panel">
        <div className="toolbar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={t("搜索公司名称、英文名或简称…")}
          />
          <Select
            aria-label={t("物料类型")}
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
          >
            <option value="all">{t("全部物料类型")}</option>
            <option value="铜">{t("铜")}</option>
            <option value="铝">{t("铝")}</option>
            <option value="聚合物">{t("聚合物")}</option>
          </Select>
          <span className="toolbar-caption muted">
            {t(items.length)}
            {t(" 家供应商")}
          </span>
        </div>
        {t(
          items.length ? (
            <div className="company-grid">
              {items.map((c) => (
                <a
                  href={`#/companies/${c.id}`}
                  className="supplier-card"
                  key={c.id}
                >
                  <div className="supplier-top">
                    <span className="company-icon">
                      <Building2 size={23} />
                    </span>
                    <span className="tag">{t(c.material)}</span>
                  </div>
                  <h3>{t(c.chineseAbbreviation)}</h3>
                  <p>{t(c.englishName)}</p>
                  <div className="supplier-location">
                    <MapPin size={13} />
                    {t(c.country)}
                    <span>{t("·")}</span>
                    {t(c.role)}
                  </div>
                  <div className="supplier-bottom">
                    <span className="mono">{t(c.id)}</span>
                    <span>
                      {t("查看详情 ")}
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <Empty />
          ),
        )}
      </div>
      {t(
        selected && (
          <Modal
            title={t(selected.name)}
            subtitle={t(selected.englishName)}
            onClose={() => {
              location.hash = "/companies";
            }}
          >
            <div className="modal-body">
              <dl className="detail-grid">
                {[
                  ["英文简称", selected.abbreviation],
                  ["中文简称", selected.chineseAbbreviation],
                  ["国家 / 地区", selected.country],
                  ["地址", selected.address],
                  ["物料类型", selected.material],
                  ["供应角色", selected.role],
                  ["成品", selected.product],
                  ["原材料", selected.rawMaterial],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{t(label)}</dt>
                    <dd>{t(value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="info-note">
                {t("已关联")}
                {t(" ")}
                {t(
                  db.stories.filter((s) =>
                    s.nodes.some((n) => n.companyId === selected.id),
                  ).length,
                )}
                {t(" ")}
                {t("个 Story 和")}
                {t(" ")}
                {t(db.cases.filter((c) => c.companyId === selected.id).length)}
                {t(" 个 Case。 ")}
              </div>
            </div>
          </Modal>
        ),
      )}
      {t(
        adding && (
          <Modal
            wide
            title={t("新增供应商")}
            subtitle={t("建立可被 Story 和 Case 共同引用的企业主数据。")}
            onClose={() => setAdding(false)}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const normalized = Object.fromEntries(
                    Object.entries(company).map(([k, v]) => [k, v.trim()]),
                  ) as unknown as Company;
                  dispatch({
                    type: "createCompany",
                    company: {
                      ...normalized,
                      id: `SC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
                    },
                  });
                  setAdding(false);
                  setCompany({
                    ...company,
                    name: "",
                    englishName: "",
                    abbreviation: "",
                    chineseAbbreviation: "",
                    address: "",
                    product: "",
                    rawMaterial: "",
                  });
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              <div className="modal-body form-grid">
                {t(field("name", "公司全称", "输入中文公司全称"))}
                {t(
                  field(
                    "englishName",
                    "Company Full Legal Name",
                    "输入英文法定名称",
                  ),
                )}
                {t(field("chineseAbbreviation", "公司简称", "输入中文简称"))}
                {t(
                  field("abbreviation", "Company Abbreviation", "输入英文简称"),
                )}
                {t(field("country", "国家 / 地区", "输入国家或地区"))}
                {t(field("address", "公司地址", "输入详细地址"))}
                <Field label={t("物料类型")} required>
                  <Select
                    value={company.material}
                    onChange={(e) =>
                      setCompany({ ...company, material: e.target.value })
                    }
                  >
                    <option value="铜">{t("铜")}</option>
                    <option value="铝">{t("铝")}</option>
                    <option value="聚合物">{t("聚合物")}</option>
                  </Select>
                </Field>
                <Field label={t("供应角色")} required>
                  <Select
                    value={company.role}
                    onChange={(e) =>
                      setCompany({ ...company, role: e.target.value })
                    }
                  >
                    <option value="成品制造商">{t("成品制造商")}</option>
                    <option value="原材料加工商">{t("原材料加工商")}</option>
                    <option value="原材料供应商">{t("原材料供应商")}</option>
                    <option value="贸易商">{t("贸易商")}</option>
                    <option value="矿山">{t("矿山")}</option>
                  </Select>
                </Field>
                {t(field("product", "Finished Product", "输入供应成品"))}
                {t(field("rawMaterial", "Raw Material", "输入原材料"))}
                {t(
                  error && (
                    <p role="alert" className="form-error full-width">
                      {t(error)}
                    </p>
                  ),
                )}
              </div>
              <footer className="modal-footer">
                <button
                  className="button"
                  type="button"
                  onClick={() => setAdding(false)}
                >
                  {t("取消 ")}
                </button>
                <button className="button primary">
                  <Plus size={16} />
                  {t("保存供应商 ")}
                </button>
              </footer>
            </form>
          </Modal>
        ),
      )}
    </>
  );
}
