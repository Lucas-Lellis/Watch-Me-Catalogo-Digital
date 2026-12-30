import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: text("username").notNull(),
    email: text("email"),
    name: text("name").notNull(),
    passwordHash: text("password_hash"),
    avatarColor: text("avatar_color").notNull().default("#0066FF"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_username_uidx").on(table.username),
    uniqueIndex("users_email_uidx").on(table.email),
  ]
);

export const mediaLogs = pgTable(
  "media_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaType: text("media_type").notNull(), // "movie" | "tv" | "game" | "person"
    externalId: text("external_id").notNull(),
    titleSnapshot: text("title_snapshot").notNull(),
    posterSnapshot: text("poster_snapshot"),
    status: text("status").notNull().default("completed"), // "completed" | "in_progress" | "backlog" | "dropped"
    rating: numeric("rating", { precision: 2, scale: 1 }), // 0.5 a 5.0
    review: text("review"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    progressCurrent: integer("progress_current").notNull().default(0),
    progressTotal: integer("progress_total"),
    loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("media_logs_user_media_uidx").on(
      table.userId,
      table.mediaType,
      table.externalId
    ),
    index("media_logs_user_status_idx").on(table.userId, table.status),
    index("media_logs_user_logged_idx").on(table.userId, table.loggedAt),
    index("media_logs_media_idx").on(table.mediaType, table.externalId),
  ]
);

export const reviewReactions = pgTable(
  "review_reactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    logId: uuid("log_id")
      .notNull()
      .references(() => mediaLogs.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reaction: text("reaction").notNull(), // "helpful" | "funny" | "insightful"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("review_reactions_log_user_kind_uidx").on(
      table.logId,
      table.userId,
      table.reaction
    ),
    index("review_reactions_log_idx").on(table.logId),
  ]
);

export const lists = pgTable(
  "lists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("lists_user_idx").on(table.userId)]
);

export const listItems = pgTable(
  "list_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listId: uuid("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    mediaType: text("media_type").notNull(), // "movie" | "tv" | "game" | "person"
    externalId: text("external_id").notNull(),
    titleSnapshot: text("title_snapshot").notNull(),
    posterSnapshot: text("poster_snapshot"),
    position: integer("position").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("list_items_list_media_uidx").on(
      table.listId,
      table.mediaType,
      table.externalId
    ),
    index("list_items_list_pos_idx").on(table.listId, table.position),
  ]
);

export type UserRow = typeof users.$inferSelect;
export type MediaLogRow = typeof mediaLogs.$inferSelect;
export type ReviewReactionRow = typeof reviewReactions.$inferSelect;
export type ListRow = typeof lists.$inferSelect;
export type ListItemRow = typeof listItems.$inferSelect;
