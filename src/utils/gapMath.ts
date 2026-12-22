import type {
  AnonymisedCohortRecord,
  CohortAnalyticsSummary,
  GapCalculationResult,
  JobRole,
  LearningResource,
  PriorityTier,
  RoadmapTask,
  RoadmapWeek,
  SkillGapBreakdownRow,
} from '../types/pathpilot';

/**
 * Exact rule-based Weighted Gap Score formula:
 *
 *   G = [ Σ w(i) * max(0, r(i) - s(i)) ] / [ Σ w(i) * r(i) ]
 *
 * Clamps extra proficiency via max(0, r(i) - s(i)) so strengths in one skill
 * never mask weaknesses in another.
 *
 * Returns G in [0, 1] and Readiness = 1 - G.
 */
export function calculateWeightedGap(
  role: JobRole,
  skillScores: Record<string, number>,
): GapCalculationResult {
  let numeratorSum = 0;
  let denominatorSum = 0;

  const tempRows = role.skills.map((skill) => {
    const w = Math.max(0, skill.weight);
    const r = Math.max(1, skill.requiredLevel);
    const s = Math.min(5, Math.max(0, skillScores[skill.id] ?? 0));
    const rawGap = Math.max(0, r - s);
    const weightedGap = w * rawGap;
    const maxWeighted = w * r;

    numeratorSum += weightedGap;
    denominatorSum += maxWeighted;

    let status: SkillGapBreakdownRow['status'] = 'Mastered';
    if (rawGap >= 2 || weightedGap >= 6) {
      status = 'High Gap';
    } else if (rawGap > 0) {
      status = 'Moderate Gap';
    }

    return {
      skillId: skill.id,
      skillName: skill.name,
      category: skill.category,
      weight: w,
      requiredLevel: r,
      currentLevel: s,
      rawGap,
      weightedGap,
      maxWeighted,
      priority: weightedGap,
      status,
    };
  });

  const rows: SkillGapBreakdownRow[] = tempRows.map((row) => ({
    ...row,
    contributionPct:
      denominatorSum > 0 ? Number(((row.weightedGap / denominatorSum) * 100).toFixed(1)) : 0,
  }));

  const gapScore = denominatorSum > 0 ? Math.min(1, Math.max(0, numeratorSum / denominatorSum)) : 0;
  const readinessScore = 1 - gapScore;

  return {
    gapScore,
    readinessScore,
    numeratorSum,
    denominatorSum,
    rows,
    masteredCount: rows.filter((r) => r.rawGap === 0).length,
    moderateCount: rows.filter((r) => r.status === 'Moderate Gap').length,
    highCount: rows.filter((r) => r.status === 'High Gap').length,
  };
}

export function getPriorityTier(priority: number): PriorityTier {
  if (priority >= 6) return 'High';
  if (priority >= 3) return 'Medium';
  return 'Low';
}

export function getGapBandLabel(gapScore: number): {
  label: string;
  tone: 'emerald' | 'amber' | 'rose';
} {
  if (gapScore <= 0.25) return { label: 'Ready', tone: 'emerald' };
  if (gapScore <= 0.5) return { label: 'Moderate Gap', tone: 'amber' };
  return { label: 'High Gap', tone: 'rose' };
}

/**
 * Rule-based weekly roadmap generator.
 * - Filters all skills where s(i) < r(i).
 * - Calculates priority = w(i) * (r(i) - s(i)).
 * - Sorts missing skills strictly from highest priority to lowest priority.
 * - Maps curated free learning resources into balanced Week 1, Week 2, Week 3, Week 4+ buckets.
 */
export function generateWeeklyRoadmap(
  role: JobRole,
  skillScores: Record<string, number>,
  resources: LearningResource[],
  targetHoursPerWeek = 10,
): RoadmapWeek[] {
  const { rows } = calculateWeightedGap(role, skillScores);

  const missingSkills = rows
    .filter((row) => row.currentLevel < row.requiredLevel)
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.weight !== a.weight) return b.weight - a.weight;
      return b.rawGap - a.rawGap;
    });

  if (missingSkills.length === 0) {
    return [];
  }

  const orderedTasks: Array<Omit<RoadmapTask, 'weekNumber'>> = [];

  for (const skill of missingSkills) {
    const matchedResources = resources
      .filter((res) => res.skillId === skill.skillId)
      .sort((a, b) => {
        const rank = (lvl: LearningResource['level']) =>
          lvl === 'Beginner' ? 0 : lvl === 'Intermediate' ? 1 : 2;
        if (skill.currentLevel <= 1) return rank(a.level) - rank(b.level);
        if (skill.currentLevel >= 3) return rank(b.level) - rank(a.level);
        return rank(a.level) - rank(b.level);
      });

    // Assign 2 resources if the gap is large (rawGap >= 2), otherwise 1 focused resource
    const countToAssign = skill.rawGap >= 2 ? Math.min(2, matchedResources.length) : Math.min(1, matchedResources.length);
    const chosenResources = matchedResources.slice(0, Math.max(1, countToAssign));

    if (chosenResources.length === 0) {
      orderedTasks.push({
        id: `${role.id}:${skill.skillId}:guided-practice`,
        skillId: skill.skillId,
        skillName: skill.skillName,
        priority: skill.priority,
        priorityTier: getPriorityTier(skill.priority),
        rawGap: skill.rawGap,
        weight: skill.weight,
        currentLevel: skill.currentLevel,
        requiredLevel: skill.requiredLevel,
        resource: {
          id: `fallback-${skill.skillId}`,
          title: `Structured Practice Plan: ${skill.skillName}`,
          skillId: skill.skillId,
          skillName: skill.skillName,
          platform: 'Official Documentation',
          url: `https://roadmap.sh/`,
          level: skill.currentLevel <= 1 ? 'Beginner' : 'Intermediate',
          estimatedHours: 4,
          description: 'Review core concepts, build one small hands-on exercise, and document notes.',
        },
      });
    } else {
      for (const res of chosenResources) {
        orderedTasks.push({
          id: `${role.id}:${skill.skillId}:${res.id}`,
          skillId: skill.skillId,
          skillName: skill.skillName,
          priority: skill.priority,
          priorityTier: getPriorityTier(skill.priority),
          rawGap: skill.rawGap,
          weight: skill.weight,
          currentLevel: skill.currentLevel,
          requiredLevel: skill.requiredLevel,
          resource: res,
        });
      }
    }
  }

  const weeks: RoadmapWeek[] = [];
  let currentWeekTasks: RoadmapTask[] = [];
  let currentWeekHours = 0;
  let weekNumber = 1;

  for (const task of orderedTasks) {
    const hours = task.resource.estimatedHours;
    if (currentWeekTasks.length > 0 && currentWeekHours + hours > targetHoursPerWeek) {
      weeks.push({
        weekNumber,
        focusLabel: buildWeekFocusLabel(currentWeekTasks),
        totalHours: currentWeekHours,
        tasks: currentWeekTasks,
      });
      weekNumber += 1;
      currentWeekTasks = [];
      currentWeekHours = 0;
    }

    currentWeekTasks.push({ ...task, weekNumber });
    currentWeekHours += hours;
  }

  if (currentWeekTasks.length > 0) {
    weeks.push({
      weekNumber,
      focusLabel: buildWeekFocusLabel(currentWeekTasks),
      totalHours: currentWeekHours,
      tasks: currentWeekTasks,
    });
  }

  return weeks;
}

function buildWeekFocusLabel(tasks: RoadmapTask[]): string {
  const uniqueSkills = Array.from(new Set(tasks.map((t) => t.skillName)));
  if (uniqueSkills.length === 1) return uniqueSkills[0];
  return `${uniqueSkills[0]} & ${uniqueSkills.length - 1} more`;
}

export function calculateRoadmapCompletion(
  weeks: RoadmapWeek[],
  completedTaskIds: string[],
): { completed: number; total: number; pct: number; completedHours: number; totalHours: number } {
  const completedSet = new Set(completedTaskIds);
  let completed = 0;
  let total = 0;
  let completedHours = 0;
  let totalHours = 0;

  for (const week of weeks) {
    for (const task of week.tasks) {
      total += 1;
      totalHours += task.resource.estimatedHours;
      if (completedSet.has(task.id)) {
        completed += 1;
        completedHours += task.resource.estimatedHours;
      }
    }
  }

  return {
    completed,
    total,
    pct: total > 0 ? Math.round((completed / total) * 100) : 100,
    completedHours,
    totalHours,
  };
}

/**
 * Aggregates strictly anonymised cohort records for the Admin / Faculty dashboard.
 */
export function computeCohortAnalytics(
  records: AnonymisedCohortRecord[],
  roles: JobRole[],
  filters: { branch: string; year: string },
): CohortAnalyticsSummary {
  const filtered = records.filter((rec) => {
    const branchMatch = filters.branch === 'All' || rec.branch === filters.branch;
    const yearMatch = filters.year === 'All' || rec.year === filters.year;
    return branchMatch && yearMatch;
  });

  const roleMap = new Map(roles.map((r) => [r.id, r]));

  if (filtered.length === 0) {
    return {
      totalAssessed: 0,
      averageGapScore: 0,
      averageReadinessScore: 0,
      mostCommonMissingSkill: null,
      avgRoadmapCompletionPct: 0,
      gapByRole: roles.map((r) => ({
        roleId: r.id,
        roleName: r.title,
        shortName: r.shortTitle,
        avgGapPct: 0,
        avgReadinessPct: 0,
        studentCount: 0,
      })),
      topMissingSkills: [],
    };
  }

  let totalGap = 0;
  let totalCompletion = 0;
  const roleBuckets = new Map<string, { sumGap: number; count: number }>();
  const skillBuckets = new Map<
    string,
    { skillName: string; missingCount: number; assessedCount: number; deficitSum: number }
  >();

  for (const rec of filtered) {
    const role = roleMap.get(rec.roleId);
    const dynamicGap = role ? calculateWeightedGap(role, rec.skillScores).gapScore : rec.gapScore;

    totalGap += dynamicGap;
    totalCompletion += rec.roadmapCompletionPct;

    const rBucket = roleBuckets.get(rec.roleId) ?? { sumGap: 0, count: 0 };
    rBucket.sumGap += dynamicGap;
    rBucket.count += 1;
    roleBuckets.set(rec.roleId, rBucket);

    if (role) {
      for (const skill of role.skills) {
        const s = Math.min(5, Math.max(0, rec.skillScores[skill.id] ?? 0));
        const deficit = Math.max(0, skill.requiredLevel - s);
        const sBucket = skillBuckets.get(skill.id) ?? {
          skillName: skill.name,
          missingCount: 0,
          assessedCount: 0,
          deficitSum: 0,
        };
        sBucket.assessedCount += 1;
        if (deficit > 0) {
          sBucket.missingCount += 1;
          sBucket.deficitSum += deficit;
        }
        skillBuckets.set(skill.id, sBucket);
      }
    }
  }

  const averageGapScore = totalGap / filtered.length;
  const avgRoadmapCompletionPct = Math.round(totalCompletion / filtered.length);

  const gapByRole = roles.map((role) => {
    const bucket = roleBuckets.get(role.id);
    if (!bucket || bucket.count === 0) {
      return {
        roleId: role.id,
        roleName: role.title,
        shortName: role.shortTitle,
        avgGapPct: 0,
        avgReadinessPct: 0,
        studentCount: 0,
      };
    }
    const avgG = bucket.sumGap / bucket.count;
    return {
      roleId: role.id,
      roleName: role.title,
      shortName: role.shortTitle,
      avgGapPct: Number((avgG * 100).toFixed(1)),
      avgReadinessPct: Number(((1 - avgG) * 100).toFixed(1)),
      studentCount: bucket.count,
    };
  });

  const topMissingSkills = Array.from(skillBuckets.entries())
    .map(([skillId, data]) => ({
      skillId,
      skillName: data.skillName,
      studentsMissing: data.missingCount,
      pctMissing: Math.round((data.missingCount / filtered.length) * 100),
      avgDeficit:
        data.missingCount > 0 ? Number((data.deficitSum / data.missingCount).toFixed(2)) : 0,
    }))
    .filter((item) => item.studentsMissing > 0)
    .sort((a, b) => {
      if (b.studentsMissing !== a.studentsMissing) return b.studentsMissing - a.studentsMissing;
      return b.avgDeficit - a.avgDeficit;
    })
    .slice(0, 8);

  return {
    totalAssessed: filtered.length,
    averageGapScore,
    averageReadinessScore: 1 - averageGapScore,
    mostCommonMissingSkill: topMissingSkills[0] ?? null,
    avgRoadmapCompletionPct,
    gapByRole,
    topMissingSkills,
  };
}
