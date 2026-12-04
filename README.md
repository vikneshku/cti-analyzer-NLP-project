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


Scope:
TO BUILD A PREMIUM USER FRIENDLY WEBSITE !

CTI Analyzer website, the target users should be people who need to collect, understand, validate, correlate, and report cyber threat intelligence from reports and documents.
Primary Users
1.	SOC Analysts – Analyze and investigate cyber threats and extracted CTI. 
2.	Threat Intelligence Analysts – Extract, verify, and correlate threat intelligence from multiple reports. 
3.	Cybersecurity Analysts – Analyze suspicious indicators and assess threats. 
4.	Incident Responders – Extract and analyze CTI during cybersecurity incidents. 
Secondary Users
5.	Security Researchers – Research malware, threat actors, vulnerabilities, and attack techniques. 
6.	CERT/CSIRT Teams – Process and correlate threat intelligence from different sources. 
7.	Security Managers / Team Leads – Monitor threat severity, intelligence, and analysis results. 
Tertiary Users
8.	Cybersecurity Students – Learn and experiment with CTI extraction and analysis. 
9.	Academic Researchers – Use the system for cybersecurity and NLP research. 
10.	Cybersecurity Trainers / Educators – Demonstrate CTI analysis and threat-intelligence concepts.


•   SOC Analysts – Analyze and investigate cyber threat intelligence. 
•   Threat Intelligence Analysts – Extract and correlate threat indicators from multiple reports. 
•   Cybersecurity Analysts – Analyze suspicious indicators and assess security threats. 
•   Incident Responders – Extract and analyze indicators during cybersecurity incidents. 
•   Security Researchers – Study malware, threat actors, vulnerabilities, and attack techniques. 
•   CERT/CSIRT Teams – Process and correlate threat intelligence from multiple sources. 
•   Cybersecurity Students – Learn and experiment with CTI extraction and analysis. 
•   Security Managers – Monitor threat information, severity, and summarized intelligence.


UI colors, typography, branding, spacing, and visual styling may be redesigned; the functional architecture and processing rules below are fixed.
1. MASTER ARCHITECTURE
 
Critical rule: every file is processed independently. Raw multilingual documents are never merged into one English document before CTI extraction.
2. MULTILINGUAL PER-FILE ARCHITECTURE 
(example for your understanding)
 
Common Internal Representation means each file is translated/normalized into a common English internal working representation when required. Each file keeps its own identity and its own CTI result. It does NOT mean that source documents are physically combined.
Rule: TRANSLATE SEPARATELY → EXTRACT SEPARATELY → CORRELATE LATER.
3. BATCH + LANGUAGE DECISION TREE
 
4. UNSTRUCTURED → STRUCTURED CTI
 
5. FUNCTIONAL MODULES
Module	Required behavior
Upload / Batch	Accept 1–10 files; reject >10.
Multilingual Input	Exactly six languages; detect independently per file.
CTI Extraction	Regex + validation; NLP/NER; OCR; controlled LLM.
Confidence & Calibration	Confidence plus calibration evaluation.
Trust & Verification	Evidence-based verification against trusted sources.
Cross-Report / Cross-Source Correlation	Correlate structured CTI after per-file extraction.
Severity & Explainability	Project-defined severity with evidence explanation.
Dashboard / Visualization	Processing, CTI, confidence, verification, severity, relationships.
Multilingual Export	One consolidated file in selected language; preserve indicators.
6. SUPPORTED CTI ENTITIES
•	IP addresses
•	Domains
•	URLs
•	Hashes
•	CVEs
•	File names
•	Malware names
•	Threat actor names
•	MITRE ATT&CK IDs


•	Why this is enough
These categories cover the major types of CTI that your system needs to demonstrate:


•	Technical indicators
•	IP addresses 
•	Domains 
•	URLs 
•	Hashes 
•	CVEs 
•	File names

 
•	Threat intelligence / contextual entities
•	Malware names 
•	Threat actor names 
•	MITRE ATT&CK IDs


Extraction mapping
Entity	Primary method	Validation / context
IP / Domain / URL / Hash / CVE / ATT&CK	Regex + validation	Format checks + knowledge/intelligence source
Malware / Threat actor	NLP / NER + controlled LLM	Context, aliases, knowledge base
File name	Rules + NLP/context	Filename and surrounding text
7. CORE NLP PIPELINE — FROZEN
1. Text Preprocessing
2. Language Detection
3. Tokenization
4. Named Entity Recognition (NER)
5. Relation Extraction
6. Keyword Extraction
7. Entity Normalization
8. Entity Linking
9. Semantic Similarity / Text Embeddings
10. Text Classification
11. Text Summarization
8. CONFIDENCE & CALIBRATION

Confidence describes system certainty about an extraction/prediction. Calibration evaluates whether confidence corresponds to actual correctness over labeled evaluation data. A percentage alone does not prove calibration. Technologies: scikit-learn, PyTorch, Platt scaling, isotonic regression.
9. TRUST & VERIFICATION

•	Extraction ≠ verification.
•	Confidence ≠ verification.
•	Verification checks extracted intelligence against evidence or trusted internal/external sources.
•	Potential sources: MITRE ATT&CK, CVE/NVD, STIX/TAXII, authorized intelligence feeds/APIs, internal intelligence databases.
10. CROSS-REPORT / CROSS-SOURCE CORRELATION
Correlation operates on structured CTI wherever possible. It identifies repeated or related IPs, domains, URLs, hashes, CVEs, malware, threat actors, campaigns, behaviors, and ATT&CK techniques. Semantic similarity may use embeddings/Sentence Transformers. Preferred storage/visualization technologies: PostgreSQL, JSONB, pgvector, Cytoscape.js, React Flow.
11. SEVERITY & EXPLAINABILITY
Severity is assessed after correlation using project-defined rules. Explanation should expose the evidence chain:
Evidence + Confidence + Verification + Cross-report correlation → Severity assessment → Explanation
12. FINAL EXPORT
One consolidated export is generated after combined analysis. Output languages: English, Tamil, Telugu, Hindi, Spanish, French. Natural-language content may be translated; technical indicators must remain unchanged. English is the default output language.
13. FINAL TECHNOLOGY STACK
Layer	Technology
Frontend	React.js; TypeScript; Tailwind CSS; Recharts; React Dropzone; Cytoscape.js; React Flow
Backend	Python; FastAPI; Pydantic; Celery; Redis
Database & Storage	PostgreSQL; JSONB; pgvector; MinIO / S3-compatible storage
Document Processing	Apache Tika; PyMuPDF; python-docx; openpyxl; Tesseract OCR
NLP / AI	spaCy; Hugging Face Transformers; PyTorch; scikit-learn; XLM-RoBERTa; NLLB / MarianMT; Sentence Transformers
CTI / Knowledge	Python Regex (re); Pydantic validation; MITRE ATT&CK; STIX 2.x; CVE/NVD; TAXII 2.x where implemented
LLM Layer	LLM API or Hugging Face LLM; structured prompting; embeddings; RAG; pgvector
Confidence / Calibration	scikit-learn; PyTorch; Platt scaling; isotonic regression
Visualization	Recharts; Cytoscape.js; React Flow
Export	JSON; CSV; PDF; STIX 2.x
Deployment	Docker; Docker Compose; Nginx; GitHub; GitHub Actions

14. DATA / PROVENANCE REQUIREMENTS

•	Source file / report ID
•	Original language
•	Entity type and normalized value
•	Page / section / location when available
•	Extraction method
•	Confidence score
•	Verification status and evidence
•	Correlation / relationship references
16. WEBSITE IMPLEMENTATION PROMPT / CONTRACT

Use the following requirements as the implementation contract. Do not simplify them into a static UI.
1.	Build a real multi-stage CTI processing application.
2.	Hard maximum: 10 files per analysis.
3.	Process every file independently and preserve file identity throughout.
4.	Detect language independently for every file.
5.	Supported languages are exactly English, Tamil, Telugu, Hindi, Spanish, French.
6.	Reject or flag unsupported languages.
7.	Protect technical indicators before translation and preserve/restore them unchanged.
8.	Never merge raw multilingual documents into one English document before extraction.
9.	Use English as the common internal working representation when translation is required.
10.	Create a separate structured CTI result for every file before correlation.
11.	Validate LLM structured output with Pydantic before persistence/downstream use.
12.	Keep confidence, verification, and severity as separate concepts and fields.
13.	Correlate structured CTI after per-file processing.
14.	Assess severity after correlation and show its evidence/explanation.
15.	Allow output language to be selected independently of input languages.
16.	Generate one consolidated export after combined analysis.
17.	Keep UI styling modular so the visual design can be changed without changing business logic.


17. RECOMMENDED WEBSITE SCREENS

Screen	Purpose
Dashboard	Batch history, processing summary, CTI statistics, severity and relationships.(and more mention below).
New Analysis / Upload	File picker/drop zone, file count, validation.
Processing Monitor	Per-file progress, language, stage, errors, completion.
Report Detail	Source metadata, CTI, confidence, verification, evidence, provenance.
Correlation View	Cross-report entities and relationships.
Severity & Explainability	Severity and evidence chain.
Export	Output language, format, consolidated export.
Settings	Model/provider and project-defined severity settings.
18. LOGICAL BACKEND API CONTRACT

•	POST /analyses — create analysis and upload 1–10 files
•	GET /analyses/{analysis_id} — batch status and summary
•	GET /analyses/{analysis_id}/files — per-file status
•	GET /analyses/{analysis_id}/files/{file_id}/cti — structured CTI for one file
•	GET /analyses/{analysis_id}/correlation — cross-report/cross-source relationships
•	GET /analyses/{analysis_id}/severity — severity and explanation
•	POST /analyses/{analysis_id}/export — create consolidated export
•	GET /analyses/{analysis_id}/export/{export_id} — retrieve export




19. PROCESSING STATES

•	UPLOADED
•	VALIDATING
•	LANGUAGE_DETECTED
•	PROTECTED
•	NORMALIZING
•	EXTRACTING
•	VALIDATING_CTI
•	CONFIDENCE_CALCULATED
•	VERIFYING
•	CORRELATING
•	SEVERITY_ASSESSMENT
•	READY_FOR_EXPORT
•	EXPORTED
•	REJECTED
•	FAILED
20. IMPLEMENTATION GUARDRAILS

•	Never silently modify protected technical indicators during translation.
•	Never treat confidence as verification.
•	Never treat high confidence alone as proof of truth.
•	Never lose original file identity or provenance.
•	Never allow an LLM response to bypass schema validation.
•	Never claim calibration without labeled evaluation and calibration assessment.
•	Never use universal severity thresholds unless explicitly defined by the project.
•	Never allow >10 files into the processing queue.
•	Never couple UI styling to processing logic.





17. FINAL DASHBOARD / VISUALIZATION

├── 1. SUMMARY DASHBOARD
│   ├── Total files
│   ├── Successful files
│   ├── Rejected files
│   ├── Language distribution
│   ├── CTI entity counts
│   ├── Malware
│   ├── Threat actors
│   ├── CVEs
│   ├── MITRE ATT&CK IDs
│   ├── Confidence
│   ├── Verification
│   └── Severity

├── 2. UNSTRUCTURED → STRUCTURED COMPARISON
│   ├── Original / Unstructured Report
│   ├── Extracted Structured CTI
│   ├── Entity comparison
│   ├── Entity counts
│   ├── Extraction confidence
│   ├── Verification status
│   └── Missing / newly identified entities

├── 3. 2D CTI RELATIONSHIP VISUALIZATION
│   └── Cytoscape.js
├── 4. PROCESSING / DATA FLOW VISUALIZATION
│   └── React Flow
└── 5. 3D IMMERSIVE CTI VISUALIZATION
    └── 3D Force-Directed Graph
        ├── CTI entities
        ├── Cross-report relationships
        ├── Threat relationships
        ├── Severity
        ├── Risk
        ├── Score
        ├── Confidence
        ├── Verification
        └── Explainability
TECH STACK:-
Dashboard
    │
    ├── Recharts
    │      └── Statistics / charts
    ├── Cytoscape.js
    │      └── 2D CTI relationship graph
    ├── React Flow
    │      └── Processing / workflow visualization.
    └── 3d-force-graph
           └── 3D CTI relationship visualization




21. MASTER END-TO-END FLOW

USER
↓
UPLOAD 1–10 FILES
↓
VALIDATE FILE COUNT / TYPE
↓
FOR EACH FILE INDEPENDENTLY
↓
DOCUMENT PROCESSING / OCR
↓
LANGUAGE DETECTION
↓
TECHNICAL INDICATOR PROTECTION
↓
TRANSLATE / NORMALIZE
↓
COMMON ENGLISH INTERNAL REPRESENTATION — PER FILE
↓
CORE NLP PIPELINE
↓
HYBRID CTI EXTRACTION
↓
PYDANTIC STRUCTURED VALIDATION
↓
CONFIDENCE + CALIBRATION
↓
TRUST / VERIFICATION
↓
AFTER ALL FILES COMPLETE
↓
CROSS-REPORT / CROSS-SOURCE CORRELATION
↓
COMBINED CTI INTELLIGENCE
↓
SEVERITY + EXPLAINABILITY
↓
DASHBOARD
↓
SELECT OUTPUT LANGUAGE
↓
TRANSLATE NATURAL LANGUAGE + PRESERVE TECHNICAL INDICATORS
↓
ONE CONSOLIDATED EXPORT FILE


22. FINAL PROJECT DESCRIPTION
The CTI Analyzer independently processes up to ten multilingual reports, detects each report's language, protects technical indicators, translates or normalizes each file into a common internal representation, extracts and validates structured cyber threat intelligence, evaluates confidence and verification, correlates structured intelligence across reports and sources, derives evidence-backed severity and explanations, and finally generates one consolidated export in the user's selected output language.

