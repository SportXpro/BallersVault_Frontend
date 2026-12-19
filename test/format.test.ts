import { scValToNative } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";

import { arg, explainError } from "../src/lib/contract";

import { formatUsdc, parseUsdc, percent } from "../src/lib/format";

describe("USDC amounts", () => {
  it("parses decimal input into stroops exactly", () => {
    expect(parseUsdc("25")).toBe(250_000_000n);
    expect(parseUsdc("0.0000001")).toBe(1n);
    expect(parseUsdc("12.5")).toBe(125_000_000n);
    for (const bad of ["", "-1", "1e3", "1.12345678", "abc"]) {
      expect(() => parseUsdc(bad)).toThrow();
    }
  });

  it("formats stroops for display", () => {
    expect(formatUsdc("125000000")).toBe("$12.50");
    expect(formatUsdc(12_345_678_900_000n)).toBe("$1,234,567.89");
    expect(formatUsdc("0")).toBe("$0.00");
  });

  it("computes capped progress", () => {
    expect(percent("50", "100")).toBe(50);
    expect(percent("150", "100")).toBe(100);
    expect(percent("1", "0")).toBe(0);
  });
});

describe("contract arguments", () => {
  it("encodes hashes as 32 raw bytes", () => {
    const hex = "ab".repeat(32);
    const v = scValToNative(arg.bytes32(hex)) as Uint8Array;
    expect(v.length).toBe(32);
    expect(v[0]).toBe(0xab);
    expect(() => arg.bytes32("xyz")).toThrow();
  });

  it("encodes integers with the contract's types", () => {
    expect(scValToNative(arg.u64("18446744073709551615"))).toBe(18446744073709551615n);
    expect(scValToNative(arg.i128(10n))).toBe(10n);
    expect(scValToNative(arg.enumU32(3))).toBe(3);
    expect(scValToNative(arg.none())).toBeNull();
  });

  it("maps contract error codes to plain messages", () => {
    expect(explainError("HostError: Error(Contract, #21)").message).toMatch(
      /not approved for this fund/,
    );
    expect(explainError("HostError: Error(Contract, #999)").code).toBe(999);
  });
});
