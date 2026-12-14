import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSiteConfiguration, parseSiteOrigin } from "../lib/seo/config.mjs";
import { availableTools } from "../lib/registry.ts";
import { guides } from "../lib/content.ts";

test("canonical site configuration only accepts a public HTTPS origin", () => {
  assert.equal(parseSiteOrigin("https://pictaper.example/"), "https://pictaper.example");
  for (const invalid of ["", "https://localhost", "https://pictaper.example/path", "https://127.0.0.1",
    "http://pictaper.example", "https://user:p@pictaper.example", "https://pictaper.example/?a=1"]) {
    assert.equal(parseSiteOrigin(invalid), null);
  }
});

test("production requires a valid origin while explicit preview can build without one", () => {
  const previous = { SITE_ENV: process.env.SITE_ENV, SITE_URL: process.env.SITE_URL };
  delete process.env.SITE_URL;
  try {
    process.env.SITE_ENV = "production";
    assert.throws(() => assertSiteConfiguration(), /SITE_URL/);
    process.env.SITE_ENV = "preview";
    assert.doesNotThrow(() => assertSiteConfiguration());
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test("available registry entries have unique metadata, linked guides and valid relationships", () => {
  for (const key of ["slug", "title", "heading", "description"]) {
    assert.equal(new Set(availableTools.map((tool) => tool[key])).size, availableTools.length);
  }
  for (const tool of availableTools) {
    assert.match(tool.slug, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(tool.how.every(Boolean));
    assert.ok(guides.some((guide) => guide.slug === tool.guide));
    assert.ok(tool.related.every((slug) => slug !== tool.slug && availableTools.some((related) => related.slug === slug)));
  }
});
