import {
  Address,
  BASE_FEE,
  Contract,
  nativeToScVal,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";

import { NETWORK } from "../config/network";

/**
 * Calls into the ballers-vault contract: build -> simulate (prepare) -> wallet signs -> submit ->
 * wait for the ledger. Nothing is ever submitted without the user's wallet signature, and an
 * uncertain outcome is reported, never retried automatically.
 */

/** Messages for the contract's `Error` codes (crates/ballers-vault/src/errors.rs). */
export const CONTRACT_ERRORS: Record<number, string> = {
  1: "The contract is already initialised.",
  2: "The contract is not initialised.",
  3: "You are not allowed to do this.",
  4: "BallersVault is paused by the admin. Disputes and refunds still work.",
  5: "Enter an amount greater than zero.",
  6: "That configuration is outside the allowed range.",
  7: "That address already holds a different role.",
  8: "That address has no active BallersVault role.",
  9: "That address has a different role than this action needs.",
  10: "The admin cannot hold a participant role.",
  11: "Player not found on-chain.",
  12: "The player has not been verified yet.",
  13: "Players under 18 need recorded guardian consent.",
  14: "The player is already verified.",
  15: "Fund not found.",
  16: "This fund is not accepting contributions.",
  17: "That would take the fund past its target.",
  18: "This fund was cancelled.",
  19: "Cancel or settle the fund's open requests first.",
  20: "The fund does not have enough unreserved money for this request.",
  21: "That supplier is not approved for this fund's category.",
  22: "This fund has reached its request limit.",
  23: "Request not found.",
  24: "The request is not in a state that allows this.",
  25: "You already approved this request.",
  26: "The dispute window has closed.",
  27: "The dispute window is still open; payment releases after it closes.",
  28: "Only the fund's sponsors, verifiers or the admin can dispute.",
  29: "Dispute not found.",
  30: "That dispute is already resolved.",
  31: "You have not sponsored this fund.",
  32: "You already claimed your refund.",
  33: "There is nothing to refund.",
  34: "Milestone not found.",
  35: "That milestone was already decided.",
  36: "There is no pending admin handover.",
  37: "The numbers overflowed. Try a smaller amount.",
  38: "Only the player's academy can do this.",
  39: "Only the supplier named on the request can attach its invoice.",
  40: "Refunds open only after a fund is cancelled.",
};

export class ContractCallError extends Error {
  constructor(
    message: string,
    readonly code: number | null = null,
    readonly txHash: string | null = null,
  ) {
    super(message);
    this.name = "ContractCallError";
  }
}

export function explainError(raw: string): ContractCallError {
  const m = /Error\(Contract, #(\d+)\)/.exec(raw);
  if (m?.[1] !== undefined) {
    const code = Number(m[1]);
    return new ContractCallError(
      CONTRACT_ERRORS[code] ?? `The contract refused (code ${code}).`,
      code,
    );
  }
  if (/Account not found|getAccount/i.test(raw)) {
    return new ContractCallError(
      `Your account does not exist on ${NETWORK.name} yet. Fund it with XLM first.`,
    );
  }
  if (/trustline|balance|insufficient/i.test(raw)) {
    return new ContractCallError("Your USDC balance or trustline is not sufficient for this.");
  }
  return new ContractCallError(raw.length > 240 ? `${raw.slice(0, 240)}…` : raw);
}

// ---- argument encoding --------------------------------------------------------------------

export const arg = {
  address: (a: string) => new Address(a).toScVal(),
  u32: (n: number) => nativeToScVal(n, { type: "u32" }),
  u64: (n: string | number | bigint) => nativeToScVal(BigInt(n), { type: "u64" }),
  i128: (n: string | bigint) => nativeToScVal(BigInt(n), { type: "i128" }),
  bool: (b: boolean) => xdr.ScVal.scvBool(b),
  bytes32: (hex: string) => {
    if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error("Expected a 32-byte hex hash.");
    const bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return nativeToScVal(bytes, { type: "bytes" });
  },
  none: () => xdr.ScVal.scvVoid(),
  /** `#[contracttype] #[repr(u32)]` enums (Category, Role, MilestoneKind) travel as u32. */
  enumU32: (n: number) => nativeToScVal(n, { type: "u32" }),
};

export type Signer = (unsignedXdr: string) => Promise<string>;

export interface CallResult {
  txHash: string;
  value: unknown;
}

export function contractConfigured(): boolean {
  return NETWORK.contractId !== "";
}

export async function invoke(
  method: string,
  args: xdr.ScVal[],
  source: string,
  sign: Signer,
  onStatus?: (s: string) => void,
): Promise<CallResult> {
  if (!contractConfigured()) {
    throw new ContractCallError("No contract is configured. Set NEXT_PUBLIC_CONTRACT_ID.");
  }
  const server = new rpc.Server(NETWORK.rpcUrl);
  onStatus?.("Preparing transaction…");
  let prepared;
  try {
    const account = await server.getAccount(source);
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: NETWORK.networkPassphrase,
    })
      .addOperation(new Contract(NETWORK.contractId).call(method, ...args))
      .setTimeout(180)
      .build();
    prepared = await server.prepareTransaction(tx);
  } catch (e) {
    throw explainError(e instanceof Error ? e.message : String(e));
  }

  onStatus?.("Waiting for your wallet signature…");
  const signedXdr = await sign(prepared.toXdr());
  const signed = TransactionBuilder.fromXdr(signedXdr, NETWORK.networkPassphrase);

  onStatus?.("Submitting to the network…");
  const sent = await server.sendTransaction(signed);
  if (sent.status === "ERROR" || sent.status === "TRY_AGAIN_LATER") {
    throw new ContractCallError(
      "The network did not accept the transaction. Try again.",
      null,
      sent.hash,
    );
  }

  onStatus?.("Waiting for confirmation…");
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const res = await server.getTransaction(sent.hash);
    if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return {
        txHash: sent.hash,
        value: res.returnValue === undefined ? null : scValToNative(res.returnValue),
      };
    }
    if (res.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new ContractCallError("The transaction failed on-chain.", null, sent.hash);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  // Unknown outcome: never resubmit automatically.
  throw new ContractCallError(
    "The network has not confirmed the transaction yet. Check the ledger before trying again.",
    null,
    sent.hash,
  );
}
