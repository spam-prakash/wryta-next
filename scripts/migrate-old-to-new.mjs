#!/usr/bin/env node
/**
 * Wryta old -> new MongoDB migration.
 *
 * Usage:
 *   node --env-file=.env.local scripts/migrate-old-to-new.mjs
 *   node --env-file=.env.local scripts/migrate-old-to-new.mjs --apply
 *
 * The script uses the MongoDB native driver. It explicitly creates every
 * collection represented by the new models and creates the model indexes.
 * MongoDB collections are not created merely because a Mongoose model exists.
 * Likes are migrated to the targetId/targetType schema as part of this run.
 */
import { MongoClient, ObjectId } from "mongodb";
import { createHash } from "node:crypto";

const OLD_URI = process.env.OLD_MONGODB_URI;
const NEW_URI = process.env.NEW_MONGODB_URI;
const APPLY = process.argv.includes("--apply");
const MIGRATION_TIME = new Date();

if (!OLD_URI || !NEW_URI) {
  throw new Error("Set OLD_MONGODB_URI and NEW_MONGODB_URI in .env.local.");
}
if (OLD_URI === NEW_URI) {
  throw new Error("Source and destination URIs must be different.");
}

const oldClient = new MongoClient(OLD_URI);
const newClient = new MongoClient(NEW_URI);

const idText = (v) => (v == null ? "" : String(v));
const asObjectId = (v) => {
  if (v instanceof ObjectId) return v;
  const s = idText(v);
  return ObjectId.isValid(s) ? new ObjectId(s) : null;
};
const dateOr = (v, fallback = MIGRATION_TIME) => {
  const d = v ? new Date(v) : fallback;
  return Number.isNaN(d.getTime()) ? fallback : d;
};
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const uniquePairs = new Map();

function addPair(map, a, b) {
  const aid = asObjectId(a);
  const bid = asObjectId(b);
  if (!aid || !bid || aid.equals(bid)) return;
  map.set(`${aid.toString()}:${bid.toString()}`, { a: aid, b: bid });
}

function addLike(map, user, note) {
  const uid = asObjectId(user);
  const nid = asObjectId(note);
  if (!uid || !nid) return;
  map.set(`${uid.toString()}:${nid.toString()}`, { user: uid, note: nid });
}

function makeObjectId(namespace, key) {
  const hex = createHash("sha256").update(`${namespace}:${key}`).digest("hex").slice(0, 24);
  return new ObjectId(hex);
}

async function ensureCollection(db, name) {
  try {
    await db.createCollection(name);
    console.log(`Created collection: ${name}`);
  } catch (error) {
    if (error.codeName !== "NamespaceExists" && error.code !== 48) throw error;
  }
}

async function ensureNewCollectionsAndIndexes(db) {
  // All collections represented by the supplied new model files.
  const names = [
    "users", "notes", "follows", "likes", "bookmarks", "comments",
    "reposts", "notifications", "notificationpreferences", "sessions", "otps",
  ];
  for (const name of names) await ensureCollection(db, name);

  const likes = db.collection("likes");
  const oldLikeIndexes = await likes.indexes();
  for (const index of oldLikeIndexes) {
    if (index.name !== "_id_" && index.key?.note !== undefined) {
      await likes.dropIndex(index.name);
      console.log(`Dropped old like index: ${index.name}`);
    }
  }

  const likeMigration = await likes.updateMany(
    { note: { $exists: true } },
    [
      {
        $set: {
          targetId: "$note",
          targetType: "Note",
        },
      },
      { $unset: "note" },
    ]
  );
  if (likeMigration.matchedCount > 0) {
    console.log(
      `Migrated existing likes: matched=${likeMigration.matchedCount}, modified=${likeMigration.modifiedCount}`
    );
  }

  const [remainingOldLikes, invalidLikes] = await Promise.all([
    likes.countDocuments({ note: { $exists: true } }),
    likes.countDocuments({
      $or: [
        { targetId: { $exists: false } },
        { targetType: { $exists: false } },
      ],
    }),
  ]);
  if (remainingOldLikes > 0 || invalidLikes > 0) {
    throw new Error("Like migration verification failed.");
  }

  // Indexes mirror the supplied new Mongoose models.
  const indexes = {
    users: [
      [{ email: 1 }, { unique: true }],
      [{ username: 1 }, { unique: true, sparse: true }],
      [{ googleId: 1 }, { unique: true, sparse: true }],
    ],
    notes: [
      [{ user: 1, status: 1, createdAt: -1 }, { name: "user_status_createdAt" }],
      [{ visibility: 1, status: 1, publishedAt: -1 }, { name: "visibility_status_publishedAt" }],
      [{ tags: 1, visibility: 1, status: 1 }, { name: "tags_visibility_status" }],
    ],
    follows: [
      [{ follower: 1, following: 1 }, { unique: true }],
      [{ following: 1, status: 1, createdAt: -1 }, { name: "following_status_createdAt" }],
      [{ follower: 1, status: 1, createdAt: -1 }, { name: "follower_status_createdAt" }],
    ],
    likes: [
      [
        { user: 1, targetId: 1, targetType: 1 },
        { unique: true, name: "user_targetId_targetType_unique" },
      ],
      [
        { targetId: 1, targetType: 1, createdAt: -1 },
        { name: "targetId_targetType_createdAt" },
      ],
      [{ user: 1, createdAt: -1 }, { name: "user_createdAt" }],
    ],
    bookmarks: [
      [{ user: 1, note: 1 }, { unique: true }],
      [{ user: 1, createdAt: -1 }, { name: "user_createdAt" }],
    ],
    comments: [
      [{ note: 1, parentComment: 1, createdAt: -1 }, { name: "note_parentComment_createdAt" }],
      [{ user: 1, createdAt: -1 }, { name: "user_createdAt" }],
    ],
    reposts: [
      [{ user: 1, note: 1 }, { unique: true }],
      [{ note: 1, createdAt: -1 }, { name: "note_createdAt" }],
      [{ user: 1, createdAt: -1 }, { name: "user_createdAt" }],
    ],
    notifications: [
      [{ recipient: 1, isRead: 1, createdAt: -1 }, { name: "recipient_isRead_createdAt" }],
    ],
    notificationpreferences: [
      [{ user: 1 }, { unique: true }],
    ],
    sessions: [
      [{ userId: 1 }],
      [{ tokenHash: 1 }, { unique: true }],
      [{ expiresAt: 1 }, { expireAfterSeconds: 0 }],
    ],
    otps: [
      [{ email: 1, purpose: 1 }, { unique: true }],
      [{ expiresAt: 1 }, { expireAfterSeconds: 0 }],
    ],
  };

  for (const [collection, defs] of Object.entries(indexes)) {
    for (const [keys, options] of defs) {
      await db.collection(collection).createIndex(keys, options);
    }
  }
}

async function upsertAll(collection, docs, label) {
  if (!docs.length) {
    console.log(`${label}: 0 documents`);
    return;
  }
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { _id: doc._id },
      update: { $set: doc },
      upsert: true,
    },
  }));
  const result = await collection.bulkWrite(ops, { ordered: false });
  console.log(`${label}: matched=${result.matchedCount}, upserted=${result.upsertedCount}, modified=${result.modifiedCount}`);
}

async function main() {
  await oldClient.connect();
  await newClient.connect();

  const oldDb = oldClient.db("wryta");
  const newDb = newClient.db("wryta-next");

  const [oldUsers, oldNotes, oldNotifications] = await Promise.all([
    oldDb.collection("users").find({}).toArray(),
    oldDb.collection("notes").find({}).toArray(),
    oldDb.collection("notifications").find({}).toArray(),
  ]);

  console.log(`Source database: ${oldDb.databaseName}`);
  console.log(`Destination database: ${newDb.databaseName}`);
  console.log(`Source documents: users=${oldUsers.length}, notes=${oldNotes.length}, notifications=${oldNotifications.length}`);
  console.log(`Mode: ${APPLY ? "APPLY" : "DRY RUN"}`);

  const userIds = new Set(oldUsers.map((u) => idText(u._id)));
  const noteIds = new Set(oldNotes.map((n) => idText(n._id)));
  const userById = new Map(oldUsers.map((u) => [idText(u._id), u]));
  const noteById = new Map(oldNotes.map((n) => [idText(n._id), n]));

  const userDocs = oldUsers.map((u) => ({
    _id: u._id,
    name: u.name,
    ...(u.username ? { username: String(u.username).toLowerCase().trim() } : {}),
    email: String(u.email || "").toLowerCase().trim(),
    ...(u.password !== undefined ? { password: u.password } : {}),
    ...(u.googleId ? { googleId: u.googleId } : {}),
    bio: u.bio ?? "",
    image: u.image ?? "",
    accountPrivacy: "public",
    isVerified: false,
    createdAt: dateOr(u.date),
    updatedAt: dateOr(u.date),
  }));

  const validNotes = oldNotes.filter((n) => userIds.has(idText(n.user)));
  const invalidNotes = oldNotes.filter((n) => !userIds.has(idText(n.user)));
  const migratedNoteIdSet = new Set(validNotes.map((n) => idText(n._id)));
  const noteDocs = validNotes.map((n) => ({
    _id: n._id,
    title: n.title ?? "",
    // Preserve a missing legacy description as empty rather than inventing content.
    // The new schema requires the field, but the native driver does not run Mongoose validators.
    description: n.description ?? "",
    tags: n.tag ? [String(n.tag).toLowerCase().trim()] : [],
    user: n.user,
    visibility: n.isPublic === true ? "public" : "private",
    status: "published",
    publishedAt: n.isPublic === true ? (n.publicDate ? dateOr(n.publicDate) : dateOr(n.date)) : null,
    modifiedAt: n.modifiedDate ? dateOr(n.modifiedDate) : null,
    deletedAt: null,
    likes: num(n.likes),
    shares: num(n.shares),
    copies: num(n.copies),
    downloads: num(n.downloads),
    views: num(n.views),
    engagementScore: num(n.engagementScore),
    createdAt: dateOr(n.date),
    updatedAt: n.modifiedDate ? dateOr(n.modifiedDate) : dateOr(n.date),
  }));

  // Reconcile follow relationships from both legacy sides; only valid users are included.
  const follows = new Map();
  for (const u of oldUsers) {
    for (const target of (u.following?.list || [])) {
      if (userIds.has(idText(target))) addPair(follows, u._id, target);
    }
    for (const follower of (u.follower?.list || [])) {
      if (userIds.has(idText(follower))) addPair(follows, follower, u._id);
    }
  }
  const followDocs = [...follows.entries()].map(([key, pair]) => ({
    _id: makeObjectId("follow", key),
    follower: pair.a,
    following: pair.b,
    status: "accepted",
    createdAt: MIGRATION_TIME,
    updatedAt: MIGRATION_TIME,
  }));

  // Merge likes from both old User.actions.likes and Note.actions.likes.
  const likes = new Map();
  for (const u of oldUsers) {
    for (const noteId of (u.actions?.likes || [])) {
      if (migratedNoteIdSet.has(idText(noteId))) addLike(likes, u._id, noteId);
    }
  }
  for (const n of oldNotes) {
    for (const userId of (n.actions?.likes || [])) {
      if (userIds.has(idText(userId)) && migratedNoteIdSet.has(idText(n._id))) addLike(likes, userId, n._id);
    }
  }
  const likeDocs = [...likes.entries()].map(([key, pair]) => ({
    _id: makeObjectId("like", key),
    user: pair.user,
    targetId: pair.note,
    targetType: "Note",
    createdAt: MIGRATION_TIME,
  }));

  // Supported old notification types only. Unsupported types and invalid recipients
  // are intentionally skipped; no archive collection/documents are created.
  const allowedTypes = new Set([
    "like", "comment", "reply", "follow", "follow_request",
    "follow_accepted", "repost", "quote_repost", "mention", "new_note",
  ]);
  const notificationDocs = [];
  const skippedNotifications = [];
  for (const n of oldNotifications) {
    const recipient = n.user;
    const type = n.type;
    if (!allowedTypes.has(type)) {
      skippedNotifications.push({ id: idText(n._id), type, reason: `unsupported_type:${type}` });
      continue;
    }
    if (!userIds.has(idText(recipient))) {
      skippedNotifications.push({ id: idText(n._id), type, reason: "recipient_missing_or_invalid" });
      continue;
    }
    const doc = {
      _id: n._id,
      recipient,
      sender: userIds.has(idText(n.sender)) ? n.sender : null,
      type,
      note: migratedNoteIdSet.has(idText(n.note)) ? n.note : null,
      comment: null,
      follow: null,
      message: n.message ?? "",
      isRead: Boolean(n.isRead),
      createdAt: dateOr(n.createdAt),
    };
    notificationDocs.push(doc);
  }

  const preferenceDocs = oldUsers.map((u) => ({
    _id: makeObjectId("notification-preference", idText(u._id)),
    user: u._id,
    likes: true,
    comments: true,
    replies: true,
    follows: true,
    followRequests: true,
    reposts: true,
    quoteReposts: true,
    mentions: true,
    newNotes: true,
    bookmarks: false,
    createdAt: MIGRATION_TIME,
    updatedAt: MIGRATION_TIME,
  }));

  // Preflight diagnostics.
  const invalidFollowReferences = 0; // invalid pairs were excluded above
  const invalidLikeReferences = 0;   // invalid pairs were excluded above
  const missingDescriptions = oldNotes.filter((n) => n.description == null).map((n) => idText(n._id));
  const likeCountByNote = new Map();
  for (const like of likeDocs) {
    const key = idText(like.targetId);
    likeCountByNote.set(key, (likeCountByNote.get(key) || 0) + 1);
  }
  const counterChanges = oldNotes
    .filter((n) => num(n.likes) !== (likeCountByNote.get(idText(n._id)) || 0))
    .map((n) => ({
      noteId: idText(n._id),
      previousCount: num(n.likes),
      synchronizedCount: likeCountByNote.get(idText(n._id)) || 0,
    }));

  const plan = {
    users: userDocs.length,
    notes: noteDocs.length,
    skippedNotesWithMissingAuthors: invalidNotes.length,
    follows: followDocs.length,
    likes: likeDocs.length,
    notifications: notificationDocs.length,
    skippedNotifications: skippedNotifications.length,
    notificationPreferences: preferenceDocs.length,
    emptyCollectionsToCreate: ["bookmarks", "comments", "reposts", "sessions", "otps"],
  };
  console.log("\nMigration plan:\n", JSON.stringify(plan, null, 2));
  console.log("\nValidation report:\n", JSON.stringify({
    missingDescriptions,
    likeCounterUpdates: counterChanges,
    skippedNotifications,
  }, null, 2));

  if (!APPLY) {
    console.log("\nDry run complete. No destination data was changed.");
    return;
  }

  // Explicitly create all model collections and their indexes, even if empty.
  await ensureNewCollectionsAndIndexes(newDb);

  await upsertAll(newDb.collection("users"), userDocs, "Users");
  await upsertAll(newDb.collection("notes"), noteDocs, "Notes");
  await upsertAll(newDb.collection("follows"), followDocs, "Follows");
  await upsertAll(newDb.collection("likes"), likeDocs, "Likes");
  await upsertAll(newDb.collection("notifications"), notificationDocs, "Notifications");
  await upsertAll(newDb.collection("notificationpreferences"), preferenceDocs, "Notification preferences");

  // Sync Note.likes from the actual destination Like collection, not from the
  // legacy counter. This ensures the counter matches the migrated relationship docs.
  const migratedNoteIds = noteDocs.map((n) => n._id);
  const actualCounts = await newDb.collection("likes").aggregate([
    { $match: { targetId: { $in: migratedNoteIds }, targetType: "Note" } },
    { $group: { _id: "$targetId", count: { $sum: 1 } } },
  ]).toArray();
  const countMap = new Map(actualCounts.map((x) => [idText(x._id), x.count]));
  const counterOps = migratedNoteIds.map((noteId) => ({
    updateOne: {
      filter: { _id: noteId },
      update: { $set: { likes: countMap.get(idText(noteId)) || 0 } },
    },
  }));
  if (counterOps.length) {
    await newDb.collection("notes").bulkWrite(counterOps, { ordered: false });
  }
  console.log(`Synchronized Note.likes for ${counterOps.length} notes from destination Like documents.`);

  console.log("\nMigration writes completed.");
  console.log("Note: bookmarks, comments, reposts, sessions and otps were created as empty collections because the legacy models contain no migratable records for them.");
}

try {
  await main();
} finally {
  await Promise.allSettled([oldClient.close(), newClient.close()]);
}
