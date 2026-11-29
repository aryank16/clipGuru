import "server-only";
import { randomBytes } from "node:crypto";
import { MongoServerError, ObjectId, type Collection } from "mongodb";
import { db } from "../db";
import { dbDriver } from "../env";
import type { VoiceoverRecord } from "./types";

/** Voiceovers (Database Design → voiceovers). Every method is scoped to one user. */
export interface VoiceoverRepo {
  newId(): string;
  /** Returns false when this project already has a voiceover with that hash (two requests raced). */
  insert(record: VoiceoverRecord): Promise<boolean>;
  findByHash(userId: string, projectId: string, hash: string): Promise<VoiceoverRecord | null>;
  /**
   * Claims the right to record this narration until `until` (one request at a time, so two quick clicks
   * don't both pay for the same recording). False while another unexpired claim holds it.
   */
  claim(projectId: string, hash: string, until: Date, now: Date): Promise<boolean>;
  release(projectId: string, hash: string): Promise<void>;
  get(userId: string, id: string): Promise<VoiceoverRecord | null>;
  countSince(userId: string, since: Date): Promise<number>;
  deleteAllForUser(userId: string): Promise<number>;
  /** Hard-deletes everything of one project (the daily purge of videos deleted over 30 days ago). */
  deleteForProject(userId: string, projectId: string): Promise<number>;
}

// ── MongoDB ──────────────────────────────────────────────────────────────────

type Doc = Omit<VoiceoverRecord, "id"> & { _id: ObjectId };

let indexesReady: Promise<unknown> | null = null;

function collection(): Collection<Doc> {
  const c = db().collection<Doc>("voiceovers");
  indexesReady ??= c
    .createIndexes([
      { key: { projectId: 1, hash: 1 }, unique: true },
      { key: { userId: 1, createdAt: -1 } },
    ])
    .catch((err) => {
      indexesReady = null;
      console.error("[voiceover] index creation failed", err);
    });
  return c;
}

const fromDoc = ({ _id, ...rest }: Doc): VoiceoverRecord => ({ id: _id.toHexString(), ...rest });

type LockDoc = { _id: string; expiresAt: Date };
let lockIndexReady: Promise<unknown> | null = null;

/** Short-lived recording claims. Mongo's TTL sweep removes old ones; claim() also takes over expired ones. */
function locks(): Collection<LockDoc> {
  const c = db().collection<LockDoc>("voiceover_locks");
  lockIndexReady ??= c.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((err) => {
    lockIndexReady = null;
    console.error("[voiceover] lock index creation failed", err);
  });
  return c;
}

const mongoRepo: VoiceoverRepo = {
  newId: () => new ObjectId().toHexString(),

  async insert({ id, ...rest }) {
    try {
      await collection().insertOne({ _id: new ObjectId(id), ...rest });
      return true;
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) return false;
      throw err;
    }
  },

  async findByHash(userId, projectId, hash) {
    const d = await collection().findOne({ userId, projectId, hash });
    return d ? fromDoc(d) : null;
  },

  async claim(projectId, hash, until, now) {
    const _id = `${projectId}:${hash}`;
    try {
      await locks().insertOne({ _id, expiresAt: until });
      return true;
    } catch (err) {
      if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    }
    // Held already: take it over only if that claim has expired (its request died mid-recording).
    const r = await locks().updateOne({ _id, expiresAt: { $lte: now } }, { $set: { expiresAt: until } });
    if (r.modifiedCount === 1) return true;
    if (r.matchedCount === 1) return false;
    // Nothing matched: still held, or freed (released / swept by TTL) a moment ago. One more insert decides.
    try {
      await locks().insertOne({ _id, expiresAt: until });
      return true;
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) return false;
      throw err;
    }
  },

  async release(projectId, hash) {
    await locks().deleteOne({ _id: `${projectId}:${hash}` });
  },

  async get(userId, id) {
    if (!ObjectId.isValid(id)) return null;
    const d = await collection().findOne({ _id: new ObjectId(id), userId });
    return d ? fromDoc(d) : null;
  },

  async countSince(userId, since) {
    return collection().countDocuments({ userId, createdAt: { $gte: since } });
  },

  async deleteAllForUser(userId) {
    return (await collection().deleteMany({ userId })).deletedCount;
  },

  async deleteForProject(userId, projectId) {
    return (await collection().deleteMany({ userId, projectId })).deletedCount;
  },
};

// ── Memory (DB_DRIVER=memory) ────────────────────────────────────────────────

const g = globalThis as unknown as { __memoryVoiceovers?: Map<string, VoiceoverRecord>; __memoryVoiceLocks?: Map<string, Date> };
const store = (g.__memoryVoiceovers ??= new Map());
const lockStore = (g.__memoryVoiceLocks ??= new Map());

export const memoryVoiceovers: VoiceoverRepo = {
  newId: () => randomBytes(12).toString("hex"),

  async insert(record) {
    for (const r of store.values()) if (r.projectId === record.projectId && r.hash === record.hash) return false;
    store.set(record.id, structuredClone(record));
    return true;
  },

  async findByHash(userId, projectId, hash) {
    for (const r of store.values()) {
      if (r.userId === userId && r.projectId === projectId && r.hash === hash) return structuredClone(r);
    }
    return null;
  },

  async claim(projectId, hash, until, now) {
    const key = `${projectId}:${hash}`;
    const held = lockStore.get(key);
    if (held && held > now) return false;
    lockStore.set(key, until);
    return true;
  },

  async release(projectId, hash) {
    lockStore.delete(`${projectId}:${hash}`);
  },

  async get(userId, id) {
    const r = store.get(id);
    return r && r.userId === userId ? structuredClone(r) : null;
  },

  async countSince(userId, since) {
    return [...store.values()].filter((r) => r.userId === userId && r.createdAt >= since).length;
  },

  async deleteAllForUser(userId) {
    let n = 0;
    for (const [k, r] of store) if (r.userId === userId && store.delete(k)) n++;
    return n;
  },

  async deleteForProject(userId, projectId) {
    let n = 0;
    for (const [k, r] of store) if (r.userId === userId && r.projectId === projectId && store.delete(k)) n++;
    return n;
  },
};

export function resetMemoryVoiceovers() {
  store.clear();
  lockStore.clear();
}

export function voiceoverRepo(): VoiceoverRepo {
  return dbDriver() === "memory" ? memoryVoiceovers : mongoRepo;
}
