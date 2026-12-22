import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import { PROFICIENCY_SCALE } from '../../types/pathpilot';

export function StudentAssessment() {
  const { roleId } = useParams<{ roleId: string }>();
  const { roles, userAssessments, submitAssessment } = useApp();
  const navigate = useNavigate();

  const role = roles.find((r) => r.id === roleId) ?? null;

  const [scores, setScores] = useState<Record<string, number | undefined>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!role) return;
    const prev = userAssessments.find((a) => a.roleId === role.id);
    if (prev) {
      setScores({ ...prev.skillScores });
    } else {
      setScores({});
    }
    setValidationError(null);
  }, [role, userAssessments]);

  if (!role) {
    return (
      <AppShell
        breadcrumb="Assessment"
        title="Role not found"
        subtitle="The requested engineering role does not exist or was removed by faculty."
      >
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Return to the role directory to start an assessment.</p>
          <Link
            to="/student/roles"
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Job Roles
          </Link>
        </div>
      </AppShell>
    );
  }

  const answeredCount = role.skills.filter((s) => typeof scores[s.id] === 'number').length;
  const totalCount = role.skills.length;
  const allAnswered = answeredCount === totalCount;

  const handleSelect = (skillId: string, level: number) => {
    setScores((prev) => ({ ...prev, [skillId]: level }));
    if (validationError) setValidationError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const missing = role.skills.filter((s) => typeof scores[s.id] !== 'number');
    if (missing.length > 0) {
      setValidationError(
        `Please rate all ${totalCount} required skills before submitting (${missing.length} remaining: ${missing
          .map((m) => m.name)
          .join(', ')}).`,
      );
      return;
    }

    const numericScores: Record<string, number> = {};
    role.skills.forEach((s) => {
      numericScores[s.id] = scores[s.id] ?? 0;
    });

    setSubmitting(true);
    window.setTimeout(() => {
      submitAssessment(role.id, numericScores);
      setSubmitting(false);
      navigate(`/student/results?role=${encodeURIComponent(role.id)}`);
    }, 220);
  };

  return (
    <AppShell
      breadcrumb={`Assessment / ${role.shortTitle}`}
      title={`${role.title} Assessment`}
      subtitle="Honest self-rating produces the most useful weekly roadmap. Rate each required skill on the 0–5 proficiency scale."
      action={
        <Link
          to="/student/roles"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Roles
        </Link>
      }
    >
      {/* Rubric legend */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-sm font-semibold text-slate-900">Proficiency Rating Scale (0–5)</p>
          <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
            Progress: {answeredCount}/{totalCount} rated
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
          {PROFICIENCY_SCALE.map((item) => (
            <div key={item.level} className="text-slate-600">
              <span className="font-mono font-semibold text-slate-900">{item.level}</span> ={' '}
              <span className="font-medium text-slate-800">{item.label}</span>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{item.shortDesc}</p>
            </div>
          ))}
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {role.skills.map((skill, idx) => {
          const selected = scores[skill.id];
          const isMissingAfterError = validationError && typeof selected !== 'number';
          const selectedDescriptor =
            typeof selected === 'number' ? PROFICIENCY_SCALE[selected] : undefined;

          return (
            <fieldset
              key={skill.id}
              className={`rounded-xl border bg-white p-5 transition-colors sm:p-6 ${
                isMissingAfterError ? 'border-rose-300' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs text-slate-500">
                    Skill {idx + 1} of {totalCount} · {skill.category}
                  </p>
                  <legend className="mt-1 text-base font-semibold text-slate-900">
                    {skill.name}
                  </legend>
                  <p className="mt-1 text-sm text-slate-600">{skill.description}</p>
                </div>
                <div className="shrink-0 font-mono text-xs text-slate-600 tabular-nums sm:text-right">
                  <div>Weight w(i) = {skill.weight}</div>
                  <div className="mt-0.5">Target r(i) = {skill.requiredLevel} / 5</div>
                </div>
              </div>

              <div
                className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6"
                role="radiogroup"
                aria-label={`${skill.name} proficiency`}
              >
                {PROFICIENCY_SCALE.map((opt) => {
                  const active = selected === opt.level;
                  return (
                    <button
                      key={opt.level}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelect(skill.id, opt.level)}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60'
                      }`}
                    >
                      <span className="font-mono text-base font-semibold tabular-nums">
                        {opt.level}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          active ? 'text-indigo-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedDescriptor && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Selected{' '}
                  <strong className="font-mono text-slate-900">
                    s(i) = {selectedDescriptor.level}
                  </strong>{' '}
                  ({selectedDescriptor.label}): {selectedDescriptor.shortDesc}
                </p>
              )}
            </fieldset>
          );
        })}

        <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="text-sm text-slate-600">
            {allAnswered ? (
              <span className="font-medium text-emerald-700">
                All {totalCount} skills rated. Ready to compute Weighted Gap Score G.
              </span>
            ) : (
              <span>
                Please rate all remaining{' '}
                <strong className="font-mono tabular-nums">{totalCount - answeredCount}</strong>{' '}
                skills to calculate your score.
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
          >
            {submitting ? 'Calculating Gap Score...' : 'Submit & Calculate Gap Score'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
