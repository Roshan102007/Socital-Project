import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';

export function StudentRoles() {
  const { roles, userAssessments } = useApp();

  const latestByRole = new Map(userAssessments.map((a) => [a.roleId, a]));

  return (
    <AppShell
      breadcrumb="Job Roles"
      title="Engineering Job Roles"
      subtitle="Select a target career role to evaluate your skill proficiency on the 0–5 rubric and calculate your weighted gap score."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => {
          const previous = latestByRole.get(role.id);
          const totalWeight = role.skills.reduce((sum, s) => sum + s.weight, 0);

          return (
            <article
              key={role.id}
              className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{role.department}</span>
                  <span className="font-mono tabular-nums">
                    {role.skills.length} skills · Σw={totalWeight}
                  </span>
                </div>

                <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
                  {role.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{role.description}</p>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-medium text-slate-500">Core Assessed Skills</p>
                  <ul className="mt-2.5 space-y-1.5">
                    {role.skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="flex items-baseline justify-between gap-3 text-sm"
                      >
                        <span className="truncate text-slate-700">{skill.name}</span>
                        <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                          w={skill.weight} · r={skill.requiredLevel}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                {previous ? (
                  <div className="text-xs">
                    <span className="text-slate-500">Last score: </span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {Math.round(previous.readinessScore * 100)}% ready
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Not assessed yet</span>
                )}

                <Link
                  to={`/student/assessment/${role.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                >
                  {previous ? 'Re-assess' : 'Assess Role'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </AppShell>
  );
}
