import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckSquare, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import { calculateWeightedGap, getGapBandLabel } from '../../utils/gapMath';

export function StudentResults() {
  const { roles, userAssessments } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [chartType, setChartType] = useState<'bar' | 'radar'>('bar');

  const requestedRoleId = searchParams.get('role');
  const activeAssessment =
    userAssessments.find((a) => a.roleId === requestedRoleId) ?? userAssessments[0] ?? null;
  const activeRole = activeAssessment
    ? roles.find((r) => r.id === activeAssessment.roleId) ?? null
    : null;

  if (!activeAssessment || !activeRole) {
    return (
      <AppShell
        breadcrumb="Results"
        title="Explainable Gap Results"
        subtitle="Complete an assessment to view your mathematical breakdown and skill comparison chart."
      >
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No results to display yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Take a skill assessment for any engineering role to inspect your exact Gap Score G,
            per-skill weighted contributions, and formula math.
          </p>
          <Link
            to="/student/roles"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Choose a Role to Assess
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </AppShell>
    );
  }

  const result = calculateWeightedGap(activeRole, activeAssessment.skillScores);
  const band = getGapBandLabel(result.gapScore);

  const chartData = result.rows.map((row) => ({
    name: row.skillName.length > 18 ? `${row.skillName.slice(0, 16)}…` : row.skillName,
    fullName: row.skillName,
    Required: row.requiredLevel,
    Current: row.currentLevel,
  }));

  const numeratorTerms = result.rows.map((r) => `${r.weight}×max(0,${r.requiredLevel}-${r.currentLevel})`);
  const denominatorTerms = result.rows.map((r) => `${r.weight}×${r.requiredLevel}`);

  return (
    <AppShell
      breadcrumb="Results"
      title="Explainable Skill-Gap Results"
      subtitle={`Transparent breakdown for ${activeRole.title}. Every number comes directly from the deterministic weighted gap equation.`}
      action={
        <Link
          to={`/student/roadmap?role=${encodeURIComponent(activeRole.id)}`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <CheckSquare className="h-4 w-4" aria-hidden="true" />
          Open Weekly Roadmap
        </Link>
      }
    >
      {/* Switcher if student assessed multiple roles */}
      {userAssessments.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Assessed roles:</span>
          {userAssessments.map((asm) => {
            const roleItem = roles.find((r) => r.id === asm.roleId);
            if (!roleItem) return null;
            const active = asm.roleId === activeRole.id;
            return (
              <button
                key={asm.id}
                type="button"
                onClick={() => setSearchParams({ role: asm.roleId })}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {roleItem.shortTitle}
              </button>
            );
          })}
        </div>
      )}

      {/* Summary KPI Row */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Weighted Gap Score (G)</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {result.gapScore.toFixed(3)}
          </dd>
          <p className="mt-1 text-xs text-slate-500">
            {(result.gapScore * 100).toFixed(1)}% · {band.label}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Readiness Score (1 − G)</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums">
            {(result.readinessScore * 100).toFixed(1)}%
          </dd>
          <p className="mt-1 text-xs text-slate-500">0.00 = zero gap, 1.00 = max gap</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Numerator Σ w·max(0, r−s)</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {result.numeratorSum}
          </dd>
          <p className="mt-1 text-xs text-slate-500">Total weighted skill deficit</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <dt className="text-xs font-medium text-slate-500">Denominator Σ w·r</dt>
          <dd className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {result.denominatorSum}
          </dd>
          <p className="mt-1 text-xs text-slate-500">Total weighted benchmark target</p>
        </div>
      </dl>

      {/* Chart + Step-by-Step Formula Panel */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Required vs. Assessed Profile
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Visual comparison of r(i) benchmark versus your current s(i).
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartType === 'bar'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bar Chart
              </button>
              <button
                type="button"
                onClick={() => setChartType('radar')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartType === 'radar'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Radar Chart
              </button>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 5]}
                    ticks={[0, 1, 2, 3, 4, 5]}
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
                    labelFormatter={(_l, p) => p?.[0]?.payload?.fullName ?? ''}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Required" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="Current" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              ) : (
                <RadarChart data={chartData} outerRadius="72%">
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 5]}
                    tick={{ fill: '#64748b', fontSize: 10 }}
                  />
                  <Radar
                    name="Required"
                    dataKey="Required"
                    stroke="#4f46e5"
                    fill="#4f46e5"
                    fillOpacity={0.18}
                  />
                  <Radar
                    name="Current"
                    dataKey="Current"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.28}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Step-by-Step Math */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Step-by-Step Formula Math</h2>
          <p className="mt-1 text-xs text-slate-500">
            Exact substitution from your ratings into the Weighted Gap Score formula.
          </p>

          <div className="mt-4 space-y-4 font-mono text-xs text-slate-800">
            <div>
              <p className="font-sans text-xs font-medium text-slate-500">1. General Equation</p>
              <div className="mt-1.5 rounded-lg bg-slate-50 p-3">
                G = [ Σ w(i) · max(0, r(i) − s(i)) ] / [ Σ w(i) · r(i) ]
              </div>
            </div>

            <div>
              <p className="font-sans text-xs font-medium text-slate-500">
                2. Numerator (Weighted Deficit)
              </p>
              <div className="mt-1.5 rounded-lg bg-slate-50 p-3 leading-relaxed break-words">
                {numeratorTerms.join(' + ')} = <strong>{result.numeratorSum}</strong>
              </div>
            </div>

            <div>
              <p className="font-sans text-xs font-medium text-slate-500">
                3. Denominator (Target Capacity)
              </p>
              <div className="mt-1.5 rounded-lg bg-slate-50 p-3 leading-relaxed break-words">
                {denominatorTerms.join(' + ')} = <strong>{result.denominatorSum}</strong>
              </div>
            </div>

            <div>
              <p className="font-sans text-xs font-medium text-slate-500">4. Final Evaluation</p>
              <div className="mt-1.5 rounded-lg bg-indigo-50 p-3 text-indigo-900">
                G = {result.numeratorSum} / {result.denominatorSum} ={' '}
                <strong>{result.gapScore.toFixed(4)}</strong>
                <br />
                Readiness = 1 − {result.gapScore.toFixed(4)} ={' '}
                <strong>{(result.readinessScore * 100).toFixed(1)}%</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Breakdown Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Skill-by-Skill Gap Breakdown</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Priority equals w(i) × max(0, r(i) − s(i)) and directly drives Weekly Roadmap ordering.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="px-6 py-3">Skill</th>
                <th className="px-4 py-3 text-right">w(i)</th>
                <th className="px-4 py-3 text-right">r(i)</th>
                <th className="px-4 py-3 text-right">s(i)</th>
                <th className="px-4 py-3 text-right">Gap max(0, r−s)</th>
                <th className="px-4 py-3 text-right">Weighted Gap</th>
                <th className="px-4 py-3 text-right">Share of Target</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.rows.map((row) => {
                const statusColor =
                  row.status === 'Mastered'
                    ? 'text-emerald-700'
                    : row.status === 'Moderate Gap'
                      ? 'text-amber-700'
                      : 'text-rose-700';

                return (
                  <tr key={row.skillId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-slate-900">{row.skillName}</div>
                      <div className="text-xs text-slate-500">{row.category}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.weight}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.requiredLevel}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-900 font-medium tabular-nums">
                      {row.currentLevel}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {row.rawGap}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {row.weightedGap}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                      {row.contributionPct.toFixed(1)}%
                    </td>
                    <td className={`px-6 py-3.5 text-xs font-semibold ${statusColor}`}>
                      {row.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
