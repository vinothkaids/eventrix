import { Link } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { ShieldCheck, Globe, Mail } from 'lucide-react';

export const Footer = () => (
  <footer className="border-t border-white/10 bg-[#050710] text-slate-400">
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1 space-y-4">
          <BrandLogo />
          <p className="text-sm leading-relaxed text-slate-400">
            Intelligent event planning, seamless ticketing, and curated attendee experiences built for modern organizers.
          </p>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              TLS & Razorpay Ready
            </span>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/explore" className="hover:text-white transition">Explore Events</Link></li>
            <li><Link to="/#categories" className="hover:text-white transition">Categories</Link></li>
            <li><Link to="/register" className="hover:text-white transition">Become an Organizer</Link></li>
            <li><Link to="/about" className="hover:text-white transition">About Eventrix</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white">Categories</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/explore?category=conferences" className="hover:text-white transition">Conferences</Link></li>
            <li><Link to="/explore?category=concerts" className="hover:text-white transition">Concerts & Festivals</Link></li>
            <li><Link to="/explore?category=corporate-events" className="hover:text-white transition">Corporate Events</Link></li>
            <li><Link to="/explore?category=workshops" className="hover:text-white transition">Workshops & College</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white">Support & Trust</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/contact" className="hover:text-white transition inline-flex items-center gap-2"><Mail className="h-4 w-4 text-violet-400" /> Contact Support</Link></li>
            <li><Link to="/login" className="hover:text-white transition inline-flex items-center gap-2"><Globe className="h-4 w-4 text-blue-400" /> Sign In</Link></li>
            <li><Link to="/forgot-password" className="hover:text-white transition">Reset Password</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Eventrix Platform. All rights reserved.</p>
        <p>Built with MERN Stack, MongoDB Atlas & Cloudinary HTTPS.</p>
      </div>
    </div>
  </footer>
);
