import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import type { JobRole, RoleSkill } from '../../types/pathpilot';

interface RoleFormState {
  id: string | null;
  title: string;
  shortTitle: string;
  department: string;
  description: string;
  targetOutcome: string;
  skills: RoleSkill[];
}

const emptySkill = (): RoleSkill => ({
  id: `skill-${Date.now()}-${Math.floor(Math.random() * 100)}`,
  name: '',
  category: 'Core',
  description: '',
  weight: 2,
  requiredLevel: 4,
});

function createInitialForm(): RoleFormState {
  return {
    id: null,
    title: '',
    shortTitle: '',
    department: 'Software Engineering',
    description: '',
    targetOutcome: '',
    skills: [emptySkill()],
  };
}

export function AdminRoles() {
  const { roles, addRole, updateRole, deleteRole } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RoleFormState>(createInitialForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateModal = () => {
    setForm(createInitialForm());
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (role: JobRole) => {
    setForm({
      id: role.id,
      title: role.title,
      shortTitle: role.shortTitle,
      department: role.department,
      description: role.description,
      targetOutcome: role.targetOutcome,
      skills: role.skills.map((s) => ({ ...s })),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const updateSkillField = <K extends keyof RoleSkill>(
    index: number,
    key: K,
    value: RoleSkill[K],
  ) => {
    setForm((prev) => {
      const nextSkills = [...prev.skills];
      nextSkills[index] = { ...nextSkills[index], [key]: value };
      return { ...prev, skills: nextSkills };
    });
  };

  const removeSkill = (index: number) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.length > 1 ? prev.skills.filter((_, i) => i !== index) : prev.skills,
    }));
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.title.trim().length < 3) {
      setFormError('Role title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setFormError('Please provide a clear role description.');
      return;
    }
    const validSkills = form.skills.map((s) => ({
      ...s,
      id:
        s.id.startsWith('skill-') && s.name.trim()
          ? s.name
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '')
          : s.id,
      name: s.name.trim(),
      category: s.category.trim() || 'Core',
      description: s.description.trim() || 'Core engineering competency.',
    }));

    if (validSkills.length === 0 || validSkills.some((s) => !s.name)) {
      setFormError('Every required skill must have a non-empty name.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      shortTitle: form.shortTitle.trim() || form.title.trim().slice(0, 18),
      department: form.department.trim() || 'Engineering',
      description: form.description.trim(),
      targetOutcome: form.targetOutcome.trim() || 'Meet target benchmark proficiency.',
      skills: validSkills,
    };

    if (form.id) {
      updateRole({ ...payload, id: form.id, updatedAt: new Date().toISOString() });
    } else {
      addRole(payload);
    }

    setModalOpen(false);
  };

  return (
    <AppShell
      breadcrumb="Manage Roles"
      title="Job Roles & Skill Weights"
      subtitle="Add or edit engineering roles, core skills, importance weights w(i) (1–3), and target proficiency levels r(i) (1–5). Changes update gap calculations immediately."
      action={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Role
        </button>
      }
    >
      <div className="space-y-5">
        {roles.map((role) => {
          const totalWeight = role.skills.reduce((s, sk) => s + sk.weight, 0);
          return (
            <section
              key={role.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs text-slate-500">
                    {role.department} · {role.skills.length} skills · Σw = {totalWeight}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{role.title}</h2>
                  <p className="mt-1 max-w-3xl text-sm text-slate-600">{role.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(role)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  {confirmDeleteId === role.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteRole(role.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(role.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:border-rose-200 hover:bg-rose-50 whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="px-6 py-2.5">Skill</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5 text-right">Weight w(i)</th>
                      <th className="px-6 py-2.5 text-right">Target r(i)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {role.skills.map((skill) => (
                      <tr key={skill.id}>
                        <td className="px-6 py-3 font-medium text-slate-900">{skill.name}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{skill.category}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                          {skill.weight}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-medium text-slate-900 tabular-nums">
                          {skill.requiredLevel} / 5
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      {/* Add / Edit Role Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {form.id ? 'Edit Engineering Role' : 'Add Engineering Role'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Configure required skills, importance weights (1–3), and target levels (1–5).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Role Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Cybersecurity Analyst"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="e.g., Information Security"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the engineering responsibilities and expected readiness scope."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Required Skills</h3>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, skills: [...p.skills, emptySkill()] }))}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Skill Row
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {form.skills.map((skill, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Skill Name
                        </label>
                        <input
                          type="text"
                          value={skill.name}
                          onChange={(e) => updateSkillField(idx, 'name', e.target.value)}
                          placeholder="e.g., Network Protocols"
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Category
                        </label>
                        <input
                          type="text"
                          value={skill.category}
                          onChange={(e) => updateSkillField(idx, 'category', e.target.value)}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-medium text-slate-600">w(i)</label>
                        <select
                          value={skill.weight}
                          onChange={(e) => updateSkillField(idx, 'weight', Number(e.target.value))}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-1.5 py-1.5 font-mono text-sm"
                        >
                          <option value={1}>1</option>
                          <option value={2}>2</option>
                          <option value={3}>3</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Target r(i)
                        </label>
                        <select
                          value={skill.requiredLevel}
                          onChange={(e) =>
                            updateSkillField(idx, 'requiredLevel', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm"
                        >
                          {[1, 2, 3, 4, 5].map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl} / 5
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeSkill(idx)}
                          disabled={form.skills.length === 1}
                          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          aria-label="Remove skill"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
