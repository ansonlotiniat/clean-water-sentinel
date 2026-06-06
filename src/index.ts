import { ewma, mean, robustZScore, zScore } from "./core/index";

export interface WaterReading {
  siteId: string;
  timestamp: string;
  ph: number;
  turbidityNtu: number;
  conductivityUsCm: number;
  chlorineMgL: number;
  rainfallMm: number;
}

export interface WaterAlert {
  siteId: string;
  timestamp: string;
  severity: "watch" | "warning" | "critical";
  anomalyScore: number;
  drivers: string[];
  recommendedAction: string;
}

export function detectWaterAnomalies(readings: readonly WaterReading[]): WaterAlert[] {
  const bySite = new Map<string, WaterReading[]>();
  for (const reading of readings) {
    const site = bySite.get(reading.siteId) ?? [];
    site.push(reading);
    bySite.set(reading.siteId, site);
  }

  const alerts: WaterAlert[] = [];
  for (const [siteId, siteReadings] of bySite) {
    const ordered = [...siteReadings].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const turbidityTrend = ewma(ordered.map((reading) => reading.turbidityNtu));
    ordered.forEach((reading, index) => {
      if (index < 5) return;
      const baseline = ordered.slice(Math.max(0, index - 14), index);
      const drivers: string[] = [];
      const phDeviation = Math.max(Math.abs(reading.ph - 7.4) - 0.6, 0);
      const turbidityScore = Math.max(0, robustZScore(reading.turbidityNtu, baseline.map((item) => item.turbidityNtu))) / 5;
      const conductivityScore = Math.abs(zScore(reading.conductivityUsCm, baseline.map((item) => item.conductivityUsCm))) / 4;
      const chlorineDrop = Math.max(0, mean(baseline.map((item) => item.chlorineMgL)) - reading.chlorineMgL) / 1.2;
      const rainAmplifier = reading.rainfallMm > 20 ? 0.18 : 0;
      const trendJump = Math.max(0, (turbidityTrend[index] ?? 0) - (turbidityTrend[index - 1] ?? 0)) / 25;

      if (phDeviation > 0.1) drivers.push("pH moved outside stable operating band");
      if (turbidityScore > 0.45 || trendJump > 0.2) drivers.push("turbidity rose above site baseline");
      if (conductivityScore > 0.35) drivers.push("conductivity shifted unusually");
      if (chlorineDrop > 0.25) drivers.push("chlorine residual dropped");
      if (rainAmplifier > 0) drivers.push("heavy rainfall increases contamination risk");

      const anomalyScore = round(Math.min(1, phDeviation / 2 + turbidityScore + conductivityScore + chlorineDrop + rainAmplifier + trendJump));
      if (anomalyScore >= 0.35) {
        alerts.push({
          siteId,
          timestamp: reading.timestamp,
          severity: anomalyScore >= 0.78 ? "critical" : anomalyScore >= 0.55 ? "warning" : "watch",
          anomalyScore,
          drivers,
          recommendedAction:
            anomalyScore >= 0.78
              ? "issue boil-water advisory and dispatch field sampling"
              : anomalyScore >= 0.55
                ? "dispatch confirmatory sampling within 6 hours"
                : "increase sensor sampling frequency and notify operator"
        });
      }
    });
  }

  return alerts.sort((a, b) => b.anomalyScore - a.anomalyScore);
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
