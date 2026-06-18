import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ShieldAlert, ShieldCheck, ShieldX, CalendarClock, Users, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const DoctorDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data: profileData } = await api.get('/doctor/me/profile');
        setProfile(profileData);

        if (profileData.approvalStatus === 'approved') {
          const { data: apptData } = await api.get('/appointments/doctor/my', { params: { status: 'confirmed' } });
          setAppointments(apptData);
        }
      } catch (err) {
        toast.error(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Layout><LoadingScreen /></Layout>;
  if (!profile) return null;

  const upcoming = appointments.filter((a) => new Date(a.appointmentTime) > new Date()).slice(0, 5);
  const todayCount = appointments.filter(
    (a) => format(new Date(a.appointmentTime), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
  ).length;

  return (
    <Layout wide>
      <h1 className="font-display text-2xl font-bold text-ink-900">Welcome back, Dr. {profile.user?.name}</h1>

      {profile.approvalStatus !== 'approved' && (
        <div
          className={`mt-5 flex items-start gap-3 rounded-xl2 p-4 ${
            profile.approvalStatus === 'pending' ? 'bg-amber-50' : 'bg-red-50'
          }`}
        >
          {profile.approvalStatus === 'pending' ? (
            <ShieldAlert className="h-5 w-5 flex-shrink-0 text-amber-500" />
          ) : (
            <ShieldX className="h-5 w-5 flex-shrink-0 text-red-500" />
          )}
          <div>
            <p className={`text-sm font-medium ${profile.approvalStatus === 'pending' ? 'text-amber-800' : 'text-red-800'}`}>
              {profile.approvalStatus === 'pending'
                ? 'Your application is under review'
                : 'Your application was not approved'}
            </p>
            <p className={`mt-0.5 text-sm ${profile.approvalStatus === 'pending' ? 'text-amber-700' : 'text-red-700'}`}>
              {profile.approvalStatus === 'pending'
                ? "An admin is reviewing your certificate. You'll be able to set availability and accept bookings once approved."
                : profile.rejectionReason || 'Please update your details and re-submit.'}
            </p>
          </div>
        </div>
      )}

      {profile.approvalStatus === 'approved' && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <StatCard icon={CalendarClock} label="Today's appointments" value={todayCount} />
            <StatCard icon={Users} label="Upcoming appointments" value={appointments.length} />
            <StatCard icon={IndianRupee} label="Your consultation fee" value={`₹${profile.consultationFee}`} />
          </div>

          <div className="mt-8 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink-900">Next up</h2>
            <Link to="/doctor/appointments" className="text-sm font-medium text-ink-600 hover:text-ink-800">
              View all
            </Link>
          </div>

          <div className="mt-3">
            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Nothing on the horizon" description="New bookings will show up here." />
            ) : (
              <div className="space-y-2">
                {upcoming.map((a) => (
                  <Link key={a._id} to={`/doctor/appointments/${a._id}`} className="card flex items-center justify-between p-4 transition hover:border-ink-300">
                    <div>
                      <p className="text-sm font-medium text-ink-800">{a.patient?.name}</p>
                      <p className="text-xs text-ink-400">{format(new Date(a.appointmentTime), 'EEE, d MMM · h:mm a')}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </Layout>
  );
};

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="card flex items-center gap-3 p-4">
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-50 text-ink-500">
      <Icon className="h-5 w-5" />
    </span>
    <div>
      <p className="text-xs text-ink-400">{label}</p>
      <p className="font-display text-lg font-bold text-ink-900">{value}</p>
    </div>
  </div>
);

export default DoctorDashboard;
