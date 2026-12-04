# CTI Analyzer

Multilingual cyber-threat-intelligence platform: upload threat reports in **English, Hindi, Tamil,
Telugu, Bengali, or Kannada**, and get structured CTI (IPs, domains, URLs, hashes, CVEs, filenames,
malware, threat actors, ATT&CK IDs), cross-report correlation, an explainable severity score, and
a consolidated export in the language of your choice.

## Run it (one server, one link)

Requires **Node.js 18+**. In a terminal inside this folder:

```powershell
npm run install:all
npm run build
npm start
```

Open **http://localhost:4000**.

> Re-run `npm run build` whenever you change code, then `npm start` again.
> Try it immediately with the six files in `sample-reports/` (one per language, sharing indicators
> so the correlation graph lights up).

Live-reload development (two processes, optional): `npm run dev`, then open http://localhost:5173.

## What's in this version

| Area | What you get |
|---|---|
| **Dashboard** | Each analysis shows its **name, date and time**, with a **trash button to delete it individually** (asks to confirm first). |
| **Translation** | Real translation via the free MyMemory service (no key). Non-English files are translated to English for analysis; **Export translates the narrative into the language you pick** and labels the file accordingly. Indicator values are never translated. |
| **AI assistant** | Floating chat button (bottom-right, every page). Explains every dashboard, pipeline step, entity type, extraction, correlation, severity, translation, and more. |
| **Correlation 2D** | Files are hubs; connected dots are indicators shared across reports. Hover to highlight, click for details, zoom / fit / re-arrange buttons. |
| **Correlation 3D** | Rebuilt with explicit sizing; if your browser blocks WebGL it now says so clearly (with a retry) instead of showing a blank box. |
| **Background** | Full-screen animated Earth (night-side city lights) + round stars, modelled on your reference image. Every click spawns a glowing ripple. |
| **Settings** | Saving severity thresholds now **re-scores the analysis immediately**. |
| **Bug fixes** | Filename extraction no longer swallows whole sentence fragments; chatbot matches whole words only. |

## Honest limits (please read)

- **Translation quality/limits.** The free service is rate-limited (roughly 5,000 words/day per IP) and
  is "good enough for a working demo", not professional grade. If it is busy or offline, the original
  text is kept instead of failing. Export shows a note and may take a few seconds for non-English output.
- **Indicator protection relies on the translator leaving placeholders alone.** Indicators are swapped
  for tokens like `XCTITOKEN0X` before translation and restored after. That works with the free service
  in practice but is not guaranteed by it; the backend logs a warning if a token ever comes back altered.
- **No trained ML model.** Extraction is regex + a built-in dictionary of ~28 malware and ~19 threat-actor
  names; language detection is script-based. Names outside the dictionary are not detected. Confidence
  scores are fixed per method, not statistically calibrated.
- **The assistant is an FAQ engine**, not a language model. It answers the topics it knows and says so otherwise.
- **Storage is in memory** — restarting the server clears all analyses (the dashboard tells you if so).
- **No OCR**: scanned images / image-only PDFs have no text to read. Supported: `.txt .pdf .docx .csv .log`.
- **Not the Python stack** from the "recommended stack" table (FastAPI, spaCy, NLLB-200, Celery, Redis,
  Tesseract). Those need multi-GB model downloads and extra servers; this build keeps one Node process
  that you can run with three commands. Each has a marked `PLUG-IN POINT` in `backend/src/services/`.

## Troubleshooting

- **Port 4000 busy** → set `PORT=4001` in `backend/.env` (copy `.env.example`) and rebuild/restart.
- **3D view shows an error** → enable hardware acceleration in your browser, or use 2D.
- **"Analysis not found"** after a restart → expected; start a new analysis.
- **Export in Tamil/Hindi/etc. looks untranslated** → the free service was rate-limited; wait and retry.

## Layout

```
backend/   Express + TypeScript API (routes/, services/ = pipeline stages, store.ts)
frontend/  React + TypeScript + Vite + Tailwind UI
sample-reports/  six ready-to-upload test files
```
