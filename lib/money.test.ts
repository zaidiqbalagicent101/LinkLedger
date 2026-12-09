import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCurrencyMinorUnitExponent } from "./money";

describe("currency minor-unit precision", () => {
  it("uses zero, two, and three decimal places by currency", () => {
    assert.equal(getCurrencyMinorUnitExponent("JPY"), 0);
    assert.equal(getCurrencyMinorUnitExponent("USD"), 2);
    assert.equal(getCurrencyMinorUnitExponent("KWD"), 3);
  });

  it("normalizes currency codes and rejects invalid codes", () => {
    assert.equal(getCurrencyMinorUnitExponent(" kwd "), 3);
    assert.throws(() => getCurrencyMinorUnitExponent("US"), /Invalid currency/);
  });
});