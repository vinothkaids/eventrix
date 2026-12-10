import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const BrandLogo = ({ to = '/' }) => (
  <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 shadow-lg shadow-violet-900/40 ring-1 ring-white/20 transition-transform group-hover:scale-105">
      <Sparkles className="h-4 w-4 text-white" />
    </span>
    <span className="font-display text-lg font-bold tracking-tight text-white">
      Event<span className="text-violet-400">rix</span>
    </span>
  </Link>
);
