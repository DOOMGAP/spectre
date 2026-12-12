import { promises as fs } from "node:fs";
import path from "node:path";
import type { SubmissionRecord } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "spectre-db.json");

interface DatabaseSchema {
  submissions: SubmissionRecord[];
}

// Simple in-process mutex to serialize read-modify-write cycles safely.
let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    const initial: DatabaseSchema = { submissions: [] };
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
  }
}

async function readDb(): Promise<DatabaseSchema> {
  await ensureDbFile();
  const raw = await fs.readFile(DB_PATH, "utf8");
  try {
    const parsed = JSON.parse(raw) as DatabaseSchema;
    return {
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    };
  } catch {
    return { submissions: [] };
  }
}

async function writeDb(data: DatabaseSchema): Promise<void> {
  await ensureDbFile();
  const tmpPath = `${DB_PATH}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmpPath, DB_PATH);
}

function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function listSubmissions(): Promise<SubmissionRecord[]> {
  const db = await readDb();
  return [...db.submissions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getSubmissionById(id: string): Promise<SubmissionRecord | null> {
  const db = await readDb();
  return db.submissions.find((s) => s.id === id) ?? null;
}

export async function findSubmissionByPhone(phone: string): Promise<SubmissionRecord | null> {
  const normalize = (p: string) => p.replace(/[^\d]/g, "");
  const target = normalize(phone);
  if (!target) return null;
  const db = await readDb();
  // Match by trailing 10 digits to handle +1 vs local format cleanly
  const matches = db.submissions.filter((s) => {
    const candidate = normalize(s.assessment.phone || "");
    if (!candidate) return false;
    return (
      candidate === target ||
      (candidate.length >= 10 && target.length >= 10 && candidate.slice(-10) === target.slice(-10))
    );
  });
  if (matches.length === 0) return null;
  return matches.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )[0];
}

export async function saveSubmission(record: SubmissionRecord): Promise<SubmissionRecord> {
  return serialized(async () => {
    const db = await readDb();
    db.submissions.push(record);
    await writeDb(db);
    return record;
  });
}

export async function updateSubmission(
  id: string,
  updater: (existing: SubmissionRecord) => SubmissionRecord
): Promise<SubmissionRecord | null> {
  return serialized(async () => {
    const db = await readDb();
    const idx = db.submissions.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const updated = updater(db.submissions[idx]);
    db.submissions[idx] = updated;
    await writeDb(db);
    return updated;
  });
}
