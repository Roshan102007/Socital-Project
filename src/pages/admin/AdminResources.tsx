import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useApp } from '../../context/AppContext';
import type { LearningResource, ResourceLevel } from '../../types/pathpilot';

interface ResourceFormState {
  id: string | null;
  title: string;
  skillId: string;
  platform: string;
  url: string;
  level: ResourceLevel;
  estimatedHours: number;
  description: string;
}

export function AdminResources() {
  const { resources, roles, addResource, updateResource, deleteResource } = useApp();

  const allSkills = useMemo(() => {
    const map = new Map<string, string>();
    roles.forEach((role) => {
      role.skills.forEach((skill) => {
        if (!map.has(skill.id)) map.set(skill.id, skill.name);
      });
    });
    resources.forEach((res) => {
      if (!map.has(res.skillId)) map.set(res.skillId, res.skillName);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [roles, resources]);

  const [query, setQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState<ResourceFormState>({
    id: null,
    title: '',
    skillId: allSkills[0]?.id ?? '',
    platform: 'freeCodeCamp',
    url: '',
    level: 'Beginner',
    estimatedHours: 4,
    description: '',
  });

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((res) => {
      const matchQuery =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.platform.toLowerCase().includes(q) ||
        res.skillName.toLowerCase().includes(q);
      const matchSkill = skillFilter === 'All' || res.skillId === skillFilter;
      const matchLevel = levelFilter === 'All' || res.level === levelFilter;
      return matchQuery && matchSkill && matchLevel;
    });
  }, [resources, query, skillFilter, levelFilter]);

  const openCreateModal = () => {
    setForm({
      id: null,
      title: '',
      skillId: allSkills[0]?.id ?? '',
      platform: '',
      url: '',
      level: 'Beginner',
      estimatedHours: 4,
      description: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (res: LearningResource) => {
    setForm({
      id: res.id,
      title: res.title,
      skillId: res.skillId,
      platform: res.platform,
      url: res.url,
      level: res.level,
      estimatedHours: res.estimatedHours,
      description: res.description,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.title.trim().length < 3) {
      setFormError('Resource title must be at least 3 characters.');
      return;
    }
    if (!form.platform.trim()) {
      setFormError('Please specify the learning platform (e.g., MDN, freeCodeCamp, YouTube).');
      return;
    }
    if (!form.url.trim().startsWith('http://') && !form.url.trim().startsWith('https://')) {
      setFormError('Please enter a valid URL starting with https:// or http://.');
      return;
    }
    if (form.estimatedHours < 1 || form.estimatedHours > 60) {
      setFormError('Estimated hours must be between 1 and 60.');
      return;
    }

    const skillName =
      allSkills.find((s) => s.id === form.skillId)?.name ?? form.skillId;

    const payload = {
      title: form.title.trim(),
      skillId: form.skillId,
      skillName,
      platform: form.platform.trim(),
      url: form.url.trim(),
      level: form.level,
      estimatedHours: Number(form.estimatedHours),
      description: form.description.trim() || 'Curated free learning resource.',
    };

    if (form.id) {
      updateResource({ ...payload, id: form.id });
    } else {
      addResource(payload);
    }

    setModalOpen(false);
  };

  return (
    <AppShell
      breadcrumb="Learning Resources"
      title="Curated Free Learning Resources"
      subtitle="Manage the free courses, documentation, and playlists automatically mapped into student weekly roadmaps."
      action={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Resource
        </button>
      }
    >
      {/* Search & Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, skill, or platform..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          aria-label="Filter by skill"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Skills</option>
          {allSkills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          aria-label="Filter by level"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {/* Resources Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-3.5 text-xs text-slate-500">
          <span>
            Showing <strong className="font-mono text-slate-800">{filteredResources.length}</strong>{' '}
            of <strong className="font-mono text-slate-800">{resources.length}</strong> free
            resources
          </span>
        </div>

        {filteredResources.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No resources match your current search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-6 py-3">Resource Title</th>
                  <th className="px-4 py-3">Skill</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3 text-right">Hours</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResources.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {res.title}
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      </a>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {res.description}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{res.skillName}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{res.platform}</td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">{res.level}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                      {res.estimatedHours}h
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(res)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Edit ${res.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {confirmDeleteId === res.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteResource(res.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(res.id)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${res.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Resource Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {form.id ? 'Edit Learning Resource' : 'Add Learning Resource'}
              </h2>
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
              <div>
                <label className="block text-xs font-medium text-slate-700">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., SQL Window Functions Guide"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Mapped Skill</label>
                  <select
                    value={form.skillId}
                    onChange={(e) => setForm((p) => ({ ...p, skillId: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {allSkills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Platform</label>
                  <input
                    type="text"
                    value={form.platform}
                    onChange={(e) => setForm((p) => ({ ...p, platform: e.target.value }))}
                    placeholder="freeCodeCamp / MDN / YouTube"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">URL</label>
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Level</label>
                  <select
                    value={form.level}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, level: e.target.value as ResourceLevel }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={form.estimatedHours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, estimatedHours: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Brief summary of what students will learn."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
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
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
