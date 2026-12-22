export type UserRole = 'student' | 'admin';

export type EngineeringBranch = 'CSE' | 'ISE' | 'ECE' | 'EEE' | 'ME';
export type StudyYear = '2nd Year' | '3rd Year' | '4th Year';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  branch?: EngineeringBranch;
  year?: StudyYear;
  dpdpConsentAt?: string;
  isDemo?: boolean;
}

export interface RoleSkill {
  id: string;
  name: string;
  category: string;
  description: string;
  /** Importance weight w(i), range 1 to 3 */
  weight: number;
  /** Required industry proficiency level r(i), range 1 to 5 */
  requiredLevel: number;
}

export interface JobRole {
  id: string;
  title: string;
  shortTitle: string;
  department: string;
  description: string;
  targetOutcome: string;
  skills: RoleSkill[];
  updatedAt: string;
}

export type ResourceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LearningResource {
  id: string;
  title: string;
  skillId: string;
  skillName: string;
  platform: string;
  url: string;
  level: ResourceLevel;
  estimatedHours: number;
  description: string;
}

export interface StudentAssessment {
  id: string;
  userId: string;
  cohortRefId: string;
  roleId: string;
  branch: EngineeringBranch;
  year: StudyYear;
  /** Map of skillId -> student's assessed proficiency s(i) from 0 to 5 */
  skillScores: Record<string, number>;
  /** Calculated weighted gap score G in [0, 1] */
  gapScore: number;
  /** Readiness score (1 - G) in [0, 1] */
  readinessScore: number;
  /** Sum of w(i) * max(0, r(i) - s(i)) */
  numeratorSum: number;
  /** Sum of w(i) * r(i) */
  denominatorSum: number;
  assessedAt: string;
}

/**
 * Strictly anonymised record used by Admin / Faculty Cohort Analytics.
 * Contains zero student names, emails, or direct identifiers.
 */
export interface AnonymisedCohortRecord {
  cohortRefId: string;
  roleId: string;
  branch: EngineeringBranch;
  year: StudyYear;
  skillScores: Record<string, number>;
  gapScore: number;
  roadmapCompletionPct: number;
  assessedAt: string;
}

export interface SkillGapBreakdownRow {
  skillId: string;
  skillName: string;
  category: string;
  weight: number;
  requiredLevel: number;
  currentLevel: number;
  /** max(0, r(i) - s(i)) */
  rawGap: number;
  /** w(i) * max(0, r(i) - s(i)) */
  weightedGap: number;
  /** w(i) * r(i) */
  maxWeighted: number;
  /** priority = w(i) * max(0, r(i) - s(i)) */
  priority: number;
  /** Share of total possible denominator, percentage 0-100 */
  contributionPct: number;
  status: 'Mastered' | 'Moderate Gap' | 'High Gap';
}

export interface GapCalculationResult {
  gapScore: number;
  readinessScore: number;
  numeratorSum: number;
  denominatorSum: number;
  rows: SkillGapBreakdownRow[];
  masteredCount: number;
  moderateCount: number;
  highCount: number;
}

export type PriorityTier = 'High' | 'Medium' | 'Low';

export interface RoadmapTask {
  id: string;
  weekNumber: number;
  skillId: string;
  skillName: string;
  priority: number;
  priorityTier: PriorityTier;
  rawGap: number;
  weight: number;
  currentLevel: number;
  requiredLevel: number;
  resource: LearningResource;
}

export interface RoadmapWeek {
  weekNumber: number;
  focusLabel: string;
  totalHours: number;
  tasks: RoadmapTask[];
}

export interface CohortAnalyticsSummary {
  totalAssessed: number;
  averageGapScore: number;
  averageReadinessScore: number;
  mostCommonMissingSkill: {
    skillId: string;
    skillName: string;
    studentsMissing: number;
    pctMissing: number;
  } | null;
  avgRoadmapCompletionPct: number;
  gapByRole: Array<{
    roleId: string;
    roleName: string;
    shortName: string;
    avgGapPct: number;
    avgReadinessPct: number;
    studentCount: number;
  }>;
  topMissingSkills: Array<{
    skillId: string;
    skillName: string;
    studentsMissing: number;
    pctMissing: number;
    avgDeficit: number;
  }>;
}

export interface ProficiencyDescriptor {
  level: number;
  label: string;
  shortDesc: string;
}

export const PROFICIENCY_SCALE: ProficiencyDescriptor[] = [
  { level: 0, label: 'None', shortDesc: 'No exposure or prior coursework.' },
  { level: 1, label: 'Beginner', shortDesc: 'Familiar with basic terminology only.' },
  { level: 2, label: 'Basic', shortDesc: 'Can follow guided examples and tutorials.' },
  { level: 3, label: 'Intermediate', shortDesc: 'Can build standard modules independently.' },
  { level: 4, label: 'Proficient', shortDesc: 'Applies best practices and debugs confidently.' },
  { level: 5, label: 'Advanced', shortDesc: 'Designs systems, optimizes, and mentors peers.' },
];

export const ENGINEERING_BRANCHES: EngineeringBranch[] = ['CSE', 'ISE', 'ECE', 'EEE', 'ME'];
export const STUDY_YEARS: StudyYear[] = ['2nd Year', '3rd Year', '4th Year'];
