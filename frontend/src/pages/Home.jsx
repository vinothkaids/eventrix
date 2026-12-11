import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import { EventCard } from '../components/cards/EventCard.jsx';
import { EventCardSkeleton } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useAuth } from '../hooks/useAuth.js';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Design & Configure',
    description:
      'Set your event schedule, venue, capacity limits, pricing tiers, and upload crisp HTTPS banners via Cloudinary.',
    icon: Layers,
  },
  {
    step: '02',
    title: 'Approve & Publish',
    description:
      'Admin quality verification ensures every public listing is trustworthy, discoverable, and searchable across categories.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Book & Experience',
    description:
      'Attendees reserve free passes or pay securely via Razorpay with atomic seat locking and instant booking confirmations.',
    icon: Ticket,
  },
];

const WHY_CHOOSE = [
  {
    title: 'Zero Overbooking Architecture',
    description: 'Atomic database updates guarantee accurate seat counts even during peak ticket drops.',
    icon: Zap,
  },
  {
    title: 'Enterprise-Grade Security',
    description: 'HTTP-only cookies, CSRF protection, Helmet headers, rate limiting, and Zod schema validation.',
    icon: ShieldCheck,
  },
  {
    title: 'Razorpay & Free Pass Flows',
    description: 'Support both free community registrations and server-verified paid ticket checkouts.',
    icon: CreditCard,
  },
  {
    title: 'Dedicated Role Dashboards',
    description: 'Tailored workspaces for Attendees, Organizers, and Platform Administrators.',
    icon: TrendingUp,
  },
];

const TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    role: 'Lead Producer, Horizon Tech Summit',
    quote:
      'Eventrix replaced three disconnected tools for us. Seat capacity stayed accurate during a 2,000-ticket launch and our attendee check-in was effortless.',
  },
  {
    name: 'Rohan Kulkarni',
    role: 'Cultural Secretary, Apex Engineering Fest',
    quote:
      'Managing 18 campus workshops and concert nights from one organizer dashboard saved our team dozens of hours every week.',
  },
  {
    name: 'Meera Nair',
    role: 'Corporate Events Director, Northstar Labs',
    quote:
      'The interface feels crisp and fast, and our finance team loves the server-verified booking records and instant cancellation refunds.',
  },
];

export const Home = () => {
  const { user } = useAuth();
  const { hash } = useLocation();
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalOrganizers: 0,
    totalBookings: 0,
    totalCategories: 9,
  });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (hash === '#categories') {
      const el = document.getElementById('categories');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [hash]);

  const loadHomeData = async () => {
    setLoading(true);
    setApiError('');
    const results = await Promise.allSettled([
      api.get('/events?featured=true&limit=3'),
      api.get('/events?sort=upcoming&limit=6'),
      api.get('/categories'),
      api.get('/stats'),
    ]);

    const [featuredRes, upcomingRes, catRes, statsRes] = results;
    const feat = featuredRes.status === 'fulfilled' ? featuredRes.value.data?.events || [] : [];
    const upc = upcomingRes.status === 'fulfilled' ? upcomingRes.value.data?.events || [] : [];
    setFeaturedEvents(feat.length > 0 ? feat : upc.slice(0, 3));
    setUpcomingEvents(upc);
    if (catRes.status === 'fulfilled') {
      setCategories(catRes.value.data?.categories || []);
    }
    if (statsRes.status === 'fulfilled' && statsRes.value.data?.stats) {
      setStats(statsRes.value.data.stats);
    }

    const firstRejected = results.find((r) => r.status === 'rejected');
    if (firstRejected) {
      setApiError(getErrorMessage(firstRejected.reason, 'Unable to reach Eventrix API.'));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  const startPlanningLink =
    user?.role === 'organizer'
      ? '/organizer/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/register';

  return (
    <div className="mesh-glow">
      {/* HERO SECTION */}
      {apiError && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span>
              <strong>Backend Connection Notice:</strong> {apiError}
            </span>
            <button
              type="button"
              onClick={loadHomeData}
              className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 font-semibold hover:bg-amber-500/30"
            >
              Retry
            </button>
          </div>
        </div>
      )}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Smart Event Planning & Ticketing Infrastructure
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                Every Great Event Starts with{' '}
                <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  Eventrix.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Discover, plan, organize, and experience unforgettable events with one intelligent platform.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-900/30 hover:from-violet-500 hover:to-blue-500 transition"
                >
                  <Compass className="h-4 w-4" />
                  Explore Events
                </Link>
                <Link
                  to={startPlanningLink}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition"
                >
                  Start Planning
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Atomic Seat Locking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Cloudinary HTTPS Media
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Razorpay Verified Checkout
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl border border-white/10 bg-[#0b1120]/90 p-3 shadow-2xl">
                <div className="relative overflow-hidden rounded-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80"
                    alt="Eventrix live conference stage and audience"
                    className="h-[340px] sm:h-[400px] w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/30 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="glass-panel rounded-xl p-3">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">Live Events</p>
                      <p className="mt-0.5 text-lg font-bold text-white">{stats.totalEvents}</p>
                    </div>
                    <div className="glass-panel rounded-xl p-3">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">Organizers</p>
                      <p className="mt-0.5 text-lg font-bold text-white">{stats.totalOrganizers}</p>
                    </div>
                    <div className="hidden sm:block glass-panel rounded-xl p-3">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">Bookings</p>
                      <p className="mt-0.5 text-lg font-bold text-violet-300">{stats.totalBookings}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURED EVENTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Curated Spotlight
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Featured Events
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-white transition"
          >
            View all events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : featuredEvents.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No featured events published yet"
            description="Create an organizer account to publish the first flagship event on Eventrix."
            actionLabel="Start Planning"
            actionTo="/register"
          />
        )}
      </section>

      {/* POPULAR CATEGORIES */}
      <section id="categories" className="border-y border-white/10 bg-[#080d1a]/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
              Browse by Experience
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Popular Categories
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              From intimate workshops and milestone weddings to stadium concerts and enterprise summits.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b1120] p-5 hover:border-violet-500/40 transition"
              >
                <div className="flex items-center gap-4">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-14 w-14 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                      <Calendar className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-white group-hover:text-violet-300 transition truncate">
                        {cat.name}
                      </h3>
                      <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                        {cat.eventCount || 0} events
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">{cat.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              On the Calendar
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Upcoming Events
            </h2>
          </div>
          <Link
            to="/explore?sort=upcoming"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-white transition"
          >
            Explore calendar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : upcomingEvents.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No upcoming events yet"
            description="Once organizers submit events and admins approve them, they will appear right here."
            actionLabel="Create an Event"
            actionTo="/register"
          />
        )}
      </section>

      {/* HOW EVENTRIX WORKS */}
      <section className="border-y border-white/10 bg-[#080d1a]/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Streamlined Workflow
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
              How Eventrix Works
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="glass-card rounded-2xl p-6 relative">
                <div className="flex items-center justify-between mb-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-2xl font-extrabold text-white/15">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE EVENTRIX + PLATFORM STATISTICS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
              Built for Scale & Reliability
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Why Choose Eventrix
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Engineered with strict backend validation, real-time MongoDB seat synchronization, and clean role separation for teams that take event operations seriously.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {WHY_CHOOSE.map((feat) => (
                <div key={feat.title} className="rounded-2xl border border-white/10 bg-[#0b1120] p-4">
                  <feat.icon className="h-5 w-5 text-violet-400 mb-2.5" />
                  <h3 className="text-sm font-semibold text-white">{feat.title}</h3>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{feat.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-6">
              <Calendar className="h-6 w-6 text-violet-400 mb-3" />
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                {stats.totalEvents}
              </p>
              <p className="mt-1 text-sm text-slate-400">Published Events</p>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <Users className="h-6 w-6 text-blue-400 mb-3" />
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                {stats.totalOrganizers}
              </p>
              <p className="mt-1 text-sm text-slate-400">Verified Organizers</p>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <Ticket className="h-6 w-6 text-emerald-400 mb-3" />
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                {stats.totalBookings}
              </p>
              <p className="mt-1 text-sm text-slate-400">Confirmed Bookings</p>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <Layers className="h-6 w-6 text-amber-400 mb-3" />
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                {stats.totalCategories}
              </p>
              <p className="mt-1 text-sm text-slate-400">Event Categories</p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-y border-white/10 bg-[#080d1a]/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Trusted by Organizers
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
              Stories from the Community
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="glass-card rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex gap-1 text-amber-400 mb-4">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">"{t.quote}"</p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-900/40 via-[#0b1120] to-blue-900/30 p-8 sm:p-12 text-center">
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-white max-w-2xl mx-auto">
            Ready to launch your next unforgettable event?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Create an attendee or organizer account in under a minute and manage every detail from one unified workspace.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-xl hover:from-violet-500 hover:to-blue-500 transition"
            >
              Get Started Free
            </Link>
            <Link
              to="/explore"
              className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              Browse Live Events
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
