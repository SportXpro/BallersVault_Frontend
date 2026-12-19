"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { shortAddress } from "../lib/format";
import { useSession } from "../lib/session";

const LINKS = [
  { href: "/players", label: "Players" },
  { href: "/funds", label: "Funds" },
  { href: "/ledger", label: "Ledger" },
  { href: "/directory", label: "Directory" },
  { href: "/dashboard", label: "Dashboard" },
] as const;

export function Header() {
  const path = usePathname();
  const s = useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="header">
      <div className="container headerInner">
        <Link href="/" className="brand" aria-label="BallersVault home">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2 4 7v8c0 7.5 5.1 13.4 12 15 6.9-1.6 12-7.5 12-15V7z" fill="#e8a900" />
            <circle cx="16" cy="15" r="6" fill="#073d27" />
            <path d="m16 11 2 3-2 4-2-4z" fill="#e8a900" />
          </svg>
          Ballers<span>Vault</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path.startsWith(l.href) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="walletArea">
          {s.address === null ? (
            <div className="walletMenu">
              <button
                className="btn"
                data-variant="gold"
                aria-expanded={open}
                onClick={() => {
                  setOpen(!open);
                }}
              >
                Connect wallet
              </button>
              {open && (
                <ul>
                  {s.wallets.map((w) => (
                    <li key={w.id}>
                      <button
                        onClick={() => {
                          setOpen(false);
                          void s.connect(w.id);
                        }}
                      >
                        {w.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {s.token === null ? (
                <button className="btn" data-variant="gold" onClick={() => void s.signIn()}>
                  Sign in
                </button>
              ) : (
                <Link className="btn" data-variant="ghost" href={`/passport/${s.address}`}>
                  My passport
                </Link>
              )}
              <span className="badge" data-tone="gold" title={s.address}>
                {s.me?.role ?? "wallet"} · {shortAddress(s.address)}
              </span>
              <button className="btn" data-variant="ghost" data-size="sm" onClick={s.disconnect}>
                Disconnect
              </button>
            </>
          )}
        </div>
      </div>
      {s.error !== null && (
        <div className="container" style={{ paddingBottom: "0.75rem" }}>
          <div className="notice" data-tone="danger" role="alert">
            {s.error}{" "}
            <button className="btn" data-variant="ghost" data-size="sm" onClick={s.clearError}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      {s.busy !== null && (
        <div className="statusLine" role="status">
          {s.busy}
        </div>
      )}
    </header>
  );
}
