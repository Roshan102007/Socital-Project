import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type {
  AnonymisedCohortRecord,
  EngineeringBranch,
  JobRole,
  LearningResource,
  StudentAssessment,
  StudyYear,
  UserAccount,
  UserRole,
} from '../types/pathpilot';
import {
  calculateRoadmapCompletion,
  calculateWeightedGap,
  generateWeeklyRoadmap,
} from '../utils/gapMath';
import {
  loadInitialSnapshot,
  saveAssessments,
  saveCohortRecords,
  saveCompletedTasks,
  saveResources,
  saveRoles,
  saveSessionUserId,
  saveUsers,
} from '../utils/storage';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  branch?: EngineeringBranch;
  year?: StudyYear;
  dpdpConsent: boolean;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  currentUser: UserAccount | null;
  roles: JobRole[];
  resources: LearningResource[];
  cohortRecords: AnonymisedCohortRecord[];
  userAssessments: StudentAssessment[];
  latestAssessment: StudentAssessment | null;
  login: (email: string, password: string, expectedRole: UserRole) => ActionResult;
  demoLogin: (role: UserRole) => void;
  register: (payload: RegisterPayload) => ActionResult;
  logout: () => void;
  submitAssessment: (roleId: string, skillScores: Record<string, number>) => StudentAssessment | null;
  getCompletedTaskIds: (roleId: string) => string[];
  toggleRoadmapTask: (roleId: string, taskId: string) => void;
  addRole: (role: Omit<JobRole, 'id' | 'updatedAt'>) => JobRole;
  updateRole: (role: JobRole) => void;
  deleteRole: (roleId: string) => void;
  addResource: (resource: Omit<LearningResource, 'id'>) => LearningResource;
  updateResource: (resource: LearningResource) => void;
  deleteResource: (resourceId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [snapshot] = useState(() => loadInitialSnapshot());
  const [users, setUsers] = useState<UserAccount[]>(snapshot.users);
  const [sessionUserId, setSessionUserId] = useState<string | null>(snapshot.sessionUserId);
  const [roles, setRoles] = useState<JobRole[]>(snapshot.roles);
  const [resources, setResources] = useState<LearningResource[]>(snapshot.resources);
  const [assessments, setAssessments] = useState<StudentAssessment[]>(snapshot.assessments);
  const [completedTasksByUser, setCompletedTasksByUser] = useState<
    Record<string, Record<string, string[]>>
  >(snapshot.completedTasksByUser);
  const [cohortRecords, setCohortRecords] = useState<AnonymisedCohortRecord[]>(
    snapshot.cohortRecords,
  );

  const currentUser = useMemo(
    () => users.find((u) => u.id === sessionUserId) ?? null,
    [users, sessionUserId],
  );

  const userAssessments = useMemo(() => {
    if (!currentUser) return [];
    return assessments
      .filter((a) => a.userId === currentUser.id)
      .sort((a, b) => new Date(b.assessedAt).getTime() - new Date(a.assessedAt).getTime());
  }, [assessments, currentUser]);

  const latestAssessment = userAssessments[0] ?? null;

  const login = useCallback(
    (email: string, password: string, expectedRole: UserRole): ActionResult => {
      const normalised = email.trim().toLowerCase();
      const matched = users.find((u) => u.email.toLowerCase() === normalised);
      if (!matched) {
        return { ok: false, error: 'No account found with this email address.' };
      }
      if (matched.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      if (matched.role !== expectedRole) {
        const label = matched.role === 'admin' ? 'Admin / Faculty' : 'Student';
        return {
          ok: false,
          error: `This account is registered as ${label}. Switch the role toggle to sign in.`,
        };
      }
      setSessionUserId(matched.id);
      saveSessionUserId(matched.id);
      return { ok: true };
    },
    [users],
  );

  const demoLogin = useCallback(
    (role: UserRole) => {
      const target = users.find((u) => u.isDemo && u.role === role) ?? users.find((u) => u.role === role);
      if (target) {
        setSessionUserId(target.id);
        saveSessionUserId(target.id);
      }
    },
    [users],
  );

  const register = useCallback(
    (payload: RegisterPayload): ActionResult => {
      const trimmedEmail = payload.email.trim().toLowerCase();
      if (!payload.dpdpConsent) {
        return { ok: false, error: 'DPDP Act 2023 privacy consent is required to register.' };
      }
      if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: payload.name.trim(),
        email: trimmedEmail,
        password: payload.password,
        role: payload.role,
        branch: payload.role === 'student' ? payload.branch ?? 'CSE' : undefined,
        year: payload.role === 'student' ? payload.year ?? '3rd Year' : undefined,
        dpdpConsentAt: new Date().toISOString(),
      };

      const nextUsers = [...users, newUser];
      setUsers(nextUsers);
      saveUsers(nextUsers);
      setSessionUserId(newUser.id);
      saveSessionUserId(newUser.id);
      return { ok: true };
    },
    [users],
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    saveSessionUserId(null);
  }, []);

  const submitAssessment = useCallback(
    (roleId: string, skillScores: Record<string, number>): StudentAssessment | null => {
      if (!currentUser) return null;
      const role = roles.find((r) => r.id === roleId);
      if (!role) return null;

      const result = calculateWeightedGap(role, skillScores);
      const cohortRefId = `ANON-${currentUser.id.slice(-4).toUpperCase()}-${role.id.slice(0, 3).toUpperCase()}`;
      const assessedAt = new Date().toISOString();

      const newAssessment: StudentAssessment = {
        id: `asm-${Date.now()}`,
        userId: currentUser.id,
        cohortRefId,
        roleId,
        branch: currentUser.branch ?? 'CSE',
        year: currentUser.year ?? '3rd Year',
        skillScores: { ...skillScores },
        gapScore: result.gapScore,
        readinessScore: result.readinessScore,
        numeratorSum: result.numeratorSum,
        denominatorSum: result.denominatorSum,
        assessedAt,
      };

      const nextAssessments = [
        newAssessment,
        ...assessments.filter((a) => !(a.userId === currentUser.id && a.roleId === roleId)),
      ];
      setAssessments(nextAssessments);
      saveAssessments(nextAssessments);

      // Compute current roadmap completion pct for anonymised cohort sync
      const weeks = generateWeeklyRoadmap(role, skillScores, resources);
      const completedIds = completedTasksByUser[currentUser.id]?.[roleId] ?? [];
      const completion = calculateRoadmapCompletion(weeks, completedIds);

      // Store strictly anonymised cohort entry (zero name / email / userId)
      const anonEntry: AnonymisedCohortRecord = {
        cohortRefId,
        roleId,
        branch: currentUser.branch ?? 'CSE',
        year: currentUser.year ?? '3rd Year',
        skillScores: { ...skillScores },
        gapScore: result.gapScore,
        roadmapCompletionPct: completion.pct,
        assessedAt,
      };

      const nextCohort = [
        anonEntry,
        ...cohortRecords.filter((rec) => rec.cohortRefId !== cohortRefId),
      ];
      setCohortRecords(nextCohort);
      saveCohortRecords(nextCohort);

      return newAssessment;
    },
    [assessments, cohortRecords, completedTasksByUser, currentUser, resources, roles],
  );

  const getCompletedTaskIds = useCallback(
    (roleId: string): string[] => {
      if (!currentUser) return [];
      return completedTasksByUser[currentUser.id]?.[roleId] ?? [];
    },
    [completedTasksByUser, currentUser],
  );

  const toggleRoadmapTask = useCallback(
    (roleId: string, taskId: string) => {
      if (!currentUser) return;
      const userMap = completedTasksByUser[currentUser.id] ?? {};
      const existing = userMap[roleId] ?? [];
      const exists = existing.includes(taskId);
      const updatedRoleTasks = exists
        ? existing.filter((id) => id !== taskId)
        : [...existing, taskId];

      const nextMap = {
        ...completedTasksByUser,
        [currentUser.id]: {
          ...userMap,
          [roleId]: updatedRoleTasks,
        },
      };
      setCompletedTasksByUser(nextMap);
      saveCompletedTasks(nextMap);

      // Sync anonymised completion percentage to cohort records
      const role = roles.find((r) => r.id === roleId);
      const assessment = assessments.find(
        (a) => a.userId === currentUser.id && a.roleId === roleId,
      );
      if (role && assessment) {
        const weeks = generateWeeklyRoadmap(role, assessment.skillScores, resources);
        const completion = calculateRoadmapCompletion(weeks, updatedRoleTasks);
        const nextCohort = cohortRecords.map((rec) =>
          rec.cohortRefId === assessment.cohortRefId
            ? { ...rec, roadmapCompletionPct: completion.pct }
            : rec,
        );
        setCohortRecords(nextCohort);
        saveCohortRecords(nextCohort);
      }
    },
    [assessments, cohortRecords, completedTasksByUser, currentUser, resources, roles],
  );

  const addRole = useCallback(
    (payload: Omit<JobRole, 'id' | 'updatedAt'>): JobRole => {
      const baseSlug = slugify(payload.title) || `role-${Date.now()}`;
      const uniqueId = roles.some((r) => r.id === baseSlug) ? `${baseSlug}-${Date.now().toString().slice(-3)}` : baseSlug;
      const newRole: JobRole = {
        ...payload,
        id: uniqueId,
        updatedAt: new Date().toISOString(),
      };
      const next = [...roles, newRole];
      setRoles(next);
      saveRoles(next);
      return newRole;
    },
    [roles],
  );

  const updateRole = useCallback(
    (updated: JobRole) => {
      const next = roles.map((r) =>
        r.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : r,
      );
      setRoles(next);
      saveRoles(next);
    },
    [roles],
  );

  const deleteRole = useCallback(
    (roleId: string) => {
      const next = roles.filter((r) => r.id !== roleId);
      setRoles(next);
      saveRoles(next);
    },
    [roles],
  );

  const addResource = useCallback(
    (payload: Omit<LearningResource, 'id'>): LearningResource => {
      const newRes: LearningResource = {
        ...payload,
        id: `res-${Date.now()}`,
      };
      const next = [newRes, ...resources];
      setResources(next);
      saveResources(next);
      return newRes;
    },
    [resources],
  );

  const updateResource = useCallback(
    (updated: LearningResource) => {
      const next = resources.map((res) => (res.id === updated.id ? updated : res));
      setResources(next);
      saveResources(next);
    },
    [resources],
  );

  const deleteResource = useCallback(
    (resourceId: string) => {
      const next = resources.filter((res) => res.id !== resourceId);
      setResources(next);
      saveResources(next);
    },
    [resources],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      currentUser,
      roles,
      resources,
      cohortRecords,
      userAssessments,
      latestAssessment,
      login,
      demoLogin,
      register,
      logout,
      submitAssessment,
      getCompletedTaskIds,
      toggleRoadmapTask,
      addRole,
      updateRole,
      deleteRole,
      addResource,
      updateResource,
      deleteResource,
    }),
    [
      currentUser,
      roles,
      resources,
      cohortRecords,
      userAssessments,
      latestAssessment,
      login,
      demoLogin,
      register,
      logout,
      submitAssessment,
      getCompletedTaskIds,
      toggleRoadmapTask,
      addRole,
      updateRole,
      deleteRole,
      addResource,
      updateResource,
      deleteResource,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
