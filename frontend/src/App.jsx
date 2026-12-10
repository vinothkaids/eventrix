import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import {
  Bell,
  Bookmark,
  Calendar,
  FolderKanban,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Ticket,
  Users,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext.jsx';
import { MainLayout } from './layouts/MainLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { GuestRoute, ProtectedRoute } from './routes/ProtectedRoute.jsx';

import { Home } from './pages/Home.jsx';
import { About } from './pages/About.jsx';
import { Contact } from './pages/Contact.jsx';
import { ExploreEvents } from './pages/ExploreEvents.jsx';
import { EventDetails } from './pages/EventDetails.jsx';
import { Login } from './pages/Login.jsx';
import { Register } from './pages/Register.jsx';
import { ForgotPassword } from './pages/ForgotPassword.jsx';
import { ResetPassword } from './pages/ResetPassword.jsx';
import { NotFound } from './pages/NotFound.jsx';

import { UserOverview } from './pages/user/UserOverview.jsx';
import { UserBookings } from './pages/user/UserBookings.jsx';
import { SavedEvents } from './pages/user/SavedEvents.jsx';
import { NotificationsPage } from './pages/user/NotificationsPage.jsx';
import { ProfileSettings } from './pages/user/ProfileSettings.jsx';

import { OrganizerOverview } from './pages/organizer/OrganizerOverview.jsx';
import { OrganizerEvents } from './pages/organizer/OrganizerEvents.jsx';
import { EventFormPage } from './pages/organizer/EventFormPage.jsx';
import { OrganizerBookings } from './pages/organizer/OrganizerBookings.jsx';

import { AdminOverview } from './pages/admin/AdminOverview.jsx';
import { AdminUsers } from './pages/admin/AdminUsers.jsx';
import { AdminEvents } from './pages/admin/AdminEvents.jsx';
import { AdminCategories } from './pages/admin/AdminCategories.jsx';
import { AdminBookings } from './pages/admin/AdminBookings.jsx';

const USER_NAV = [
  { label: 'Overview', to: '/user/dashboard', icon: LayoutDashboard, end: true },
  { label: 'My Bookings', to: '/user/bookings', icon: Ticket },
  { label: 'Saved Events', to: '/user/saved', icon: Bookmark },
  { label: 'Notifications', to: '/user/notifications', icon: Bell },
  { label: 'Profile & Settings', to: '/user/profile', icon: Settings },
];

const ORGANIZER_NAV = [
  { label: 'Overview', to: '/organizer/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Create Event', to: '/organizer/events/new', icon: PlusCircle },
  { label: 'Manage Events', to: '/organizer/events', icon: Calendar, end: true },
  { label: 'Registrations', to: '/organizer/bookings', icon: Ticket },
  { label: 'Notifications', to: '/organizer/notifications', icon: Bell },
  { label: 'Profile & Settings', to: '/organizer/profile', icon: Settings },
];

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Users & Organizers', to: '/admin/users', icon: Users },
  { label: 'Event Approvals', to: '/admin/events', icon: Calendar },
  { label: 'Categories', to: '/admin/categories', icon: FolderKanban },
  { label: 'All Bookings', to: '/admin/bookings', icon: Ticket },
  { label: 'Profile & Settings', to: '/admin/profile', icon: Settings },
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '13px',
            },
          }}
        />
        <Routes>
          {/* Public Marketing & Discovery */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/explore" element={<ExploreEvents />} />
            <Route path="/events/:id" element={<EventDetails />} />

            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Attendee / User Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['user', 'organizer', 'admin']} />}>
            <Route element={<DashboardLayout title="Attendee Workspace" navItems={USER_NAV} />}>
              <Route path="/user/dashboard" element={<UserOverview />} />
              <Route path="/user/bookings" element={<UserBookings />} />
              <Route path="/user/saved" element={<SavedEvents />} />
              <Route path="/user/notifications" element={<NotificationsPage />} />
              <Route path="/user/profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Organizer Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['organizer', 'admin']} />}>
            <Route
              element={<DashboardLayout title="Organizer Studio" navItems={ORGANIZER_NAV} />}
            >
              <Route path="/organizer/dashboard" element={<OrganizerOverview />} />
              <Route path="/organizer/events" element={<OrganizerEvents />} />
              <Route path="/organizer/events/new" element={<EventFormPage />} />
              <Route path="/organizer/events/:id/edit" element={<EventFormPage />} />
              <Route path="/organizer/bookings" element={<OrganizerBookings />} />
              <Route path="/organizer/notifications" element={<NotificationsPage />} />
              <Route path="/organizer/profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Admin Dashboard */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<DashboardLayout title="Admin Control" navItems={ADMIN_NAV} />}>
              <Route path="/admin/dashboard" element={<AdminOverview />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/events" element={<AdminEvents />} />
              <Route path="/admin/categories" element={<AdminCategories />} />
              <Route path="/admin/bookings" element={<AdminBookings />} />
              <Route path="/admin/profile" element={<ProfileSettings />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
