import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("clinician"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const screeningsTable = pgTable("screenings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  patientName: text("patient_name").notNull(),
  patientIdentifier: text("patient_identifier").notNull(),
  age: integer("age").notNull(),
  sex: text("sex").notNull(),
  notes: text("notes").notNull().default(""),
  probability: doublePrecision("probability").notNull(),
  label: text("label").notNull(),
  status: text("status").notNull().default("completed"),
  confidenceInterval: text("confidence_interval").notNull(),
  clinicianExplanation: text("clinician_explanation").notNull(),
  originalImage: text("original_image").notNull(),
  preprocessedImage: text("preprocessed_image").notNull(),
  gradCamImage: text("grad_cam_image").notNull(),
  saliencyImage: text("saliency_image").notNull(),
  preprocessing: jsonb("preprocessing").notNull(),
  modelArchitecture: jsonb("model_architecture").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type Screening = typeof screeningsTable.$inferSelect;