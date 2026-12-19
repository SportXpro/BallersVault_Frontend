import Link from "next/link";

export default function NotFound() {
  return (
    <div className="stack">
      <h1>Not found</h1>
      <p className="muted">That page, player or fund does not exist.</p>
      <Link href="/">Back to BallersVault</Link>
    </div>
  );
}
