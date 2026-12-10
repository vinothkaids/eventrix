import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const NotFound = () => (
  <div className="mesh-glow min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 text-center">
    <div className="glass-card rounded-3xl p-10 max-w-md space-y-4">
      <p className="font-display text-6xl font-extrabold text-violet-400">404</p>
      <h1 className="font-display text-2xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-slate-400">
        The page or event you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Return Home
      </Link>
    </div>
  </div>
);
