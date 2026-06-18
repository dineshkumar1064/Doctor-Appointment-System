import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { CalendarX2, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const TABS = [
  { key: '', label: 'All' },
  { key: 'confirmed', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const DoctorAppointments = () => {
  const [tab, setTab] = useState('confirmed');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/appointments/doctor/my', { params: tab ? { status: tab } : {} });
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
    <Layout wide>
      <h1 className="font-display text-2xl font-bold text-ink-900">Appointments</h1>

      <div className="mt-5 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.key ? 'bg-ink-500 text-white' : 'bg-ink-50 text-ink-600 hover:bg-ink-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingScreen />
        ) : appointments.length === 0 ? (
          <EmptyState icon={CalendarX2} title="Nothing here" description="Bookings matching this filter will appear here." />
        ) : (
          <div className="space-y-3">
            {appointments.map((appt) => (
              <Link
                key={appt._id}
                to={`/doctor/appointments/${appt._id}`}
                className="card flex items-center justify-between gap-4 p-4 transition hover:border-ink-300"
              >
                <div>
                  <p className="font-display text-sm font-semibold text-ink-900">{appt.patient?.name}</p>
                  <p className="text-xs text-ink-400">{appt.patient?.phone || appt.patient?.email}</p>
                  <p className="mt-1 text-sm text-ink-600">{format(new Date(appt.appointmentTime), 'EEE, d MMM · h:mm a')}</p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge status={appt.status} />
                  <ChevronRight className="h-4 w-4 text-ink-300" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default DoctorAppointments;
