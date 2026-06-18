import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Stethoscope, LogOut, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useMotionVariants } from '../lib/motion';
import NotificationBell from './NotificationBell';

const LINKS = {
  patient: [
    { to: '/doctors', label: 'Find a doctor' },
    { to: '/app/appointments', label: 'My appointments' },
  ],
  doctor: [
    { to: '/doctor', label: 'Overview' },
    { to: '/doctor/slots', label: 'Availability' },
    { to: '/doctor/appointments', label: 'Appointments' },
    { to: '/doctor/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Overview' },
    { to: '/admin/doctors', label: 'Doctor approvals' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/appointments', label: 'Appointments' },
    { to: '/admin/settings', label: 'Settings' },
  ],
};

const MotionLink = motion.create(Link);

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { fadeUp } = useMotionVariants();

  const links = user ? LINKS[user.role] || [] : [];
  const homeLink = user ? { patient: '/', doctor: '/doctor', admin: '/admin' }[user.role] : '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b border-ink-100 bg-sand-50/90 backdrop-blur transition-shadow ${
        scrolled ? 'shadow-md' : ''
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link to={homeLink || '/'} className="flex items-center gap-2 font-display text-lg font-bold text-ink-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-500 text-white">
              <Stethoscope className="h-4.5 w-4.5" />
            </span>
            MediBook
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === homeLink}
                className={({ isActive }) =>
                  `relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'text-ink-800' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="navUnderline"
                        className="absolute inset-x-3 -bottom-[1px] h-0.5 rounded-full bg-ink-500"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <NotificationBell />
              <div className="hidden items-center gap-2 pl-2 md:flex">
                <div className="text-right">
                  <p className="text-sm font-medium text-ink-800">{user.name}</p>
                  <p className="text-xs capitalize text-ink-400">{user.role}</p>
                </div>
                <button onClick={handleLogout} className="btn-ghost" aria-label="Log out">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
              <button className="md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-ghost">
                Log in
              </Link>
              <MotionLink
                to="/register"
                className="btn-primary"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Get started
              </MotionLink>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {user && mobileOpen && (
          <motion.nav
            key="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex flex-col gap-1 overflow-hidden border-t border-ink-100 px-4 py-3 md:hidden"
          >
            {links.map((link, i) => (
              <motion.div key={link.to} variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: i * 0.03 }}>
                <NavLink
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-ink-100 text-ink-800' : 'text-ink-500'}`
                  }
                >
                  {link.label}
                </NavLink>
              </motion.div>
            ))}
            <button onClick={handleLogout} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
