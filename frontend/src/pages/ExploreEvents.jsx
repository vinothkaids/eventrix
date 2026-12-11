import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, MapPin, Calendar, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { EventCard } from '../components/cards/EventCard.jsx';
import { EventCardSkeleton } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';

export const ExploreEvents = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    location: searchParams.get('location') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    priceType: searchParams.get('priceType') || 'all',
    sort: searchParams.get('sort') || 'upcoming',
    page: Number(searchParams.get('page')) || 1,
  });

  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const fetchEvents = async () => {
      setLoading(true);
      setApiError('');
      try {
        const params = new URLSearchParams();
        if (filters.search) params.set('search', filters.search);
        if (filters.category) params.set('category', filters.category);
        if (filters.location) params.set('location', filters.location);
        if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
        if (filters.priceType !== 'all') params.set('priceType', filters.priceType);
        if (filters.sort) params.set('sort', filters.sort);
        params.set('page', String(filters.page));
        params.set('limit', '9');

        const { data } = await api.get(`/events?${params.toString()}`);
        if (!active) return;
        setEvents(data.events || []);
        setPagination(data.pagination || { page: 1, total: 0, totalPages: 0 });
      } catch (err) {
        if (active) {
          setEvents([]);
          setApiError(getErrorMessage(err, 'Unable to load events from the backend.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchEvents, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value, page: key === 'page' ? value : 1 };
    setFilters(next);

    const urlParams = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== 'all' && !(k === 'page' && v === 1)) {
        urlParams.set(k, String(v));
      }
    });
    setSearchParams(urlParams, { replace: true });
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: '',
      location: '',
      dateFrom: '',
      priceType: 'all',
      sort: 'upcoming',
      page: 1,
    });
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mesh-glow min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Discover Experiences
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
            Explore Events
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Filter live approved events by category, location, date, and pricing.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-4 relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search event title or keyword..."
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 relative">
              <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={filters.location}
                onChange={(e) => updateFilter('location', e.target.value)}
                placeholder="City or venue..."
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="upcoming">Upcoming Date</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Added</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" />
                Pricing:
              </span>
              {['all', 'free', 'paid'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => updateFilter('priceType', type)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition ${
                    filters.priceType === type
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {type}
                </button>
              ))}

              <div className="flex items-center gap-2 ml-2">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
                  className="rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-400">
                {pagination.total} event{pagination.total === 1 ? '' : 's'} found
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        {apiError && (
          <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <strong>Backend Connection Notice:</strong> {apiError}
          </div>
        )}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length > 0 ? (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter('page', pagination.page - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white disabled:opacity-40 hover:bg-white/10"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-xs text-slate-400">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => updateFilter('page', pagination.page + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white disabled:opacity-40 hover:bg-white/10"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title="No matching events found"
            description="Try clearing your search filters or exploring a different category."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        )}
      </div>
    </div>
  );
};
