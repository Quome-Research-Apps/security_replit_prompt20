import { 
  courses, completedCourses, plannedCourses, studentProfiles, 
  degreePrograms, degreeRequirements, requirementCourses, auditResults,
  type Course, type InsertCourse, type CompletedCourse, type InsertCompletedCourse,
  type PlannedCourse, type InsertPlannedCourse, type StudentProfile, type InsertStudentProfile,
  type DegreeProgram, type InsertDegreeProgram, type DegreeRequirement, type InsertDegreeRequirement,
  type RequirementCourse, type InsertRequirementCourse, type AuditResult
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Courses
  getCourses(): Promise<Course[]>;
  getCourse(id: string): Promise<Course | undefined>;
  getCoursesByIds(ids: string[]): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  
  // Degree Programs
  getDegreePrograms(): Promise<DegreeProgram[]>;
  getDegreeProgram(id: string): Promise<DegreeProgram | undefined>;
  createDegreeProgram(program: InsertDegreeProgram): Promise<DegreeProgram>;
  
  // Degree Requirements
  getRequirementsByProgram(programId: string): Promise<DegreeRequirement[]>;
  createRequirement(requirement: InsertDegreeRequirement): Promise<DegreeRequirement>;
  
  // Requirement Courses
  getCoursesByRequirement(requirementId: string): Promise<(RequirementCourse & { course: Course })[]>;
  getCourseIdsByProgram(programId: string): Promise<string[]>;
  createRequirementCourse(data: InsertRequirementCourse): Promise<RequirementCourse>;
  
  // Student Profiles
  getStudentProfile(userId: string): Promise<StudentProfile | undefined>;
  createOrUpdateStudentProfile(userId: string, data: Partial<InsertStudentProfile>): Promise<StudentProfile>;
  
  // Completed Courses
  getCompletedCourses(studentProfileId: string): Promise<(CompletedCourse & { course: Course })[]>;
  getCompletedCourseIds(studentProfileId: string): Promise<string[]>;
  getCompletedCourseById(id: string): Promise<CompletedCourse | undefined>;
  addCompletedCourse(data: InsertCompletedCourse): Promise<CompletedCourse>;
  deleteCompletedCourse(id: string): Promise<void>;
  
  // Planned Courses
  getPlannedCourses(studentProfileId: string): Promise<(PlannedCourse & { course: Course })[]>;
  getPlannedCourseById(id: string): Promise<PlannedCourse | undefined>;
  addPlannedCourse(data: InsertPlannedCourse): Promise<PlannedCourse>;
  updatePlannedCourse(id: string, data: Partial<InsertPlannedCourse>): Promise<PlannedCourse>;
  deletePlannedCourse(id: string): Promise<void>;
  
  // Audit
  saveAuditResult(studentProfileId: string, results: any, gpa: number, majorGpa: number, completed: number, planned: number): Promise<AuditResult>;
}

export class DatabaseStorage implements IStorage {
  // Courses
  async getCourses(): Promise<Course[]> {
    return db.select().from(courses).orderBy(courses.code);
  }

  async getCourse(id: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course;
  }

  async getCoursesByIds(ids: string[]): Promise<Course[]> {
    if (ids.length === 0) return [];
    return db.select().from(courses).where(inArray(courses.id, ids));
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const [newCourse] = await db.insert(courses).values(course).returning();
    return newCourse;
  }

  // Degree Programs
  async getDegreePrograms(): Promise<DegreeProgram[]> {
    return db.select().from(degreePrograms).orderBy(degreePrograms.name);
  }

  async getDegreeProgram(id: string): Promise<DegreeProgram | undefined> {
    const [program] = await db.select().from(degreePrograms).where(eq(degreePrograms.id, id));
    return program;
  }

  async createDegreeProgram(program: InsertDegreeProgram): Promise<DegreeProgram> {
    const [newProgram] = await db.insert(degreePrograms).values(program).returning();
    return newProgram;
  }

  // Degree Requirements
  async getRequirementsByProgram(programId: string): Promise<DegreeRequirement[]> {
    return db.select().from(degreeRequirements).where(eq(degreeRequirements.degreeProgramId, programId));
  }

  async createRequirement(requirement: InsertDegreeRequirement): Promise<DegreeRequirement> {
    const [newReq] = await db.insert(degreeRequirements).values(requirement).returning();
    return newReq;
  }

  // Requirement Courses
  async getCoursesByRequirement(requirementId: string): Promise<(RequirementCourse & { course: Course })[]> {
    const reqCourses = await db.select().from(requirementCourses).where(eq(requirementCourses.requirementId, requirementId));
    const courseIds = reqCourses.map(rc => rc.courseId);
    const coursesData = await this.getCoursesByIds(courseIds);
    const courseMap = new Map(coursesData.map(c => [c.id, c]));
    return reqCourses.map(rc => ({
      ...rc,
      course: courseMap.get(rc.courseId)!
    })).filter(rc => rc.course);
  }

  async getCourseIdsByProgram(programId: string): Promise<string[]> {
    const requirements = await this.getRequirementsByProgram(programId);
    const allCourseIds: string[] = [];
    
    for (const req of requirements) {
      const reqCourses = await db.select({ courseId: requirementCourses.courseId })
        .from(requirementCourses)
        .where(eq(requirementCourses.requirementId, req.id));
      allCourseIds.push(...reqCourses.map(rc => rc.courseId));
    }
    
    return [...new Set(allCourseIds)];
  }

  async createRequirementCourse(data: InsertRequirementCourse): Promise<RequirementCourse> {
    const [rc] = await db.insert(requirementCourses).values(data).returning();
    return rc;
  }

  // Student Profiles
  async getStudentProfile(userId: string): Promise<StudentProfile | undefined> {
    const [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId));
    return profile;
  }

  async createOrUpdateStudentProfile(userId: string, data: Partial<InsertStudentProfile>): Promise<StudentProfile> {
    const existing = await this.getStudentProfile(userId);
    if (existing) {
      const [updated] = await db.update(studentProfiles)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(studentProfiles.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(studentProfiles)
        .values({ ...data, userId })
        .returning();
      return created;
    }
  }

  // Completed Courses
  async getCompletedCourses(studentProfileId: string): Promise<(CompletedCourse & { course: Course })[]> {
    const completed = await db.select().from(completedCourses)
      .where(eq(completedCourses.studentProfileId, studentProfileId));
    const courseIds = completed.map(c => c.courseId);
    const coursesData = await this.getCoursesByIds(courseIds);
    const courseMap = new Map(coursesData.map(c => [c.id, c]));
    return completed.map(c => ({
      ...c,
      course: courseMap.get(c.courseId)!
    })).filter(c => c.course);
  }

  async getCompletedCourseIds(studentProfileId: string): Promise<string[]> {
    const completed = await db.select({ courseId: completedCourses.courseId })
      .from(completedCourses)
      .where(eq(completedCourses.studentProfileId, studentProfileId));
    return completed.map(c => c.courseId);
  }

  async getCompletedCourseById(id: string): Promise<CompletedCourse | undefined> {
    const [course] = await db.select().from(completedCourses).where(eq(completedCourses.id, id));
    return course;
  }

  async addCompletedCourse(data: InsertCompletedCourse): Promise<CompletedCourse> {
    const [course] = await db.insert(completedCourses).values(data).returning();
    return course;
  }

  async deleteCompletedCourse(id: string): Promise<void> {
    await db.delete(completedCourses).where(eq(completedCourses.id, id));
  }

  // Planned Courses
  async getPlannedCourses(studentProfileId: string): Promise<(PlannedCourse & { course: Course })[]> {
    const planned = await db.select().from(plannedCourses)
      .where(eq(plannedCourses.studentProfileId, studentProfileId));
    const courseIds = planned.map(p => p.courseId);
    const coursesData = await this.getCoursesByIds(courseIds);
    const courseMap = new Map(coursesData.map(c => [c.id, c]));
    return planned.map(p => ({
      ...p,
      course: courseMap.get(p.courseId)!
    })).filter(p => p.course);
  }

  async getPlannedCourseById(id: string): Promise<PlannedCourse | undefined> {
    const [course] = await db.select().from(plannedCourses).where(eq(plannedCourses.id, id));
    return course;
  }

  async addPlannedCourse(data: InsertPlannedCourse): Promise<PlannedCourse> {
    const [course] = await db.insert(plannedCourses).values(data).returning();
    return course;
  }

  async updatePlannedCourse(id: string, data: Partial<InsertPlannedCourse>): Promise<PlannedCourse> {
    const [updated] = await db.update(plannedCourses)
      .set(data)
      .where(eq(plannedCourses.id, id))
      .returning();
    return updated;
  }

  async deletePlannedCourse(id: string): Promise<void> {
    await db.delete(plannedCourses).where(eq(plannedCourses.id, id));
  }

  // Audit
  async saveAuditResult(studentProfileId: string, results: any, gpa: number, majorGpa: number, completed: number, planned: number): Promise<AuditResult> {
    const [result] = await db.insert(auditResults).values({
      studentProfileId,
      results,
      cumulativeGpa: gpa,
      majorGpa,
      totalCreditsCompleted: completed,
      totalCreditsPlanned: planned,
    }).returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
