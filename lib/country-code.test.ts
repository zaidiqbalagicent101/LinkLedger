import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { publisherCountryCode } from "./country-code";

describe("publisher country normalization", () => {
  it("normalizes country names and ISO codes", () => {
    assert.equal(publisherCountryCode("India"), "IN");
    assert.equal(publisherCountryCode("US"), "US");
    assert.equal(publisherCountryCode("IND"), "IN");
  });

  it("rejects profile values that are not recognizable country identifiers", () => {
    assert.throws(() => publisherCountryCode("Unknown Place"), /recognized country/);
  });
});