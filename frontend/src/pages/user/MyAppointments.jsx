import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { CalendarX2, IndianRupee, ChevronRight, CalendarDays, Clock3, Stethoscope } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

const EASE = [0.22, 1, 0.36, 1];
const fadeUp  = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE } } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } };

const TABS = [
  { key: '',           label: 'All',       color: 'teal'    },
  { key: 'confirmed',  label: 'Upcoming',  color: 'blue'    },
  { key: 'completed',  label: 'Completed', color: 'emerald' },
  { key: 'cancelled',  label: 'Cancelled', color: 'red'     },
];

const MyAppointments = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/appointments/my', { params: tab ? { status: tab } : {} });
        setAppointments(data);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tab]);

  return (
    <Layout>
      {/* ── Page header ── */}
      <div className="relative -mx-4 mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-teal-600 px-8 py-9 text-white sm:-mx-6">
        <div aria-hidden className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-teal-100 uppercase tracking-widest">
            <CalendarDays size={15} /> Schedule
          </p>
          <h1 className="font-display text-3xl font-bold">
            {user ? `${user.name?.split(' ')[0]}'s Appointments` : 'My Appointments'}
          </h1>
          <p className="mt-1 text-teal-100 text-sm">Track, manage and review all your consultations.</p>
        </motion.div>
      </div>

      {/* ── Tabs ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: EASE }}
        className="flex flex-wrap gap-2"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-teal-500 text-white shadow-md shadow-teal-200'
                : 'border border-teal-100 bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </motion.div>

      {/* ── Content ── */}
      <div className="mt-5">
        {loading ? (
          <LoadingScreen />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title="No appointments here"
            description="Once you book a doctor, it'll show up in this list."
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              variants={stagger}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              {appointments.map((appt) => (
                <motion.div key={appt._id} variants={fadeUp}>
                  <Link
                    to={`/app/appointments/${appt._id}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                  >
                    {/* Left */}
                    <div className="flex items-center gap-4">
                      {/* Icon bubble */}
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50">
                        <Stethoscope size={20} className="text-teal-500" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-semibold text-slate-900">Dr. {appt.doctor?.user?.name}</p>
                        <p className="text-xs text-teal-600">{appt.doctor?.specialty}</p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                          <Clock3 size={11} />
                          {format(new Date(appt.appointmentTime), 'EEE, d MMM · h:mm a')}
                        </p>
                      </div>
                    </div>

                    {/* Right */}
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <StatusBadge status={appt.status} />
                        <p className="mt-1 flex items-center justify-end gap-0.5 text-sm font-semibold text-slate-700">
                          <IndianRupee className="h-3.5 w-3.5" />{appt.totalAmount}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:text-teal-400" />
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </Layout>
  );
};

export default MyAppointments;
