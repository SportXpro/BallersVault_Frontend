# BallersVault

_Fund the journey. Verify the progress. Never own the player._

**BallersVault** is an open-source, proof-of-impact sponsorship protocol for young footballers, built on Stellar and Soroban. This repository is the **web app**.

Talented young players often need small amounts of money: boots, academy training, transport to a trial. Sponsors want to help, but they need to know the money reached the player's development and wasn't diverted. BallersVault makes every contribution:

- **Purpose-locked.** A sponsor gives USDC to a fund for one player and one purpose. It can only be paid to a registered supplier approved for that purpose, or refunded to sponsors if the fund is cancelled. The player, the academy and the platform can't withdraw it.
- **Independently verified.** The academy requests a purchase, the supplier attaches an invoice, and independent verifiers (who are never the academy or the supplier) approve it. A dispute window follows before the contract pays the supplier.
- **Recorded as impact, not ownership.** Every sponsor gets a non-transferable **Sponsor Impact Passport** ("4 players supported, 36 training sessions funded, 2 trial journeys, 5 equipment purchases verified") with an on-chain receipt for each payment. There is no stake in any player and no share of future earnings.
- **Proof of progress.** Academies propose milestones (a training block, a tournament, a professional trial, a scouting assessment), and independent verifiers attest them. Only evidence fingerprints go on-chain.
- **Safe for minors.** Players under 18 need recorded guardian consent before they can be funded. Their public profile shows a first name, initial, age band and region only. Identity checks are private.

## The system

| Repository                              | Role                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `BallersVault_Contract`                 | Soroban contract: escrow, purpose lock, approvals, disputes, milestones, passports |
| `BallersVault_Backend`                  | API and indexer: private records, documents, SEP-10 auth, chain mirror             |
| **`BallersVault_Frontend`** (this repo) | Web app: discovery, funding, dashboards, passport                                  |
| `BallersVault_Mobile`                   | Expo app: browse, passport, field uploads of invoices and evidence                 |

```
 Browser ──SEP-10 / REST──▶ Backend ──▶ PostgreSQL
    │                          ▲
    └─ wallet-signed Soroban ──┼──▶ ballers-vault contract (Stellar)
       transactions            └── indexer reads contract events
```

The web app signs every contract call with the user's own wallet: Freighter, Albedo, xBull or LOBSTR. The backend never holds user keys.

## Pages

| Route                       | Who                 | What                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                         | everyone            | How it works, live totals, open funds, safeguards for minors                                                                                                                                                                                                                                                                                                                                                                      |
| `/players`, `/players/[id]` | everyone            | Verified players (redacted for minors), their funds and verified milestones                                                                                                                                                                                                                                                                                                                                                       |
| `/funds`, `/funds/[id]`     | everyone / sponsors | Fund progress, where the money went (supplier, invoice hash, approvals, transaction). Contribute, dispute during the window, release after it, claim refunds, record impact on the on-chain passport                                                                                                                                                                                                                              |
| `/passport/[address]`       | everyone            | Sponsor Impact Passport and verified receipts                                                                                                                                                                                                                                                                                                                                                                                     |
| `/ledger`                   | everyone            | Every indexed contract event                                                                                                                                                                                                                                                                                                                                                                                                      |
| `/directory`                | everyone            | Registered academies, verifiers and suppliers                                                                                                                                                                                                                                                                                                                                                                                     |
| `/dashboard`                | signed in           | Role-based work: **academy** (register players privately, upload guardian consent, open funds, request purchases, propose milestones, close or cancel), **verifier** (verify identity and consent, approve or reject purchases after reviewing invoices, attest milestones), **supplier** (upload and attach invoices), **admin** (register and deactivate roles, resolve disputes, settings, pause). Every role can pair a phone |

## Run locally

Requires Node 22+, a running backend and, for on-chain actions, a deployed contract.

```bash
npm ci
cp .env.example .env.local     # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CONTRACT_ID, network settings
npm run dev                    # http://localhost:3000
```

Without `NEXT_PUBLIC_CONTRACT_ID`, every page still renders, but contract actions are disabled with an explanation.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Responses carry a strict, nonce-based Content Security Policy (`src/proxy.ts`, `src/config/content-security-policy.ts`). It only allows connections to the API and the Soroban RPC.

## Structure

```
src/app/                 routes (server components fetch the API; dashboard is client-side)
src/components/          ui primitives, Header (wallet + sign-in), FundActions, dashboard/<role>
src/lib/                 api client, contract invocation + error mapping, session (wallet + SEP-10), formatting, types
src/wallets/stellar/     direct wallet adapters with signed-transaction verification
src/config/              network config and CSP
```

## Contributing

See [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md). Report security issues privately ([.github/SECURITY.md](.github/SECURITY.md)).

## License

MIT, see [LICENSE](LICENSE).
