import type { Actor, Story, TraceCase, StoryStatus } from "./types";
import { storyIssues } from "./story";
export function validateProject(story: Story) {
  return storyIssues(story)
    .filter((e) => e.step === 0)
    .map((e) => e.message);
}
export function validateSubmission(story: Story) {
  return storyIssues(story).map((e) => e.message);
}
export function assertTransition(
  story: Story,
  target: StoryStatus,
  actor: Actor,
  cases: TraceCase[],
) {
  if (!["audit", "lawyer"].includes(actor.role))
    throw new Error("当前角色无权操作此 Story");
  const allowed =
    (story.status === "draft" &&
      target === "pending" &&
      actor.role === "audit") ||
    (story.status === "pending" &&
      target === "ongoing" &&
      actor.role === "audit") ||
    (story.status === "ongoing" && target === "complete");
  if (!allowed) throw new Error("当前状态不支持此操作");
  if (target === "pending") {
    const errors = validateSubmission(story);
    if (errors.length) throw new Error(errors[0]);
  }
  if (target === "complete") {
    const related = cases.filter((c) => c.storyId === story.id);
    if (!related.length || related.some((c) => c.status !== "archived"))
      throw new Error("请先完成并归档所有关联 Case");
  }
}
