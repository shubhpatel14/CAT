import fs from "node:fs";
import path from "node:path";
import { buildInitialDataset } from "@/lib/seed-builder";
import type { CommandCenterDataset } from "@/types/cat";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "local-db.json");
export const LOCAL_USER_ID = "local-cat-2027-aspirant";

interface LocalStoreFile {
  users: Record<string, CommandCenterDataset>;
}

function ensureStore(): LocalStoreFile {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: LocalStoreFile = {
      users: {
        [LOCAL_USER_ID]: buildInitialDataset(LOCAL_USER_ID),
      },
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, "utf8");
  const parsed = JSON.parse(raw) as LocalStoreFile;
  if (!parsed.users[LOCAL_USER_ID]) {
    parsed.users[LOCAL_USER_ID] = buildInitialDataset(LOCAL_USER_ID);
    fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf8");
  }
  return parsed;
}

export function readLocalDataset(
  userId: string = LOCAL_USER_ID
): CommandCenterDataset {
  const store = ensureStore();
  if (!store.users[userId]) {
    store.users[userId] = buildInitialDataset(userId);
    fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), "utf8");
  }
  return store.users[userId];
}

export function writeLocalDataset(
  dataset: CommandCenterDataset,
  userId: string = LOCAL_USER_ID
): CommandCenterDataset {
  const store = ensureStore();
  store.users[userId] = dataset;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
  return dataset;
}
