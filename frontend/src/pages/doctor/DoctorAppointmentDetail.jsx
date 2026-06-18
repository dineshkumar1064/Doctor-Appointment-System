import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

const emptyMedicine = () => ({ name: '', dosage: '', frequency: '', duration: '', instructions: '' });

const DoctorAppointmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);

  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [medicines, setMedicines] = useState([emptyMedicine()]);
  const [savingRx, setSavingRx] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/appointments/${id}`);
      setAppt(data);
      if (data.prescription) {
        setDiagnosis(data.prescription.diagnosis || '');
        setAdvice(data.prescription.advice || '');
        setFollowUpDate(data.prescription.followUpDate ? format(new Date(data.prescription.followUpDate), 'yyyy-MM-dd') : '');
        setMedicines(data.prescription.medicines?.length ? data.prescription.medicines : [emptyMedicine()]);
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await api.put(`/appointments/${id}/complete`);
      toast.success('Marked as completed');
      setCompleteOpen(false);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  const updateMedicine = (idx, field, value) => {
    setMedicines((m) => m.map((med, i) => (i === idx ? { ...med, [field]: value } : med)));
  };

  const addMedicineRow = () => setMedicines((m) => [...m, emptyMedicine()]);
  const removeMedicineRow = (idx) => setMedicines((m) => m.filter((_, i) => i !== idx));

  const savePrescription = async (e) => {
    e.preventDefault();
    setSavingRx(true);
    try {
      const cleanedMedicines = medicines.filter((m) => m.name.trim());
      const payload = { appointmentId: id, diagnosis, advice, followUpDate: followUpDate || undefined, medicines: cleanedMedicines };

      if (appt.prescription) {
        await api.put(`/prescriptions/${appt.prescription._id}`, payload);
      } else {
        await api.post('/prescriptions', payload);
      }
      toast.success('Prescription saved');
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSavingRx(false);
    }
  };

  if (loading) return <Layout><LoadingScreen /></Layout>;
  if (!appt) return null;

  const canEditPrescription = ['confirmed', 'completed'].includes(appt.status);

  return (
    <Layout>
      <button onClick={() => navigate('/doctor/appointments')} className="mb-4 flex items-center gap-1 text-sm text-ink-500 hover:text-ink-700">
        <ArrowLeft className="h-4 w-4" /> Back to appointments
      </button>

      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-ink-900">{appt.patient?.name}</h1>
            <p className="text-sm text-ink-500">{appt.patient?.phone} · {appt.patient?.email}</p>
          </div>
          <StatusBadge status={appt.status} />
        </div>

        <p className="mt-4 text-sm text-ink-600">{format(new Date(appt.appointmentTime), 'EEEE, d MMMM · h:mm a')}</p>

        {appt.notes && (
          <div className="mt-4 rounded-lg bg-ink-50 p-4">
            <p className="text-xs font-medium text-ink-400">Patient's note</p>
            <p className="mt-1 text-sm text-ink-700">{appt.notes}</p>
          </div>
        )}

        {appt.status === 'confirmed' && (
          <button className="btn-primary mt-5" onClick={() => setCompleteOpen(true)}>
            <CheckCircle2 className="h-4 w-4" /> Mark as completed
          </button>
        )}
      </div>

      {canEditPrescription && (
        <form onSubmit={savePrescription} className="card mt-6 space-y-4 p-6">
          <h2 className="font-display text-base font-semibold text-ink-900">
            {appt.prescription ? 'Edit prescription' : 'Add a prescription'}
          </h2>

          <div>
            <label className="label">Diagnosis</label>
            <input className="input" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
          </div>

          <div>
            <label className="label">Medicines</label>
            <div className="space-y-2">
              {medicines.map((med, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input className="input col-span-3" placeholder="Name" value={med.name} onChange={(e) => updateMedicine(idx, 'name', e.target.value)} />
                  <input className="input col-span-2" placeholder="Dosage" value={med.dosage} onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)} />
                  <input className="input col-span-2" placeholder="Frequency" value={med.frequency} onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)} />
                  <input className="input col-span-2" placeholder="Duration" value={med.duration} onChange={(e) => updateMedicine(idx, 'duration', e.target.value)} />
                  <input className="input col-span-2" placeholder="Instructions" value={med.instructions} onChange={(e) => updateMedicine(idx, 'instructions', e.target.value)} />
                  <button type="button" onClick={() => removeMedicineRow(idx)} className="col-span-1 flex items-center justify-center text-ink-300 hover:text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addMedicineRow} className="btn-ghost mt-2 text-sm">
              <Plus className="h-3.5 w-3.5" /> Add medicine
            </button>
          </div>

          <div>
            <label className="label">Advice / follow-up notes</label>
            <textarea className="input" rows={3} value={advice} onChange={(e) => setAdvice(e.target.value)} />
          </div>

          <div>
            <label className="label">Follow-up date (optional)</label>
            <input className="input max-w-xs" type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
          </div>

          <button className="btn-accent" type="submit" disabled={savingRx}>
            {savingRx ? 'Saving…' : 'Save prescription'}
          </button>
        </form>
      )}

      <ConfirmDialog
        open={completeOpen}
        title="Mark this appointment as completed?"
        description="The patient will be notified that the consultation is complete."
        confirmLabel="Yes, mark complete"
        loading={completing}
        onConfirm={handleComplete}
        onClose={() => setCompleteOpen(false)}
      />
    </Layout>
  );
};

export default DoctorAppointmentDetail;
