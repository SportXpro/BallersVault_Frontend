"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="stack">
      <h1>Something went wrong</h1>
      <p className="muted">
        The page could not load. Your funds are unaffected; nothing was submitted.
      </p>
      <div>
        <button className="btn" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
