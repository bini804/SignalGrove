# SignalGrove

Compare two rolling anomaly detectors on the same time series and inspect the evidence behind each alert.

![SignalGrove chart with five orange alerts among 72 scored readings and a selected spike of 70 above the expected 40.72 to 56.28 range](./preview.png)

**[Download app ZIP](https://github.com/bini804/SignalGrove/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The synthetic sensor data loads automatically and stays on your device.

## Try it

1. Select reading 19. Its value of 70 is 9.67 spreads above the rolling median of 48.5.
2. The first 12 of 84 readings provide history. With the threshold at 3.5, five of the remaining 72 readings trigger alerts.
3. Switch to **Mean and standard deviation**. Four readings now trigger alerts. Inspect reading 22 to see how the earlier spike changed the mean and spread.
4. For a minimal example, use a window of 5 and a minimum spread of 1. Enter `10,10,10,10,10,14` and scan. The final score is 4 with either detector.

## How scoring works

Each point uses only the preceding window. The robust method estimates the center with the median and spread with 1.4826 times the median absolute deviation. The second method uses the mean and population standard deviation. Each method applies the minimum spread before dividing the distance from the center by the spread. A reading triggers an alert only if its absolute score exceeds the threshold.

The chart and table use one-based positions. **Export JSON** includes both scans and their shared flags, with zero-based array indices. The robust scan sorts each window, costing O(n w log w) for n readings and window size w.

Use 5–40 history readings and up to 1,000 ordered numbers with magnitude at most 1,000,000. This local comparison assumes equally spaced samples. Trends, seasonality and past alerts can affect future thresholds. An alert alone does not diagnose a fault.

## Test and extend

Run `node --test test.cjs` from this folder with Node.js 20 or newer. No package installation is needed. See [engine.js](./engine.js) for scoring, [app.js](./app.js) for the chart and controls and [style.css](./style.css) for layout.
