import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Save, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Spinner } from '../../components/ui/Spinner.jsx';

export const EventFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    bannerImage: '',
    bannerPublicId: '',
    date: '',
    startTime: '10:00',
    endTime: '18:00',
    location: '',
    ticketPrice: 0,
    capacity: 100,
    status: 'pending_approval',
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        const cats = res.data?.categories || [];
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setForm((prev) => ({ ...prev, category: cats[0]._id }));
        }
      })
      .catch(() => {});
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/events/${id}`)
      .then((res) => {
        const ev = res.data.event;
        setForm({
          title: ev.title || '',
          description: ev.description || '',
          category: ev.category?._id || ev.category || '',
          bannerImage: ev.bannerImage || '',
          bannerPublicId: ev.bannerPublicId || '',
          date: ev.date ? new Date(ev.date).toISOString().split('T')[0] : '',
          startTime: ev.startTime || '10:00',
          endTime: ev.endTime || '18:00',
          location: ev.location || '',
          ticketPrice: ev.ticketPrice ?? 0,
          capacity: ev.capacity ?? 100,
          status: ev.status || 'pending_approval',
        });
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/organizer/events');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Banner file size must not exceed 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setUploading(true);
    try {
      const { data } = await api.post('/uploads/event-banner', formData);
      setForm((prev) => ({
        ...prev,
        bannerImage: data.secureUrl,
        bannerPublicId: data.publicId,
      }));
      toast.success('Event banner uploaded via Cloudinary HTTPS!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.bannerImage.startsWith('https://')) {
      toast.error('Please upload an event banner or provide a valid HTTPS banner URL.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = { ...form };
        if (!['draft', 'pending_approval', 'published', 'completed', 'cancelled'].includes(payload.status)) {
          delete payload.status;
        }
        await api.put(`/events/${id}`, payload);
        toast.success('Event updated successfully!');
      } else {
        await api.post('/events', form);
        toast.success('Event created successfully!');
      }
      navigate('/organizer/events');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {isEdit ? 'Edit Event' : 'Create New Event'}
          </h2>
          <p className="text-xs text-slate-400">
            All events require HTTPS banner media and admin review before public listing.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        {/* Banner Upload */}
        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-300">Event Banner (HTTPS)</label>
          {form.bannerImage && (
            <div className="relative h-52 overflow-hidden rounded-2xl border border-white/10">
              <img src={form.bannerImage} alt="Banner preview" className="h-full w-full object-cover" />
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/15 px-4 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 shrink-0">
              {uploading ? <Spinner size="sm" /> : <ImagePlus className="h-4 w-4" />}
              {uploading ? 'Uploading to Cloudinary...' : 'Upload Banner Image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleBannerUpload}
                disabled={uploading}
              />
            </label>
            <input
              type="url"
              required
              value={form.bannerImage}
              onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
              placeholder="Or paste secure https:// banner URL (populated automatically on upload)"
              className="flex-1 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Event Title</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={150}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Horizon AI & Cloud Summit 2026"
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Category</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
          <textarea
            rows={5}
            required
            minLength={15}
            maxLength={5000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the agenda, speakers, highlights, and what attendees should expect..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Event Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Start Time</label>
            <input
              type="time"
              required
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">End Time</label>
            <input
              type="time"
              required
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Venue & City Location
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Convention Center, Bengaluru"
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Ticket Price (INR, 0 for Free)
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.ticketPrice}
              onChange={(e) => setForm({ ...form, ticketPrice: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Maximum Capacity
            </label>
            <input
              type="number"
              min={1}
              max={100000}
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        {(!isEdit || ['draft', 'rejected'].includes(form.status)) && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Submission Mode</label>
            <div className="flex gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="pending_approval"
                  checked={form.status === 'pending_approval'}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                />
                {isEdit ? 'Resubmit for Admin Approval' : 'Submit for Admin Approval'}
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={form.status === 'draft'}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                />
                Save as Draft
              </label>
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/organizer/events')}
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg"
          >
            {submitting ? <Spinner size="sm" /> : <Save className="h-4 w-4" />}
            {isEdit ? 'Save Updates' : 'Create Event'}
          </button>
        </div>
      </form>
    </div>
  );
};
