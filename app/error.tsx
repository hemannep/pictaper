"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="container prose-page"><h1>Something went wrong</h1><p>Try reopening the page.</p>
    <button className="button primary" onClick={reset}>Try again</button>
  </div>;
}
