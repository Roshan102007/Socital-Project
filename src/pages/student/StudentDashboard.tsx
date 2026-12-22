import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Briefcase, CheckSquare, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { useApp } from '../../context/AppContext';
import {
  calculateRoadmapCompletion,
  calculateWeightedGap,
  generateWeeklyRoadmap,
} from '../../utils/gapMath';

export function StudentDashboard() {
  const { currentUser, roles, resources, latestAssessment, getCompletedTaskIds } = useApp();

  const targetRole = latestAssessment
    ? roles.find((r) => r.id === latestAssessment.roleId) ?? null
    : null;

  if (!latestAssessment || !targetRole) {
    return (
      <AppShell
        breadcrumb="Dashboard"
        title={`Welcome, ${currentUser?.name.split(' ')[0] ?? 'Student'}`}
        subtitle="Start with a self-assessment to measure your weighted skill gap and generate a personalised weekly roadmap."
        action={
          <Link
            to="/student/roles"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            Take Assessment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      >
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center sm:px-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            No assessment completed yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Select one of the {roles.length} benchmarked engineering roles, rate your proficiency
            from 0 to 5 on each core skill, and PathPilot will compute your exact Gap Score (G) and
            weekly study plan.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/student/roles"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
            >
              Browse Engineering Roles
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Role preview strip */}
        <div className="mt-8">
          <h3 className="text-sm font-semibold text-slate-900">Available Target Roles</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {roles.slice(0, 3).map((role) => (
              <div
                key={role.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    {role.department} · {role.skills.length} skills
                  </p>
                  <h4 className="mt-1 text-base font-semibold text-slate-900">{role.title}</h4>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{role.description}</p>
                </div>
                <Link
                  to={`/student/assessment/${role.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                >
                  Start Assessment
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  const gapResult = calculateWeightedGap(targetRole, latestAssessment.skillScores);
  const roadmapWeeks = generateWeeklyRoadmap(targetRole, latestAssessment.skillScores, resources);
  const completedTaskIds = getCompletedTaskIds(targetRole.id);
  const roadmapProgress = calculateRoadmapCompletion(roadmapWeeks, completedTaskIds);

  const chartData = gapResult.rows.map((row) => ({
    name: row.skillName.length > 20 ? `${row.skillName.slice(0, 18)}…` : row.skillName,
    fullName: row.skillName,
    Required: row.requiredLevel,
    Current: row.currentLevel,
  }));

  const topGapSkill = [...gapResult.rows]
    .filter((r) => r.rawGap > 0)
    .sort((a, b) => b.priority - a.priority)[0];

  return (
    <AppShell
      breadcrumb="Dashboard"
      title={`Welcome back, ${currentUser?.name.split(' ')[0] ?? 'Student'}`}
      subtitle={`Target Role: ${targetRole.title} · Assessed on ${new Date(
        latestAssessment.assessedAt,
      ).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
      action={
        <Link
          to={`/student/assessment/${targetRole.id}`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          Retake Assessment
        </Link>
      }
    >
      {/* Primary Overview Split */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Gauge Card */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <p className="text-xs font-medium text-slate-500">Overall Career Readiness</p>
          <div className="mt-2">
            <ReadinessGauge gapScore={gapResult.gapScore} size={196} />
          </div>
          <div className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
            <span>
              Mastered: <strong className="font-mono text-emerald-700">{gapResult.masteredCount}</strong>
            </span>
            <span>
              Moderate: <strong className="font-mono text-amber-700">{gapResult.moderateCount}</strong>
            </span>
            <span>
              High Gap: <strong className="font-mono text-rose-700">{gapResult.highCount}</strong>
            </span>
          </div>
        </div>

        {/* Role Summary + Metrics + Quick Actions */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <div>
            <p className="text-xs text-slate-500">
              {targetRole.department} · {targetRole.skills.length} evaluated core skills
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              {targetRole.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{targetRole.description}</p>

            {/* Clean inline KPI strip */}
            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-slate-500">Gap Score (G)</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {gapResult.gapScore.toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Readiness (1 − G)</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                  {Math.round(gapResult.readinessScore * 100)}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Weighted Sum</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {gapResult.numeratorSum}/{gapResult.denominatorSum}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Top Priority</dt>
                <dd className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {topGapSkill ? topGapSkill.skillName : 'All Mastered'}
                </dd>
              </div>
            </dl>

            {/* Roadmap Progress Bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">Weekly Roadmap Completion</span>
                <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                  {roadmapProgress.pct}% ({roadmapProgress.completed}/{roadmapProgress.total} tasks)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${roadmapProgress.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/student/roadmap"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
            >
              <CheckSquare className="h-4 w-4" aria-hidden="true" />
              View Roadmap
            </Link>
            <Link
              to="/student/results"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <ClipboardCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Explainable Results
            </Link>
            <Link
              to="/student/roles"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Switch Role
            </Link>
          </div>
        </div>
      </div>

      {/* Required vs Current Bar Chart */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Required r(i) vs. Current s(i) Proficiency
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Comparison across all {targetRole.skills.length} required skills on the 0–5 rubric.
            </p>
          </div>
          <Link
            to="/student/results"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
          >
            Inspect formula math →
          </Link>
        </div>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: unknown, name: unknown) => [`Level ${value} / 5`, String(name)]}
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName ?? ''}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="Required" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Current" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </AppShell>
  );
}
