import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const STATUS_OPTIONS = ['', 'pending_payment', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'payment_failed'];

const AdminAppointments = () => {
  const [status, setStatus] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/admin/appointments', { params: status ? { status } : {} });
        setAppointments(data);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [status]);

  return (
    <Layout wide>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink-900">All appointments</h1>
        <select className="input max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>
          ))}
        </select>
      </div>

      <div className="card mt-5 overflow-hidden">
        {loading ? (
          <LoadingScreen />
        ) : appointments.length === 0 ? (
          <EmptyState title="No appointments match this filter" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-50 text-xs text-ink-400">
                <tr>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Total</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a._id} className="border-t border-ink-50">
                    <td className="px-4 py-3 text-ink-700">{a.patient?.name}</td>
                    <td className="px-4 py-3 text-ink-700">Dr. {a.doctor?.user?.name}</td>
                    <td className="px-4 py-3 text-ink-500">{format(new Date(a.appointmentTime), 'd MMM, h:mm a')}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={a.paymentStatus} /></td>
                    <td className="px-4 py-3 font-medium text-ink-800">₹{a.totalAmount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminAppointments;
