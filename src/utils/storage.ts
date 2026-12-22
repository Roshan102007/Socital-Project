import {
  SEED_COHORT_RECORDS,
  SEED_RESOURCES,
  SEED_ROLES,
  SEED_USERS,
} from '../data/seedData';
import type {
  AnonymisedCohortRecord,
  JobRole,
  LearningResource,
  StudentAssessment,
  UserAccount,
} from '../types/pathpilot';

const STORAGE_KEYS = {
  users: 'pathpilot_users_v1',
  session: 'pathpilot_session_v1',
  roles: 'pathpilot_roles_v1',
  resources: 'pathpilot_resources_v1',
  assessments: 'pathpilot_assessments_v1',
  completedTasks: 'pathpilot_completed_tasks_v1',
  cohortRecords: 'pathpilot_cohort_records_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export interface PersistedSnapshot {
  users: UserAccount[];
  sessionUserId: string | null;
  roles: JobRole[];
  resources: LearningResource[];
  assessments: StudentAssessment[];
  completedTasksByUser: Record<string, Record<string, string[]>>;
  cohortRecords: AnonymisedCohortRecord[];
}

/**
 * Storage repository designed to mirror REST API resource boundaries
 * so localStorage can later be swapped with FastAPI endpoints cleanly.
 */
export function loadInitialSnapshot(): PersistedSnapshot {
  const existingUsers = readJson<UserAccount[] | null>(STORAGE_KEYS.users, null);
  const existingRoles = readJson<JobRole[] | null>(STORAGE_KEYS.roles, null);
  const existingResources = readJson<LearningResource[] | null>(STORAGE_KEYS.resources, null);
  const existingCohort = readJson<AnonymisedCohortRecord[] | null>(STORAGE_KEYS.cohortRecords, null);

  const users = existingUsers && existingUsers.length > 0 ? existingUsers : SEED_USERS;
  const roles = existingRoles && existingRoles.length > 0 ? existingRoles : SEED_ROLES;
  const resources = existingResources && existingResources.length > 0 ? existingResources : SEED_RESOURCES;
  const cohortRecords = existingCohort && existingCohort.length > 0 ? existingCohort : SEED_COHORT_RECORDS;

  if (!existingUsers) writeJson(STORAGE_KEYS.users, users);
  if (!existingRoles) writeJson(STORAGE_KEYS.roles, roles);
  if (!existingResources) writeJson(STORAGE_KEYS.resources, resources);
  if (!existingCohort) writeJson(STORAGE_KEYS.cohortRecords, cohortRecords);

  const sessionUserId = readJson<string | null>(STORAGE_KEYS.session, null);
  const assessments = readJson<StudentAssessment[]>(STORAGE_KEYS.assessments, []);
  const completedTasksByUser = readJson<Record<string, Record<string, string[]>>>(
    STORAGE_KEYS.completedTasks,
    {},
  );

  return {
    users,
    sessionUserId,
    roles,
    resources,
    assessments,
    completedTasksByUser,
    cohortRecords,
  };
}

export function saveUsers(users: UserAccount[]): void {
  writeJson(STORAGE_KEYS.users, users);
}

export function saveSessionUserId(userId: string | null): void {
  if (userId === null) {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  } else {
    writeJson(STORAGE_KEYS.session, userId);
  }
}

export function saveRoles(roles: JobRole[]): void {
  writeJson(STORAGE_KEYS.roles, roles);
}

export function saveResources(resources: LearningResource[]): void {
  writeJson(STORAGE_KEYS.resources, resources);
}

export function saveAssessments(assessments: StudentAssessment[]): void {
  writeJson(STORAGE_KEYS.assessments, assessments);
}

export function saveCompletedTasks(
  completedTasksByUser: Record<string, Record<string, string[]>>,
): void {
  writeJson(STORAGE_KEYS.completedTasks, completedTasksByUser);
}

export function saveCohortRecords(records: AnonymisedCohortRecord[]): void {
  writeJson(STORAGE_KEYS.cohortRecords, records);
}
