import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card p-[26px]">
      <h1 className="h2 mb-3">Page not found</h1>
      <p className="m-0 text-fg-soft">
        That page doesn’t exist. Head back to the{" "}
        <Link href="/" className="link">
          Overview
        </Link>
        .
      </p>
    </div>
  );
}
