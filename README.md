# Clean Water Sentinel

Clean Water Sentinel detects contamination-like anomalies in low-cost water sensor streams. It combines robust statistics, trend detection, and rainfall context to identify cases that deserve operator attention.

## Why It Matters

Small communities often lack expensive real-time monitoring infrastructure. Early anomaly detection can help trigger confirmatory sampling and public-health advisories before contamination spreads.

## Technical Highlights

- Median absolute deviation and robust z-scores for noisy field sensors.
- EWMA trend detection for sudden turbidity changes.
- Multi-signal scoring across pH, turbidity, conductivity, chlorine residual, and rainfall.
- Severity levels mapped to suggested operational actions.

## Run

```bash
npm test -- projects/clean-water-sentinel
```

## Next Steps

- Add sensor drift correction.
- Integrate real rainfall and watershed topology data.
- Benchmark against labeled water-quality incidents.

## Install

```bash
npm install
npm test
npm run typecheck
```

## Repository Notes

This repository is intentionally standalone. The small `src/core` folder contains shared math, graph, geo, and optimization helpers needed by this project so it can be cloned and reviewed independently.
