import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, ExternalLink } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import {
  calculateRoadmapCompletion,
  generateWeeklyRoadmap,
} from '../../utils/gapMath';

export function StudentRoadmap() {
  const { roles, resources, userAssessments, getCompletedTaskIds, toggleRoadmapTask } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const requestedRoleId = searchParams.get('role');
  const activeAssessment =
    userAssessments.find((a) => a.roleId === requestedRoleId) ?? userAssessments[0] ?? null;
  const activeRole = activeAssessment
    ? roles.find((r) => r.id === activeAssessment.roleId) ?? null
    : null;

  if (!activeAssessment || !activeRole) {
    return (
      <AppShell
        breadcrumb="Weekly Roadmap"
        title="Personalised Weekly Roadmap"
        subtitle="Your rule-based learning schedule is generated from your skill gaps sorted by priority."
      >
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No roadmap generated yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Complete a role assessment first. PathPilot will sort every missing skill by priority =
            w(i) × (r(i) − s(i)) and schedule free resources into balanced weekly milestones.
          </p>
          <Link
            to="/student/roles"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Start an Assessment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </AppShell>
    );
  }

  const weeks = generateWeeklyRoadmap(activeRole, activeAssessment.skillScores, resources);
  const completedTaskIds = getCompletedTaskIds(activeRole.id);
  const completedSet = new Set(completedTaskIds);
  const progress = calculateRoadmapCompletion(weeks, completedTaskIds);

  const filteredWeeks = weeks
    .map((week) => ({
      ...week,
      tasks: week.tasks.filter((task) => {
        if (statusFilter === 'completed') return completedSet.has(task.id);
        if (statusFilter === 'pending') return !completedSet.has(task.id);
        return true;
      }),
    }))
    .filter((week) => week.tasks.length > 0);

  return (
    <AppShell
      breadcrumb="Weekly Roadmap"
      title={`Weekly Learning Roadmap — ${activeRole.shortTitle}`}
      subtitle="Tasks are ordered strictly by Priority = w(i) × (r(i) − s(i)), focusing highest-impact gaps in Week 1."
      action={
        <Link
          to={`/student/results?role=${encodeURIComponent(activeRole.id)}`}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          View Math Breakdown
        </Link>
      }
    >
      {/* Role switcher */}
      {userAssessments.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Assessed roles:</span>
          {userAssessments.map((asm) => {
            const r = roles.find((item) => item.id === asm.roleId);
            if (!r) return null;
            const active = r.id === activeRole.id;
            return (
              <button
                key={asm.id}
                type="button"
                onClick={() => setSearchParams({ role: r.id })}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {r.shortTitle}
              </button>
            );
          })}
        </div>
      )}

      {weeks.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-emerald-900">
            Zero Skill Gaps Detected
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-emerald-800">
            Your assessed proficiency meets or exceeds the industry target for every core skill in{' '}
            {activeRole.title}.
          </p>
        </div>
      ) : (
        <>
          {/* Progress Header + Status Filter */}
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    Overall Roadmap Completion
                  </span>
                  <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                    {progress.pct}% · {progress.completed}/{progress.total} tasks ·{' '}
                    {progress.completedHours}/{progress.totalHours} hrs
                  </span>
                </div>
                <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${progress.pct}%` }}
                  />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['all', 'pending', 'completed'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      statusFilter === tab
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredWeeks.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No tasks match the selected filter ({statusFilter}).
            </div>
          ) : (
            <div className="space-y-6">
              {filteredWeeks.map((week) => (
                <section
                  key={week.weekNumber}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <div className="flex flex-col justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Week {week.weekNumber}: {week.focusLabel}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {week.totalHours} estimated hrs
                    </div>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {week.tasks.map((task) => {
                      const done = completedSet.has(task.id);
                      const priorityColor =
                        task.priorityTier === 'High'
                          ? 'text-rose-700'
                          : task.priorityTier === 'Medium'
                            ? 'text-amber-700'
                            : 'text-slate-600';

                      return (
                        <li
                          key={task.id}
                          className={`flex flex-col gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                            done ? 'bg-emerald-50/35' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <input
                              type="checkbox"
                              id={`task-${task.id}`}
                              checked={done}
                              onChange={() => toggleRoadmapTask(activeRole.id, task.id)}
                              className="mt-1 h-4.5 w-4.5 shrink-0 cursor-pointer rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className={`font-semibold ${priorityColor}`}>
                                  {task.priorityTier} Priority
                                </span>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono text-slate-500 tabular-nums">
                                  w×gap = {task.priority}
                                </span>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-slate-600">{task.skillName}</span>
                              </div>

                              <label
                                htmlFor={`task-${task.id}`}
                                className={`mt-1 block cursor-pointer text-sm font-semibold ${
                                  done ? 'text-slate-500 line-through' : 'text-slate-900'
                                }`}
                              >
                                {task.resource.title}
                              </label>
                              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                {task.resource.description}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                <span>{task.resource.platform}</span>
                                <span aria-hidden="true">·</span>
                                <span>{task.resource.level}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {task.resource.estimatedHours} hrs
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  Current {task.currentLevel} → Target {task.requiredLevel}
                                </span>
                              </div>
                            </div>
                          </div>

                          <a
                            href={task.resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 whitespace-nowrap"
                          >
                            Open Resource
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
