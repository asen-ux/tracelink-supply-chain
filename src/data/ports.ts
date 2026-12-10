/** Future server integrations. These are contracts, not connected services. */
export interface LogisticsPort {
  listProjects(): Promise<{ id: string; name: string }[]>;
  listPurchaseOrders(
    projectId: string,
  ): Promise<{ id: string; supplierId: string }[]>;
  listShipments(
    poId: string,
  ): Promise<{ id: string; packingListIds: string[]; etd: string }[]>;
  getLatestPackingList(
    poId: string,
    shipmentId: string,
  ): Promise<{ fileId: string; syncedAt: string; version: string }>;
}
export interface SapPort {
  getBom(
    poId: string,
    shipmentId: string,
  ): Promise<{
    version: string;
    materials: { code: string; type: string; name: string }[];
  }>;
}
export interface NotificationPort {
  enqueue(event: {
    id: string;
    type: "story.submitted" | "case.created";
    objectId: string;
    recipients: string[];
  }): Promise<void>;
}
export interface EvidencePort {
  requestUpload(input: {
    objectType: "story" | "case";
    objectId: string;
    filename: string;
    mimeType: string;
    size: number;
  }): Promise<{ fileId: string; uploadUrl: string }>;
  confirmUpload(
    fileId: string,
  ): Promise<{ status: "quarantined" | "ready" | "rejected" }>;
}
