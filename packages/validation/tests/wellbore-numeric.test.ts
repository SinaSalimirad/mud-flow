import { describe, expect, it } from "bun:test";
import {
  wellboreDepthSchema,
  wellboreDiameterSchema,
  wellboreLinearWeightSchema,
  wellboreNumericSchema,
} from "../src";

describe("engineering numeric precision", () => {
  const cases = [
    ["depth", wellboreDepthSchema, 999999.99, 1000000, 1.001],
    ["diameter", wellboreDiameterSchema, 9999.9999, 10000, 1.00001],
    ["linear weight", wellboreLinearWeightSchema, 9999.99, 10000, 1.001],
    ["angle", wellboreNumericSchema(6, 3), 999.999, 1000, 1.0001],
  ] as const;

  for (const [name, schema, maximum, overflow, excessiveScale] of cases) {
    it(`accepts the ${name} storage maximum without rounding`, () => {
      expect(schema.parse(maximum)).toBe(maximum);
    });

    it(`rejects ${name} overflow and excessive decimal precision`, () => {
      expect(schema.safeParse(overflow).success).toBe(false);
      expect(schema.safeParse(-overflow).success).toBe(false);
      expect(schema.safeParse(excessiveScale).success).toBe(false);
    });

    it(`rejects non-finite and coerced ${name} values`, () => {
      for (const value of [
        NaN,
        Infinity,
        -Infinity,
        null,
        "",
        "1",
        true,
        false,
      ]) {
        expect(schema.safeParse(value).success).toBe(false);
      }
    });
  }

  it("accepts fractional oilfield diameters and ordinary decimal fractions", () => {
    for (const value of [9.625, 8.0625, 0.1, 0.29, 1e-4]) {
      expect(wellboreDiameterSchema.parse(value)).toBe(value);
    }
  });

  it("counts scientific-notation decimal places without accepting precision loss", () => {
    expect(wellboreDiameterSchema.safeParse(1e-7).success).toBe(false);
    expect(wellboreDiameterSchema.safeParse(1.234e-4).success).toBe(false);
    expect(wellboreDiameterSchema.safeParse(0.1 + 0.2).success).toBe(false);
    expect(wellboreDepthSchema.parse(1e5)).toBe(100000);
  });
});
