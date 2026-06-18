import { useEffect, useState } from 'react';
import { Users, Stethoscope, ShieldAlert, CalendarCheck, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';

const AdminDashboard = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/reports')
      .then(({ data }) => setReport(data))
      .catch((err) => toast.error(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout wide><LoadingScreen /></Layout>;
  if (!report) return null;

  const { totals, revenue, statusCounts, topDoctors } = report;

  return (
    <Layout wide>
      <h1 className="font-display text-2xl font-bold text-ink-900">Platform overview</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Patients" value={totals.totalPatients} />
        <StatCard icon={Stethoscope} label="Approved doctors" value={totals.totalApprovedDoctors} />
        <StatCard icon={ShieldAlert} label="Pending applications" value={totals.totalPendingDoctors} accent={totals.totalPendingDoctors > 0} />
        <StatCard icon={CalendarCheck} label="Total appointments" value={totals.totalAppointments} />
      </div>

      <h2 className="mt-8 font-display text-base font-semibold text-ink-900">Revenue</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Gross revenue" value={`₹${revenue.grossRevenue}`} />
        <StatCard icon={IndianRupee} label="Doctor payouts" value={`₹${revenue.doctorPayout}`} />
        <StatCard icon={IndianRupee} label="Platform commission" value={`₹${revenue.commissionRevenue}`} />
        <StatCard icon={IndianRupee} label="Refunded" value={`₹${revenue.totalRefunded}`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-base font-semibold text-ink-900">Appointments by status</h2>
          <div className="mt-3 space-y-2">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between text-sm">
                <span className="capitalize text-ink-600">{status.replace('_', ' ')}</span>
                <span className="font-medium text-ink-800">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-base font-semibold text-ink-900">Top doctors</h2>
          <div className="mt-3 space-y-2">
            {topDoctors.length === 0 ? (
              <p className="text-sm text-ink-400">No data yet.</p>
            ) : (
              topDoctors.map((d) => (
                <div key={d._id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-ink-800">Dr. {d.doctorName}</p>
                    <p className="text-xs text-ink-400">{d.specialty}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-ink-800">{d.appointmentCount} appts</p>
                    <p className="text-xs text-ink-400">₹{d.revenue}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="card flex items-center gap-3 p-4">
    <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent ? 'bg-clay-50 text-clay-500' : 'bg-ink-50 text-ink-500'}`}>
      <Icon className="h-5 w-5" />
    </span>
    <div>
      <p className="text-xs text-ink-400">{label}</p>
      <p className="font-display text-lg font-bold text-ink-900">{value}</p>
    </div>
  </div>
);

export default AdminDashboard;
