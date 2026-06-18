import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Stethoscope, HeartPulse, ShieldCheck, Clock3, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { apiErrorMessage } from '../../api/axios';

const EASE = [0.22, 1, 0.36, 1];
const fadeUp  = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } };

const perks = [
  [ShieldCheck, 'Verified, credentialled doctors only'],
  [Clock3,      'Book in under 60 seconds'],
  [Users,       '500+ specialists across 15+ fields'],
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);
      const home = { patient: '/', doctor: '/doctor', admin: '/admin' }[user.role] || '/';
      navigate(location.state?.from?.pathname || home, { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* ── Left panel (decorative, hidden on mobile) ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-gradient-to-br from-teal-500 to-teal-700 p-12 text-white">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <Stethoscope className="h-4 w-4" />
          </span>
          MediBook
        </Link>

        <motion.div
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="space-y-8"
        >
          {/* Pulse icon */}
          <motion.div variants={fadeUp} className="relative flex h-20 w-20 items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.7, 1], opacity: [0.3, 0, 0.3] }}
              transition={{ duration: 2.6, repeat: Infinity }}
              className="absolute inset-0 rounded-full bg-white/30"
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
              <HeartPulse size={30} />
            </div>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-display text-4xl font-bold leading-tight">
              Healthcare that puts<br />
              <span className="text-teal-200">you first.</span>
            </h2>
            <p className="mt-3 text-teal-100">
              Log in to manage your appointments, records, and care team — all in one place.
            </p>
          </motion.div>

          <motion.div variants={stagger} className="space-y-4">
            {perks.map(([Icon, text]) => (
              <motion.div key={text} variants={fadeUp} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon size={18} />
                </div>
                <p className="text-sm text-teal-50">{text}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        <p className="text-xs text-teal-300">© {new Date().getFullYear()} MediBook. All rights reserved.</p>
      </div>

      {/* ── Right panel (form) ── */}
      <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-white via-teal-50/40 to-white px-6 py-12">
        {/* Mobile logo */}
        <Link to="/" className="mb-8 flex items-center gap-2 font-display text-lg font-bold text-teal-700 lg:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-white">
            <Stethoscope className="h-4 w-4" />
          </span>
          MediBook
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="w-full max-w-sm"
        >
          <div className="rounded-3xl bg-white p-8 shadow-xl shadow-teal-100/60">
            <h1 className="font-display text-2xl font-bold text-slate-900">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-400">Log in to continue your care journey.</p>

            <form onSubmit={onSubmit} className="mt-7 space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email address</label>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-300 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  type="email" name="email" required
                  placeholder="you@example.com"
                  value={form.email} onChange={onChange}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-300 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                  type="password" name="password" required
                  placeholder="••••••••"
                  value={form.password} onChange={onChange}
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-xl bg-teal-500 py-3 text-sm font-semibold text-white shadow-md shadow-teal-200 transition hover:bg-teal-600 disabled:opacity-50"
                type="submit" disabled={submitting}
              >
                {submitting ? 'Logging in…' : 'Log in →'}
              </motion.button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            New here?{' '}
            <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
