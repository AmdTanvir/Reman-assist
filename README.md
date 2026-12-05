# REMAN Assist – web prototype

Clickable prototype of **REMAN Assist**, a remanufactured electric A/C compressor sold with the know-how a garage needs to diagnose it, fit it and return it.
Built by **Team 15 (Grenoble INP – UGA)** for the **Reman Challenge 2026, Part 2**.

> All vehicles, VINs, references, serial numbers, prices and measured values are illustrative.

## What you can try

| Page | What it shows |
|---|---|
| `index.html` | Landing page with a public "is the compressor really the problem?" check |
| `app.html#/job` | One complete garage job in five steps: VIN look-up and driver quote → fault check in carmaker order → order through the distributor → installation checklist and logging (3-year warranty) → core return and deposit credit |
| `app.html#/owner` | Garage-owner dashboard: jobs kept, first-time fix, certified staff, business-case calculator |
| `app.html#/distributor` | Distributor view: stock advice, margin per unit, money case, core returns |
| `app.html#/academy` | Training module *e-Compressor Essentials*: four lessons, a 5-question test and a certificate |

Search by full VIN, the last 6–8 characters of a VIN, a number plate (e.g. `AB-123-CD`), an OE number (e.g. `88370-47033`) or our reference (e.g. `RA-TY-0047`). Spaces, dashes and lower case are accepted. Completed steps in the step bar are clickable.

Suggested demo path: pick the **Toyota Prius** chip → *Run the fault check* → click **Fill sample values** (or enter 119 Ω and 0.3 Ω, mark the others OK and choose **Burnt oil**) → order → tick the checklist, add both photos, enter 250 MΩ, pass, pass, 6.5 °C → log the job → sign the core-return declaration → move the status to *Deposit credited* → open the owner dashboard.

The demo keeps its progress in the browser (localStorage). Use **Reset demo** in the yellow bar to start again.

## Tech

Plain HTML, CSS and JavaScript (ES modules). No build step and no dependencies. Inter is loaded from Google Fonts with a system-font fallback.

```
index.html        landing page
app.html          app shell (hash routing)
css/styles.css    all styles
js/data.js        prototype data: prices, vehicles, fault-check steps, lessons, quiz
js/app.js         views and interactions
assets/favicon.svg
```

## Run locally

ES modules need a local web server (opening the file directly will not work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy on Vercel

1. Push these files to the root of the GitHub repository.
2. In Vercel: **Add New… → Project → Import** the repository.
3. Framework preset: **Other**. Leave the build command and output directory empty.
4. Deploy. The site is served as static files.

## Prices used (ex VAT, illustrative)

Trade price €490 · distributor buy price €395 (19% margin) · core deposit €170 · expert session €39 (no fix, no fee) · REMAN Assist Pro €590 per site per year.
