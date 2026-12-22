import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import { ENGINEERING_BRANCHES, STUDY_YEARS } from '../../types/pathpilot';
import { computeCohortAnalytics } from '../../utils/gapMath';

export function AdminDashboard() {
  const { cohortRecords, roles } = useApp();
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [yearFilter, setYearFilter] = useState<string>('All');

  const analytics = useMemo(
    () => computeCohortAnalytics(cohortRecords, roles, { branch: branchFilter, year: yearFilter }),
    [cohortRecords, roles, branchFilter, yearFilter],
  );

  const missingChartData = analytics.topMissingSkills.map((item) => ({
    name: item.skillName.length > 24 ? `${item.skillName.slice(0, 22)}…` : item.skillName,
    fullName: item.skillName,
    studentsMissing: item.studentsMissing,
    pctMissing: item.pctMissing,
    avgDeficit: item.avgDeficit,
  }));

  return (
    <AppShell
      breadcrumb="Cohort Analytics"
      title="Anonymised Cohort Analytics"
      subtitle="Aggregate curriculum readiness metrics across engineering branches and years. Individual student names and emails are never displayed."
      action={
        <div className="hidden items-center gap-1.5 text-xs font-medium text-emerald-700 sm:flex whitespace-nowrap shrink-0">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          DPDP Act 2023 Anonymised View
        </div>
      }
    >
      {/* Filters Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div className="text-sm text-slate-600">
          Showing aggregate data for{' '}
          <strong className="font-mono font-semibold text-slate-900 tabular-nums">
            {analytics.totalAssessed}
          </strong>{' '}
          anonymised assessment record{analytics.totalAssessed === 1 ? '' : 's'}.
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-branch" className="text-xs font-medium text-slate-600">
              Branch
            </label>
            <select
              id="filter-branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Branches</option>
              {ENGINEERING_BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-year" className="text-xs font-medium text-slate-600">
              Year
            </label>
            <select
              id="filter-year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Years</option>
              {STUDY_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {(branchFilter !== 'All' || yearFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setBranchFilter('All');
                setYearFilter('All');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Total Students Assessed</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {analytics.totalAssessed}
          </dd>
          <p className="mt-1 text-xs text-slate-500">Anonymised records in filter</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Average Batch Gap Score</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {analytics.totalAssessed > 0 ? analytics.averageGapScore.toFixed(2) : '—'}
          </dd>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.totalAssessed > 0
              ? `${Math.round(analytics.averageReadinessScore * 100)}% average readiness`
              : 'No matching records'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Most Common Missing Skill</dt>
          <dd className="mt-2 truncate text-base font-bold text-slate-900">
            {analytics.mostCommonMissingSkill ? analytics.mostCommonMissingSkill.skillName : '—'}
          </dd>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.mostCommonMissingSkill
              ? `${analytics.mostCommonMissingSkill.studentsMissing} students (${analytics.mostCommonMissingSkill.pctMissing}%) below target`
              : 'No gaps in current slice'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Avg Roadmap Completion</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums">
            {analytics.totalAssessed > 0 ? `${analytics.avgRoadmapCompletionPct}%` : '—'}
          </dd>
          <p className="mt-1 text-xs text-slate-500">Across assigned weekly tasks</p>
        </div>
      </dl>

      {analytics.totalAssessed === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            No cohort assessments match these filters
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Try selecting All Branches or All Years to inspect the full cohort snapshot.
          </p>
        </div>
      ) : (
        <>
          {/* Charts Grid */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Average Gap Score by Engineering Role
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Lower percentage indicates stronger cohort readiness (G × 100%).
              </p>

              <div className="mt-5 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.gapByRole}
                    margin={{ top: 8, right: 16, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: '#475569', fontSize: 11 }}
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
                      formatter={(val: unknown) => [`${val}% avg gap`, 'Gap Score']}
                    />
                    <Bar dataKey="avgGapPct" radius={[4, 4, 0, 0]} maxBarSize={44}>
                      {analytics.gapByRole.map((entry) => (
                        <Cell
                          key={entry.roleId}
                          fill={
                            entry.avgGapPct === 0
                              ? '#cbd5e1'
                              : entry.avgGapPct <= 25
                                ? '#10b981'
                                : entry.avgGapPct <= 45
                                  ? '#f59e0b'
                                  : '#f43f5e'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Top Missing Skills Across Cohort
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Number of anonymised records currently below required r(i) threshold.
              </p>

              <div className="mt-5 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={missingChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={150}
                      tick={{ fill: '#334155', fontSize: 11 }}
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
                      formatter={(val: unknown, _name: unknown, props: { payload?: { avgDeficit?: number; pctMissing?: number } }) => [
                        `${val} students (${props.payload?.pctMissing ?? 0}%) · avg deficit ${props.payload?.avgDeficit ?? 0}`,
                        'Below Target',
                      ]}
                      labelFormatter={(_l, p) => p?.[0]?.payload?.fullName ?? ''}
                    />
                    <Bar
                      dataKey="studentsMissing"
                      fill="#4f46e5"
                      radius={[0, 4, 4, 0]}
                      maxBarSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Aggregate Role Summary Table */}
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Aggregate Readiness by Role
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Strictly aggregated statistics—no individual student profiles are exposed.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="px-6 py-3">Engineering Role</th>
                    <th className="px-4 py-3 text-right">Records Assessed</th>
                    <th className="px-4 py-3 text-right">Avg Gap (G)</th>
                    <th className="px-4 py-3 text-right">Avg Readiness (1 − G)</th>
                    <th className="px-6 py-3">Batch Band</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.gapByRole.map((row) => {
                    const bandText =
                      row.studentCount === 0
                        ? 'No data'
                        : row.avgGapPct <= 25
                          ? 'Ready'
                          : row.avgGapPct <= 45
                            ? 'Moderate Gap'
                            : 'Needs Intervention';
                    const bandColor =
                      row.studentCount === 0
                        ? 'text-slate-400'
                        : row.avgGapPct <= 25
                          ? 'text-emerald-700'
                          : row.avgGapPct <= 45
                            ? 'text-amber-700'
                            : 'text-rose-700';

                    return (
                      <tr key={row.roleId} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-medium text-slate-900">{row.roleName}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                          {row.studentCount}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                          {row.studentCount > 0 ? `${row.avgGapPct.toFixed(1)}%` : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {row.studentCount > 0 ? `${row.avgReadinessPct.toFixed(1)}%` : '—'}
                        </td>
                        <td className={`px-6 py-3.5 text-xs font-semibold ${bandColor}`}>
                          {bandText}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
