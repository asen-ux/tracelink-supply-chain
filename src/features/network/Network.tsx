import { Select } from "../../components/controls";
import { t } from "../../i18n";
import { useState } from "react";
import {
  Building2,
  ArrowRight,
  MapPin,
  Network as NetworkIcon,
  Download,
} from "lucide-react";
import { useStore } from "../../app/store";
import { PageHeading, Status, Empty, downloadCsv } from "../../components/ui";
import type { Story } from "../../domain/types";
export function ChainMap({ story }: { story: Story }) {
  const { db } = useStore();
  const tiers = [...new Set(story.nodes.map((n) => n.tier))].sort(
    (a, b) => a - b,
  );
  return story.nodes.length ? (
    <div className="chain-map">
      <div className="chain-flow">
        {tiers.map((tier, index) => (
          <div className="tier-column" key={tier}>
            <div className="tier-label">
              {t("TIER ")}
              {t(tier)}
              <span>{t(tier === 1 ? "直接供应商" : "上游供应商")}</span>
            </div>
            {story.nodes
              .filter((n) => n.tier === tier)
              .map((n) => {
                const c = db.companies.find((c) => c.id === n.companyId);
                const count = db.cases.filter(
                  (x) => x.storyId === story.id && x.nodeId === n.id,
                ).length;
                const parent = story.nodes.find((x) => x.id === n.parentId);
                return (
                  <div className="chain-card" key={n.id}>
                    <span className="company-icon">
                      <Building2 size={20} />
                    </span>
                    <strong>
                      {t(c?.chineseAbbreviation || "未选择供应商")}
                    </strong>
                    <span className="chain-en">
                      {t(c?.abbreviation || "—")}
                    </span>
                    <div className="chain-location">
                      <MapPin size={12} />
                      {t(c?.country || "—")}
                      <span>{t("·")}</span>
                      {t(c?.role || "待配置")}
                    </div>
                    <div className="chain-material">
                      {t(n.material)}
                      <span>
                        {t(count ? `${count} 个 Case` : "待发起溯源")}
                      </span>
                    </div>
                    {t(
                      parent && (
                        <small className="chain-parent">
                          {t("供给： ")}
                          {t(
                            db.companies.find((c) => c.id === parent.companyId)
                              ?.chineseAbbreviation,
                          )}
                        </small>
                      ),
                    )}
                  </div>
                );
              })}
            {t(
              index < tiers.length - 1 && (
                <div className="tier-connector">
                  <ArrowRight size={18} />
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  ) : (
    <Empty
      title={t("尚未配置供应链")}
      description={t("创建 Story 时选择物料范围并关联供应商。")}
    />
  );
}
export function NetworkPage() {
  const { db } = useStore();
  const [selected, setSelected] = useState(db.stories[0]?.id || "");
  const story = db.stories.find((s) => s.id === selected);
  return (
    <>
      <PageHeading
        eyebrow={t("SUPPLY CHAIN MAP")}
        title={t("供应链地图")}
        description={t("串联每一层供应关系，从成品逐级追溯到原材料。")}
      >
        <button
          className="button"
          disabled={!story}
          onClick={() =>
            story &&
            downloadCsv(`${story.id}-chain.csv`, [
              ["Tier", "供应商", "物料", "上级节点"],
              ...story.nodes.map((n) => [
                String(n.tier),
                db.companies.find((c) => c.id === n.companyId)?.name || "",
                n.material,
                n.parentId || "",
              ]),
            ])
          }
        >
          <Download size={16} />
          {t("导出关系表 ")}
        </button>
      </PageHeading>
      <div className="panel">
        <div className="toolbar">
          <label className="inline-label">
            {t("溯源报告 ")}
            <Select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {db.stories.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.storyNo || (s.id.startsWith("TS") ? s.id : "Draft"))}
                  {t(" · ")}
                  {t(s.project)}
                </option>
              ))}
            </Select>
          </label>
          {t(story && <Status status={story.status} />)}
        </div>
        {t(
          story && (
            <>
              <div className="map-intro">
                <div>
                  <span className="eyebrow">{t("TRACE THE ORIGIN")}</span>
                  <h2>{t(story.project)}</h2>
                  <p>
                    {t(story.po)} <span>{t(" / ")}</span> {t(story.shipment)}
                  </p>
                </div>
                <div className="map-legend">
                  <span className="tiny-dot" />
                  {t(story.nodes.length)}
                  {t(" 个供应链节点 ")}
                  <span>{t("·")}</span>
                  {t(" ")}
                  {t(story.materials.join("、"))}
                </div>
              </div>
              <ChainMap story={story} />
              <div className="map-footer">
                <NetworkIcon size={16} />
                <span>
                  {t("按 Tier 展示供应链层级，卡片标明直接供给关系。")}
                </span>
                <a href={`#/stories/${story.id}`}>
                  {t("查看 Story 详情 ")}
                  <ArrowRight size={14} />
                </a>
              </div>
            </>
          ),
        )}
      </div>
      <div className="info-note">
        {t(
          "每个 Story 独立维护供应链关系。具体物料编码、批次与证据在关联 Case 中管理。 ",
        )}
      </div>
    </>
  );
}
