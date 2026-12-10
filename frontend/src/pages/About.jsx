import { Link } from 'react-router-dom';
import { ShieldCheck, Layers, Globe, Sparkles, ArrowRight } from 'lucide-react';

export const About = () => (
  <div className="mesh-glow">
    <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300">
          <Sparkles className="h-3.5 w-3.5" />
          About Eventrix
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white">
          Infrastructure for Extraordinary Gatherings.
        </h1>
        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Eventrix unites event discovery, organizer operations, atomic seat management, and secure payment verification in a single modern platform.
        </p>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <Layers className="h-6 w-6 text-violet-400" />
          <h3 className="text-lg font-bold text-white">Unified Operations</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Organizers draft, upload banners, monitor seat inventory, and inspect bookings without switching spreadsheets.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <ShieldCheck className="h-6 w-6 text-blue-400" />
          <h3 className="text-lg font-bold text-white">Security by Default</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Built with HTTP-only JWT cookies, CSRF protection, strict CORS allowlists, bcrypt password hashing, and server-side price validation.
          </p>
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <Globe className="h-6 w-6 text-emerald-400" />
          <h3 className="text-lg font-bold text-white">Cloud-Native Media</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Powered by MongoDB Atlas for resilient persistence and Cloudinary HTTPS storage for fast, crisp event imagery.
          </p>
        </div>
      </div>

      <div className="mt-12 glass-card rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-white">Want to host your next event with Eventrix?</h2>
          <p className="mt-1 text-sm text-slate-400">
            Register as an organizer or reach out to our team for custom enterprise onboarding.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Start Planning <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/contact"
            className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  </div>
);
