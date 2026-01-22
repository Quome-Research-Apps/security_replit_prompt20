import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// Grade point values for GPA calculation
export const gradePoints: Record<string, number> = {
  "A+": 4.0, "A": 4.0, "A-": 3.7,
  "B+": 3.3, "B": 3.0, "B-": 2.7,
  "C+": 2.3, "C": 2.0, "C-": 1.7,
  "D+": 1.3, "D": 1.0, "D-": 0.7,
  "F": 0.0
};

// Courses catalog - all available courses at the university
export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  credits: integer("credits").notNull().default(3),
  department: varchar("department", { length: 100 }).notNull(),
  prerequisites: text("prerequisites").array().default([]),
  isElective: boolean("is_elective").default(false),
});

export const coursesRelations = relations(courses, ({ many }) => ({
  completedCourses: many(completedCourses),
  plannedCourses: many(plannedCourses),
  requirementCourses: many(requirementCourses),
}));

// Degree programs (e.g., B.S. in Computer Science)
export const degreePrograms = pgTable("degree_programs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  department: varchar("department", { length: 100 }).notNull(),
  totalCreditsRequired: integer("total_credits_required").notNull().default(120),
  description: text("description"),
});

export const degreeProgramsRelations = relations(degreePrograms, ({ many }) => ({
  requirements: many(degreeRequirements),
  studentProfiles: many(studentProfiles),
}));

// Degree requirements (core courses, electives, etc.)
export const degreeRequirements = pgTable("degree_requirements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  degreeProgramId: varchar("degree_program_id").notNull().references(() => degreePrograms.id),
  name: text("name").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'core', 'elective', 'general_ed', 'major_elective'
  creditsRequired: integer("credits_required").notNull(),
  minCourses: integer("min_courses"),
  description: text("description"),
});

export const degreeRequirementsRelations = relations(degreeRequirements, ({ one, many }) => ({
  degreeProgram: one(degreePrograms, {
    fields: [degreeRequirements.degreeProgramId],
    references: [degreePrograms.id],
  }),
  courses: many(requirementCourses),
}));

// Courses that fulfill each requirement
export const requirementCourses = pgTable("requirement_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requirementId: varchar("requirement_id").notNull().references(() => degreeRequirements.id),
  courseId: varchar("course_id").notNull().references(() => courses.id),
});

export const requirementCoursesRelations = relations(requirementCourses, ({ one }) => ({
  requirement: one(degreeRequirements, {
    fields: [requirementCourses.requirementId],
    references: [degreeRequirements.id],
  }),
  course: one(courses, {
    fields: [requirementCourses.courseId],
    references: [courses.id],
  }),
}));

// Student profiles
export const studentProfiles = pgTable("student_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  majorId: varchar("major_id").references(() => degreePrograms.id),
  minorId: varchar("minor_id").references(() => degreePrograms.id),
  expectedGraduationYear: integer("expected_graduation_year"),
  expectedGraduationSemester: varchar("expected_graduation_semester", { length: 20 }),
  startYear: integer("start_year"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const studentProfilesRelations = relations(studentProfiles, ({ one, many }) => ({
  major: one(degreePrograms, {
    fields: [studentProfiles.majorId],
    references: [degreePrograms.id],
    relationName: "major",
  }),
  minor: one(degreePrograms, {
    fields: [studentProfiles.minorId],
    references: [degreePrograms.id],
    relationName: "minor",
  }),
  completedCourses: many(completedCourses),
  plannedCourses: many(plannedCourses),
}));

// Completed courses (course history)
export const completedCourses = pgTable("completed_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentProfileId: varchar("student_profile_id").notNull().references(() => studentProfiles.id),
  courseId: varchar("course_id").notNull().references(() => courses.id),
  grade: varchar("grade", { length: 5 }),
  semester: varchar("semester", { length: 20 }).notNull(), // e.g., "Fall 2023"
  year: integer("year").notNull(),
  credits: integer("credits").notNull(),
});

export const completedCoursesRelations = relations(completedCourses, ({ one }) => ({
  studentProfile: one(studentProfiles, {
    fields: [completedCourses.studentProfileId],
    references: [studentProfiles.id],
  }),
  course: one(courses, {
    fields: [completedCourses.courseId],
    references: [courses.id],
  }),
}));

// Planned courses (future semesters)
export const plannedCourses = pgTable("planned_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentProfileId: varchar("student_profile_id").notNull().references(() => studentProfiles.id),
  courseId: varchar("course_id").notNull().references(() => courses.id),
  semester: varchar("semester", { length: 20 }).notNull(),
  year: integer("year").notNull(),
  credits: integer("credits").notNull(),
  order: integer("order").default(0),
});

export const plannedCoursesRelations = relations(plannedCourses, ({ one }) => ({
  studentProfile: one(studentProfiles, {
    fields: [plannedCourses.studentProfileId],
    references: [studentProfiles.id],
  }),
  course: one(courses, {
    fields: [plannedCourses.courseId],
    references: [courses.id],
  }),
}));

// Audit results (cached)
export const auditResults = pgTable("audit_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentProfileId: varchar("student_profile_id").notNull().references(() => studentProfiles.id),
  results: jsonb("results").notNull(),
  cumulativeGpa: real("cumulative_gpa"),
  majorGpa: real("major_gpa"),
  totalCreditsCompleted: integer("total_credits_completed").default(0),
  totalCreditsPlanned: integer("total_credits_planned").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertCourseSchema = createInsertSchema(courses).omit({ id: true });
export const insertDegreeProgramSchema = createInsertSchema(degreePrograms).omit({ id: true });
export const insertDegreeRequirementSchema = createInsertSchema(degreeRequirements).omit({ id: true });
export const insertRequirementCourseSchema = createInsertSchema(requirementCourses).omit({ id: true });
export const insertStudentProfileSchema = createInsertSchema(studentProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCompletedCourseSchema = createInsertSchema(completedCourses).omit({ id: true });
export const insertPlannedCourseSchema = createInsertSchema(plannedCourses).omit({ id: true });

// Types
export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type DegreeProgram = typeof degreePrograms.$inferSelect;
export type InsertDegreeProgram = z.infer<typeof insertDegreeProgramSchema>;
export type DegreeRequirement = typeof degreeRequirements.$inferSelect;
export type InsertDegreeRequirement = z.infer<typeof insertDegreeRequirementSchema>;
export type RequirementCourse = typeof requirementCourses.$inferSelect;
export type InsertRequirementCourse = z.infer<typeof insertRequirementCourseSchema>;
export type StudentProfile = typeof studentProfiles.$inferSelect;
export type InsertStudentProfile = z.infer<typeof insertStudentProfileSchema>;
export type CompletedCourse = typeof completedCourses.$inferSelect;
export type InsertCompletedCourse = z.infer<typeof insertCompletedCourseSchema>;
export type PlannedCourse = typeof plannedCourses.$inferSelect;
export type InsertPlannedCourse = z.infer<typeof insertPlannedCourseSchema>;
export type AuditResult = typeof auditResults.$inferSelect;

// Extended types for frontend
export type CourseWithDetails = Course & {
  grade?: string;
  semester?: string;
  year?: number;
  status?: 'completed' | 'planned' | 'available';
};

export type RequirementStatus = {
  id: string;
  name: string;
  type: string;
  creditsRequired: number;
  creditsCompleted: number;
  creditsPlanned: number;
  status: 'met' | 'in_progress' | 'not_started';
  courses: {
    course: Course;
    status: 'completed' | 'planned' | 'available';
    grade?: string;
  }[];
};

export type AuditResultData = {
  requirements: RequirementStatus[];
  cumulativeGpa: number;
  majorGpa: number;
  totalCreditsRequired: number;
  totalCreditsCompleted: number;
  totalCreditsPlanned: number;
  overallProgress: number;
};

export type SemesterPlan = {
  semester: string;
  year: number;
  courses: (PlannedCourse & { course: Course })[];
  totalCredits: number;
};
