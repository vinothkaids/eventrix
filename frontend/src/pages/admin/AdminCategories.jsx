import { useEffect, useState } from 'react';
import { PlusCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Spinner } from '../../components/ui/Spinner.jsx';

export const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', description: '', image: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/admin/categories', form);
      setCategories((prev) => [...prev, { ...data.category, eventCount: 0 }]);
      setForm({ name: '', description: '', image: '' });
      toast.success('Category added!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      toast.success('Category deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Manage Categories</h2>
        <p className="mt-1 text-sm text-slate-400">
          Add or manage official Eventrix event discovery categories.
        </p>
      </div>

      <form onSubmit={handleCreate} className="glass-card rounded-2xl p-6 grid gap-4 md:grid-cols-4 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Category Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Hackathons"
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short summary..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">HTTPS Image URL</label>
          <input
            type="url"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="https://..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          {submitting ? <Spinner size="sm" /> : <PlusCircle className="h-4 w-4" />}
          Add Category
        </button>
      </form>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="glass-card rounded-2xl p-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-white">{cat.name}</h3>
                <p className="mt-1 text-xs text-slate-400">{cat.description || 'No description'}</p>
                <p className="mt-2 text-[11px] text-violet-300">{cat.eventCount || 0} active events</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(cat._id)}
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                title="Delete category"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
