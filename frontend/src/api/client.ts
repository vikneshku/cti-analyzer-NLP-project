import axios from "axios";
import { Analysis, AnalysisSettings, ExportRecord, FileRecord } from "../types";

const api = axios.create({ baseURL: "/api" });

export async function createAnalysis(files: File[], name?: string): Promise<Analysis> {
  const form = new FormData();
  if (name) form.append("name", name);
  files.forEach((f) => form.append("files", f));
  const { data } = await api.post<Analysis>("/analyses", form, { headers: { "Content-Type": "multipart/form-data" } });
  return data;
}

export async function listAnalyses(): Promise<Analysis[]> {
  const { data } = await api.get<Analysis[]>("/analyses");
  return data;
}

export async function getAnalysis(id: string): Promise<Analysis> {
  const { data } = await api.get<Analysis>(`/analyses/${id}`);
  return data;
}

export async function deleteAnalysis(id: string): Promise<void> {
  await api.delete(`/analyses/${id}`);
}

export async function getFiles(id: string): Promise<FileRecord[]> {
  const { data } = await api.get<FileRecord[]>(`/analyses/${id}/files`);
  return data;
}

export async function updateSettings(id: string, settings: Partial<AnalysisSettings>): Promise<AnalysisSettings> {
  const { data } = await api.patch<AnalysisSettings>(`/analyses/${id}/settings`, settings);
  return data;
}

export async function createExport(id: string, outputLanguage: string, format: "json" | "csv"): Promise<ExportRecord> {
  // Real translation can take several seconds for longer batches - allow a generous timeout.
  const { data } = await api.post<ExportRecord>(`/analyses/${id}/export`, { outputLanguage, format }, { timeout: 120000 });
  return data;
}

export async function sendChatMessage(message: string): Promise<{ answer: string; matchedTopic: string | null }> {
  const { data } = await api.post<{ answer: string; matchedTopic: string | null }>("/chat", { message });
  return data;
}

export default api;
