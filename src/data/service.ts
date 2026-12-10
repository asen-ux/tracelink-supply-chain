import { normalizeStory, validateCompanies } from "../domain/story";
import { assertTransition, validateSubmission } from "../domain/workflow";
import {
  currentActor,
  storyStatuses,
  caseStatuses,
  type Database,
  type Story,
  type StoryStatus,
  type Company,
  type TraceCase,
} from "../domain/types";
export type Command =
  | { type: "saveStory"; story: Story; submit?: boolean }
  | { type: "deleteStory"; id: string }
  | {
      type: "storyFiles";
      id: string;
      files: import("../domain/types").StoryFile[];
    }
  | { type: "updateStory"; story: Story }
  | { type: "createStory"; story: Story }
  | { type: "transitionStory"; id: string; target: StoryStatus }
  | { type: "createCase"; case: TraceCase }
  | { type: "advanceCase"; id: string }
  | { type: "createCompany"; company: Company }
  | { type: "comment"; objectType: "story" | "case"; id: string; text: string };
export function executeCommand(db: Database, command: Command): Database {
  const next = structuredClone(db);
  const record = (
    objectType: "story" | "case" | "company",
    objectId: string,
    action: string,
    type: "created" | "status" | "comment",
  ) =>
    next.activities.unshift({
      id: crypto.randomUUID(),
      objectType,
      objectId,
      action,
      type,
      actor: currentActor.name,
      timestamp: new Date().toISOString(),
    });
  switch (command.type) {
    case "saveStory":
    case "updateStory":
    case "createStory": {
      const incoming = normalizeStory(command.story);
      const existing = next.stories.find((s) => s.id === incoming.id);
      if (command.type === "createStory" && existing)
        throw new Error("Story ID already exists.");
      if (command.type === "updateStory" && !existing)
        throw new Error("Story not found.");
      if (existing?.status === "complete")
        throw new Error("Complete Stories are read-only.");
      if (existing?.status === "ongoing") {
        const linked = next.cases
          .filter((c) => c.storyId === existing.id)
          .map((c) => c.nodeId);
        for (const n of existing.nodes.filter((n) => linked.includes(n.id)))
          if (
            JSON.stringify(incoming.nodes.find((x) => x.id === n.id)) !==
            JSON.stringify({ ...n, traders: (n.traders || []).filter(Boolean) })
          )
            throw new Error(
              "Nodes linked to a Case cannot be changed or deleted.",
            );
        for (const key of [
          "project",
          "po",
          "shipment",
          "pl",
          "bl",
          "entry",
          "type",
          "rawMaterials",
          "files",
        ] as const)
          if (JSON.stringify(incoming[key]) !== JSON.stringify(existing[key]))
            throw new Error(
              "Only Supply Chain Map nodes without a Case can be edited.",
            );
      }
      incoming.status = existing?.status || "draft";
      incoming.storyNo = existing?.storyNo;
      const submit = command.type === "saveStory" && command.submit;
      if (submit && incoming.status !== "draft")
        throw new Error("Only a Draft can be submitted.");
      if (submit || incoming.status !== "draft") {
        const errors = validateSubmission(incoming);
        if (errors.length) throw new Error(errors[0]);
        if (!validateCompanies(incoming, next.companies))
          throw new Error("Select valid Supply Companies.");
      }
      if (submit) {
        incoming.status = "pending";
        incoming.storyNo = `TS26${String(Math.max(0, ...next.stories.map((s) => Number((s.storyNo || s.id).replace(/^TS26/, "")) || 0)) + 1).padStart(4, "0")}`;
      }
      if (existing) Object.assign(existing, incoming);
      else next.stories.unshift(incoming);
      if (!existing) record("story", incoming.id, "创建了溯源报告", "created");
      if (submit)
        record(
          "story",
          incoming.id,
          "Story submitted — Pending Create Case",
          "status",
        );
      break;
    }
    case "deleteStory": {
      const story = next.stories.find((s) => s.id === command.id);
      if (!story || story.status !== "draft")
        throw new Error("Only a Draft can be deleted.");
      next.stories = next.stories.filter((s) => s.id !== command.id);
      break;
    }
    case "storyFiles": {
      const story = next.stories.find((s) => s.id === command.id);
      if (story?.status !== "ongoing")
        throw new Error("Files can only be changed while a Story is Ongoing.");
      if (
        command.files.some((f) => f.kind !== "exhibit") ||
        !["audit", "lawyer", "finance", "market", "procurement"].includes(
          currentActor.role,
        )
      )
        throw new Error("This file operation is not allowed.");
      story.files = [
        ...(story.files || []).filter((f) => f.kind !== "exhibit"),
        ...command.files,
      ];
      break;
    }
    case "transitionStory": {
      const story = next.stories.find((s) => s.id === command.id);
      if (!story) throw new Error("未找到 Story");
      if (command.target === "ongoing")
        throw new Error("请通过创建 Case 启动 Story");
      assertTransition(story, command.target, currentActor, next.cases);
      if (
        command.target === "pending" &&
        !validateCompanies(story, next.companies)
      )
        throw new Error("Select valid Supply Companies.");
      if (command.target === "pending" && !story.storyNo)
        story.storyNo = story.id.startsWith("TS")
          ? story.id
          : `TS26${String(Math.max(0, ...next.stories.map((s) => Number((s.storyNo || s.id).replace(/^TS26/, "")) || 0)) + 1).padStart(4, "0")}`;
      const before = storyStatuses[story.status].label;
      story.status = command.target;
      record(
        "story",
        story.id,
        `将 Story 从「${before}」更新为「${storyStatuses[story.status].label}」`,
        "status",
      );
      break;
    }
    case "createCase": {
      const item = command.case,
        story = next.stories.find((s) => s.id === item.storyId);
      if (!story || !["pending", "ongoing"].includes(story.status))
        throw new Error("请先提交 Story，再创建 Case");
      if (next.cases.some((c) => c.id === item.id))
        throw new Error("Case 编号已存在");
      const node = story.nodes.find((n) => n.id === item.nodeId);
      if (
        !node ||
        node.companyId !== item.companyId ||
        node.material !== item.material
      )
        throw new Error("请选择有效的供应链节点");
      if (!item.batch.trim() || !item.dueDate)
        throw new Error("请填写批次和截止日期");
      if (
        next.cases.some(
          (c) =>
            c.storyId === item.storyId &&
            c.nodeId === item.nodeId &&
            c.batch === item.batch,
        )
      )
        throw new Error("此节点和批次已存在 Case");
      if (story.status === "pending") {
        assertTransition(story, "ongoing", currentActor, next.cases);
        story.status = "ongoing";
        record(
          "story",
          story.id,
          "Story 状态从「待创建 Case」更新为「进行中」",
          "status",
        );
      }
      next.cases.unshift({ ...item, status: "collecting" });
      record("case", item.id, "创建了溯源 Case", "created");
      break;
    }
    case "advanceCase": {
      const item = next.cases.find((c) => c.id === command.id);
      if (!item) throw new Error("未找到 Case");
      const story = next.stories.find((s) => s.id === item.storyId);
      if (story?.status !== "ongoing" || item.status === "archived")
        throw new Error("此 Case 当前不可修改");
      const before = caseStatuses[item.status].label;
      item.status = item.status === "collecting" ? "review" : "archived";
      record(
        "case",
        item.id,
        `将 Case 从「${before}」更新为「${caseStatuses[item.status].label}」`,
        "status",
      );
      break;
    }
    case "createCompany": {
      const c = command.company;
      if (Object.values(c).some((v) => !v.trim()))
        throw new Error("请填写完整的供应商信息");
      if (
        next.companies.some(
          (x) =>
            x.name.trim().toLowerCase() === c.name.trim().toLowerCase() ||
            x.englishName.trim().toLowerCase() ===
              c.englishName.trim().toLowerCase() ||
            x.abbreviation.toLowerCase() === c.abbreviation.toLowerCase(),
        )
      )
        throw new Error("公司名称或英文简称已存在");
      next.companies.unshift(c);
      record("company", c.id, `新增供应商「${c.name}」`, "created");
      break;
    }
    case "comment": {
      if (!command.text.trim()) throw new Error("请输入评论内容");
      if (command.text.length > 2000) throw new Error("评论不能超过 2000 字");
      const object =
        command.objectType === "story"
          ? next.stories.find((s) => s.id === command.id)
          : next.cases.find((c) => c.id === command.id);
      if (!object) throw new Error("关联对象不存在");
      const locked =
        command.objectType === "story"
          ? (object as Story).status === "complete"
          : next.stories.find((s) => s.id === (object as TraceCase).storyId)
              ?.status === "complete";
      if (locked) throw new Error("已完成的 Story 及关联 Case 为只读");
      next.comments.unshift({
        id: crypto.randomUUID(),
        objectType: command.objectType,
        objectId: command.id,
        text: command.text.trim(),
        author: currentActor.name,
        timestamp: new Date().toISOString(),
      });
      break;
    }
  }
  return next;
}
