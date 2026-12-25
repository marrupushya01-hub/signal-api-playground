import test from "node:test";
import assert from "node:assert/strict";
import { parseCurl } from "./curlParser.js";
import { generateCurl } from "./codeGenerators.js";

test("a leading header is not mistaken for the URL", () => {
  const r = parseCurl("curl -H 'Accept: application/json' https://example.com");
  assert.equal(r.url, "https://example.com");
  assert.equal(r.headers[0].value, "application/json");
});

test("double quotes and flags inside a body are literal", () => {
  const r = parseCurl('curl -d "text=-X PUT" "https://example.com"');
  assert.equal(r.url, "https://example.com");
  assert.equal(r.method, "POST");
  assert.equal(r.body, "text=-X PUT");
});

test("export and reimport multiline JSON with an apostrophe", () => {
  const request = { method: "PATCH", url: "https://example.com", body: JSON.stringify({name: "O'Neil"}),
    headers: [{key: "X-Time", value: "11:30", enabled: true}] };
  const r = parseCurl(generateCurl(request));
  assert.equal(r.body, request.body);
  assert.equal(r.method, request.method);
  assert.equal(r.headers[0].value, "11:30");
});

test("reject incomplete commands", () => {
  for (const cmd of ["curl -H 'X: a'", "curl 'unfinished", "curl https://example.com -d"]) {
    assert.equal(parseCurl(cmd), null);
  }
});
