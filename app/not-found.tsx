import Link from "next/link";
export default function NotFound() {
  return <div className="container prose-page"><h1>Page not found</h1><p>Find the image tool you need in the directory.</p>
    <Link className="button primary" href="/tools">Browse image tools</Link>
  </div>;
}
