/** Response shapes of the BallersVault API (BallersVault_Backend/src/modules). Amounts are stroop strings. */

export type Category = "equipment" | "training" | "travel" | "trial" | "medical" | "education";
export type FundStatus = "open" | "closed" | "cancelled";
export type RequestStatus =
  | "awaiting_invoice"
  | "awaiting_approval"
  | "approved"
  | "disputed"
  | "released"
  | "rejected"
  | "cancelled";
export type MilestoneKind =
  "training_block" | "tournament" | "professional_trial" | "scouting_assessment";
export type MilestoneStatus = "pending" | "verified" | "rejected";
export type Role = "academy" | "supplier" | "verifier" | "admin" | "sponsor";

export interface PublicPlayer {
  id: string;
  displayName: string;
  isMinor: boolean;
  ageBand: string;
  position: string;
  region: string;
  bio: string;
  academy: { address: string; name: string | null };
  chainPlayerId: string | null;
  registeredOnChain: boolean;
  verified: boolean;
  guardianConsentRecorded: boolean;
}

export interface PrivatePlayer extends PublicPlayer {
  publicName: string;
  legalName: string;
  dateOfBirth: string;
  registeredAsMinor: boolean;
  guardian: { name: string; contact: string | null; relationship: string | null } | null;
  profileHash: string;
  verifiedBy: string | null;
}

export interface Fund {
  id: string;
  chainPlayerId: string;
  academy: string;
  category: Category;
  status: FundStatus;
  target: string;
  raised: string;
  committed: string;
  released: string;
  refunded: string;
  available: string;
  sponsorCount: number;
  metadataHash: string;
  title: string | null;
  story: string | null;
  createdAt: string;
}

export interface PurchaseRequest {
  id: string;
  fundId: string;
  academy: string;
  supplier: string;
  supplierName: string | null;
  amount: string;
  units: number;
  category: Category;
  status: RequestStatus;
  approvals: number;
  detailsHash: string;
  description: string | null;
  items: { name: string; quantity: number; unitPrice?: string }[] | null;
  invoiceHash: string | null;
  releasableAt: number;
  createdLedger: number;
  releasedLedger: number | null;
  releasedTx: string | null;
  approvedByMe?: boolean;
}

export interface Milestone {
  id: string;
  chainPlayerId: string;
  academy: string;
  kind: MilestoneKind;
  status: MilestoneStatus;
  evidenceHash: string;
  verifier: string | null;
  reasonHash: string | null;
  createdLedger: number;
  decidedLedger: number | null;
}

export interface Dispute {
  id: string;
  requestId: string;
  openedBy: string;
  reasonHash: string;
  reason: string | null;
  resolved: boolean;
  upheld: boolean | null;
  resolutionHash: string | null;
  decision: string | null;
}

export interface Passport {
  sponsor: string;
  displayName: string | null;
  playersSupported: number;
  fundsSupported: number;
  totalContributed: string;
  totalRefunded: string;
  equipmentPurchasesVerified: number;
  trainingSessionsFunded: number;
  trialJourneysFunded: number;
  otherPurchasesVerified: number;
  receipts: {
    requestId: string;
    fundId: string;
    fundTitle: string | null;
    category: Category;
    units: number;
    amount: string;
    supplier: string;
    supplierName: string | null;
    invoiceHash: string | null;
    releasedLedger: number;
    releasedTx: string | null;
  }[];
}

export interface Me {
  address: string;
  role: Role;
  categories: number;
  scope: "web" | "mobile";
  displayName: string | null;
  organization: string | null;
  email: string | null;
}

export interface DocumentMeta {
  id: string;
  kind: string;
  sha256: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  playerId: string | null;
  uploadedBy: string;
  createdAt: string;
}

export interface Stats {
  totalRaised: string;
  totalReleased: string;
  verifiedPlayers: number;
  sponsors: number;
  verifiedPurchases: number;
  verifiedMilestones: number;
}

export interface DirectoryEntry {
  address: string;
  role: "academy" | "supplier" | "verifier";
  categories: Category[];
  name: string | null;
  country: string | null;
  website: string | null;
  metadataHash: string;
}

export interface ActivityEvent {
  id: string;
  ledger: number;
  closedAt: string;
  txHash: string;
  name: string;
  data: Record<string, unknown>;
}
