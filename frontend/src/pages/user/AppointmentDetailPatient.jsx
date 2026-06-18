import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, IndianRupee, FileText, CalendarClock } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

const AppointmentDetailPatient = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(true);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [suggestedSlot, setSuggestedSlot] = useState(null);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/appointments/${id}`);
      setAppt(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.put(`/appointments/${id}/cancel`, { reason: cancelReason });
      toast.success('Appointment cancelled');
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const openReschedule = async () => {
    setRescheduleOpen(true);
    setRescheduleLoading(true);
    setSuggestedSlot(null);
    try {
      const { data } = await api.get(`/appointments/${id}/reschedule/suggest`);
      setSuggestedSlot(data.suggestedSlot);
    } catch (err) {
      toast.error(apiErrorMessage(err));
      setRescheduleOpen(false);
    } finally {
      setRescheduleLoading(false);
    }
  };

  const confirmReschedule = async () => {
    if (!suggestedSlot) return;
    setRescheduling(true);
    try {
      const { data } = await api.put(`/appointments/${id}/reschedule/confirm`, { newSlotId: suggestedSlot._id });
      toast.success('Appointment rescheduled');
      navigate(`/app/appointments/${data.appointment._id}`, { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setRescheduling(false);
      setRescheduleOpen(false);
    }
  };

  if (loading) return <Layout><LoadingScreen /></Layout>;
  if (!appt) return null;

  const canManage = appt.status === 'confirmed';

  return (
    <Layout>
      <button onClick={() => navigate('/app/appointments')} className="mb-4 flex items-center gap-1 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" /> Back to appointments
      </button>

      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-ink-900">Dr. {appt.doctor?.user?.name}</h1>
            <p className="text-sm text-ink-500">{appt.doctor?.specialty}</p>
          </div>
          <StatusBadge status={appt.status} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 rounded-lg bg-ink-50 p-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-ink-400">Date & time</p>
            <p className="font-medium text-ink-800">{format(new Date(appt.appointmentTime), 'EEE, d MMM · h:mm a')}</p>
          </div>
          <div>
            <p className="text-ink-400">Payment</p>
            <StatusBadge status={appt.paymentStatus} />
          </div>
          <div>
            <p className="text-ink-400">Total paid</p>
            <p className="flex items-center gap-0.5 font-medium text-ink-800"><IndianRupee className="h-3.5 w-3.5" />{appt.totalAmount}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-ink-500">
          <p>Doctor's fee: ₹{appt.doctorFee}</p>
          <p>Platform commission: ₹{appt.commissionAmount} ({appt.commissionPercentage}%)</p>
          {appt.refundAmount > 0 && <p>Refunded: ₹{appt.refundAmount}</p>}
        </div>

        {appt.notes && (
          <div className="mt-4 border-t border-ink-100 pt-4">
            <p className="text-xs font-medium text-ink-400">Your note to the doctor</p>
            <p className="mt-1 text-sm text-ink-700">{appt.notes}</p>
          </div>
        )}

        {canManage && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-ink-100 pt-5">
            <button className="btn-outline" onClick={openReschedule}>
              <CalendarClock className="h-4 w-4" /> Reschedule
            </button>
            <button className="btn-danger" onClick={() => setCancelOpen(true)}>
              Cancel appointment
            </button>
          </div>
        )}
      </div>

      {appt.prescription && (
        <div className="card mt-6 p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-ink-500" />
            <h2 className="font-display text-base font-semibold text-ink-900">Prescription</h2>
          </div>
          {appt.prescription.diagnosis && (
            <p className="mt-3 text-sm"><span className="text-ink-400">Diagnosis: </span>{appt.prescription.diagnosis}</p>
          )}
          {appt.prescription.medicines?.length > 0 && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-ink-400">
                    <th className="py-1.5 pr-3">Medicine</th>
                    <th className="py-1.5 pr-3">Dosage</th>
                    <th className="py-1.5 pr-3">Frequency</th>
                    <th className="py-1.5 pr-3">Duration</th>
                    <th className="py-1.5">Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {appt.prescription.medicines.map((m, i) => (
                    <tr key={i} className="border-t border-ink-50">
                      <td className="py-2 pr-3 font-medium text-ink-800">{m.name}</td>
                      <td className="py-2 pr-3 text-ink-600">{m.dosage}</td>
                      <td className="py-2 pr-3 text-ink-600">{m.frequency}</td>
                      <td className="py-2 pr-3 text-ink-600">{m.duration}</td>
                      <td className="py-2 text-ink-600">{m.instructions || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {appt.prescription.advice && (
            <p className="mt-3 text-sm"><span className="text-ink-400">Advice: </span>{appt.prescription.advice}</p>
          )}
          {appt.prescription.followUpDate && (
            <p className="mt-3 text-sm text-ink-500">
              Follow-up suggested: {format(new Date(appt.prescription.followUpDate), 'd MMM yyyy')}
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this appointment?"
        description="Refunds (if applicable) follow the platform's policy and may take a few days to reflect."
        confirmLabel="Yes, cancel"
        tone="danger"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      >
        <textarea
          className="input"
          rows={3}
          placeholder="Reason (optional)"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={rescheduleOpen}
        title="Move to the next available slot?"
        confirmLabel="Confirm reschedule"
        loading={rescheduling}
        onConfirm={confirmReschedule}
        onClose={() => setRescheduleOpen(false)}
      >
        {rescheduleLoading ? (
          <LoadingScreen label="Finding the next slot…" />
        ) : suggestedSlot ? (
          <p className="rounded-lg bg-ink-50 px-4 py-3 text-sm text-ink-700">
            {format(new Date(suggestedSlot.startTime), 'EEEE, d MMMM · h:mm a')}
          </p>
        ) : (
          <p className="text-sm text-ink-500">No alternative slot was found.</p>
        )}
      </ConfirmDialog>
    </Layout>
  );
};

export default AppointmentDetailPatient;
