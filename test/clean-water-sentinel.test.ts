import { describe, expect, it } from "vitest";
import { detectWaterAnomalies, type WaterReading } from "../src/index";

describe("clean-water-sentinel", () => {
  it("detects a contamination-like spike after stable baseline", () => {
    const baseline: WaterReading[] = Array.from({ length: 8 }, (_, index) => ({
      siteId: "well-7",
      timestamp: `2026-01-${String(index + 1).padStart(2, "0")}`,
      ph: 7.3,
      turbidityNtu: 1.8,
      conductivityUsCm: 410,
      chlorineMgL: 1.1,
      rainfallMm: 1
    }));
    const alerts = detectWaterAnomalies([
      ...baseline,
      {
        siteId: "well-7",
        timestamp: "2026-01-09",
        ph: 6.1,
        turbidityNtu: 28,
        conductivityUsCm: 610,
        chlorineMgL: 0.2,
        rainfallMm: 34
      }
    ]);

    expect(alerts[0]?.severity).toBe("critical");
    expect(alerts[0]?.drivers).toContain("heavy rainfall increases contamination risk");
  });
});
