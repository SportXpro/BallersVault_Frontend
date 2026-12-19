/** What a wallet signature is being requested for, checked before the wallet is asked. */
export interface WalletApprovalProvenance {
  account: string;
  network: string;
  operation: "sign-in" | "contract-call";
}
