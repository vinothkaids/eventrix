import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/navbar/Navbar.jsx';
import { Footer } from '../components/footer/Footer.jsx';

export const MainLayout = () => (
  <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
  </div>
);
