/**
 * Public runtime configuration. Everything here is safe to ship to the browser.
 *
 * NEXT_PUBLIC_* values are inlined at build time; defaults target Stellar Testnet and a local API.
 */
const env = (value: string | undefined, fallback: string) =>
  value !== undefined && value.trim() !== "" ? value.trim() : fallback;

const passphrase = env(
  process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE,
  "Test SDF Network ; September 2015",
);
const isMainnet = passphrase === "Public Global Stellar Network ; September 2015";

export const NETWORK = {
  name: isMainnet ? "Stellar Mainnet" : "Stellar Testnet",
  networkPassphrase: passphrase,
  albedoNetwork: isMainnet ? "public" : "testnet",
  rpcUrl: env(process.env.NEXT_PUBLIC_STELLAR_RPC_URL, "https://soroban-testnet.stellar.org"),
  /** ballers-vault contract id (C...). Empty until a deployment is configured. */
  contractId: env(process.env.NEXT_PUBLIC_CONTRACT_ID, ""),
  explorerTx: env(
    process.env.NEXT_PUBLIC_EXPLORER_TX_URL,
    isMainnet
      ? "https://stellar.expert/explorer/public/tx/"
      : "https://stellar.expert/explorer/testnet/tx/",
  ),
} as const;

/** Browser-facing API base URL. Server components may use a private URL (API_URL) instead. */
export const PUBLIC_API_URL = env(process.env.NEXT_PUBLIC_API_URL, "http://localhost:8080");

/** USDC on Stellar uses 7 decimal places (stroops). */
export const USDC_DECIMALS = 7;

/** Origins the browser may contact: API, Soroban RPC, and wallet popups. */
export const BROWSER_RESOURCE_ORIGINS = {
  connect: [new URL(PUBLIC_API_URL).origin, new URL(NETWORK.rpcUrl).origin],
  wallet: ["https://albedo.link", "https://wallet.xbull.app"],
};
