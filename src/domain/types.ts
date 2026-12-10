export type StoryStatus = "draft" | "pending" | "ongoing" | "complete";
export type CaseStatus = "collecting" | "review" | "archived";
export type Role =
  "audit" | "lawyer" | "finance" | "market" | "procurement" | "external";
export interface Company {
  id: string;
  name: string;
  englishName: string;
  abbreviation: string;
  chineseAbbreviation: string;
  country: string;
  address: string;
  material: string;
  role: string;
  product: string;
  rawMaterial: string;
}
export interface ChainNode {
  id: string;
  tier: number;
  companyId: string;
  material: string;
  parentId?: string;
  chainId?: string;
  rawIds?: string[];
  traders?: string[];
}
export interface RawMaterial {
  id: string;
  code: string;
  batch: string;
  description: string;
  receiptDate: string;
  supplierId: string;
  supplierName: string;
  ingredient: string;
  selected: boolean;
}
export interface StoryFile {
  id: string;
  name: string;
  kind: "packing" | "sap" | "exhibit";
  size: number;
  uploadedAt: string;
  source: "demo" | "upload";
}
export interface Story {
  id: string;
  project: string;
  po: string;
  shipment: string;
  pl: string;
  bl: string;
  entry: string;
  reason: string;
  type: "Product" | "BOM";
  status: StoryStatus;
  owner: string;
  etd: string;
  createdAt: string;
  storyNo?: string;
  supplyCompanyId?: string;
  eta?: string;
  rawMaterials?: RawMaterial[];
  files?: StoryFile[];
  materials: string[];
  nodes: ChainNode[];
}
export interface TraceCase {
  id: string;
  storyId: string;
  nodeId: string;
  companyId: string;
  material: string;
  batch: string;
  status: CaseStatus;
  dueDate: string;
  owner: string;
}
export interface Activity {
  id: string;
  objectType: "story" | "case" | "company";
  objectId: string;
  actor: string;
  action: string;
  timestamp: string;
  type: "created" | "status" | "comment";
}
export interface Comment {
  id: string;
  objectType: "story" | "case";
  objectId: string;
  text: string;
  author: string;
  timestamp: string;
}
export interface Database {
  version: 1;
  stories: Story[];
  cases: TraceCase[];
  companies: Company[];
  activities: Activity[];
  comments: Comment[];
}
export interface Actor {
  name: string;
  role: Role;
}
export const currentActor: Actor = { name: "陈悦", role: "audit" };
export const storyStatuses: Record<
  StoryStatus,
  { label: string; english: string; tone: string }
> = {
  draft: { label: "草稿", english: "Draft", tone: "gray" },
  pending: {
    label: "待创建 Case",
    english: "Pending Create Case",
    tone: "amber",
  },
  ongoing: { label: "进行中", english: "Ongoing", tone: "blue" },
  complete: { label: "已完成", english: "Complete", tone: "green" },
};
export const caseStatuses: Record<CaseStatus, { label: string; tone: string }> =
  {
    collecting: { label: "资料收集中", tone: "amber" },
    review: { label: "待审核", tone: "blue" },
    archived: { label: "已归档", tone: "green" },
  };
