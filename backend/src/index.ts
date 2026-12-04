import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { router as analysesRouter } from "./routes/analyses";
import { router as chatRouter } from "./routes/chat";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "cti-analyzer-backend", time: new Date().toISOString() });
});

app.use("/api", analysesRouter);
app.use("/api", chatRouter);

// JSON 404 for any other unmatched /api/* route, BEFORE the frontend catch-all below.
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Serve the built frontend so the whole app is reachable from ONE URL/port.
const frontendDist = path.join(__dirname, "../../frontend/dist");

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res
      .status(200)
      .send(
        "Frontend build not found. Run `npm run build` from the project root first, then restart with `npm start`. " +
          "(For live-reload development instead, run `npm run dev:frontend` in a separate terminal and open http://localhost:5173.)"
      );
  });
}

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`CTI Analyzer running at http://localhost:${PORT}`);
});
