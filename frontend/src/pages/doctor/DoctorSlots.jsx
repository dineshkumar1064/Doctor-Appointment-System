import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';

const DoctorSlots = () => {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);

  const [bulkForm, setBulkForm] = useState({ startTime: '09:00', endTime: '13:00', durationMinutes: 30 });
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    api
      .get('/doctor/me/profile')
      .then(({ data }) => setProfile(data))
      .catch((err) => toast.error(apiErrorMessage(err)))
      .finally(() => setLoadingProfile(false));
  }, []);

  const loadSlots = async () => {
    setLoadingSlots(true);
    try {
      const { data } = await api.get('/doctor/me/slots', { params: { date: selectedDate } });
      setSlots(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (profile?.approvalStatus === 'approved') loadSlots();
  }, [selectedDate, profile]);

  const onBulkChange = (e) => setBulkForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.post('/doctor/me/slots/bulk', { date: selectedDate, ...bulkForm });
      toast.success(`Created ${data.created} of ${data.requested} slots`);
      loadSlots();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const onDelete = async (slotId) => {
    try {
      await api.delete(`/doctor/me/slots/${slotId}`);
      setSlots((s) => s.filter((sl) => sl._id !== slotId));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (loadingProfile) return <Layout><LoadingScreen /></Layout>;

  if (profile?.approvalStatus !== 'approved') {
    return (
      <Layout>
        <EmptyState
          title="Availability is locked until you're approved"
          description="Once an admin approves your certificate, you'll be able to set your availability here."
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <h1 className="font-display text-2xl font-bold text-ink-900">Availability</h1>

      <div className="mt-5">
        <label className="label">Date</label>
        <input
          type="date"
          className="input max-w-xs"
          value={selectedDate}
          min={format(new Date(), 'yyyy-MM-dd')}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      <form onSubmit={onGenerate} className="card mt-5 grid gap-4 p-5 sm:grid-cols-4 sm:items-end">
        <div>
          <label className="label">Start time</label>
          <input className="input" type="time" name="startTime" value={bulkForm.startTime} onChange={onBulkChange} />
        </div>
        <div>
          <label className="label">End time</label>
          <input className="input" type="time" name="endTime" value={bulkForm.endTime} onChange={onBulkChange} />
        </div>
        <div>
          <label className="label">Slot length (min)</label>
          <input className="input" type="number" min="5" name="durationMinutes" value={bulkForm.durationMinutes} onChange={onBulkChange} />
        </div>
        <button className="btn-accent" type="submit" disabled={generating}>
          <Plus className="h-4 w-4" /> {generating ? 'Generating…' : 'Generate slots'}
        </button>
      </form>

      <div className="mt-6">
        {loadingSlots ? (
          <LoadingScreen />
        ) : slots.length === 0 ? (
          <EmptyState title="No slots on this day yet" description="Generate some above, or add one manually." />
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {slots.map((slot) => (
              <div key={slot._id} className="card flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium text-ink-800">{format(new Date(slot.startTime), 'h:mm a')}</p>
                  <p className="text-xs text-ink-400">{slot.isBooked ? 'Booked' : 'Open'}</p>
                </div>
                {!slot.isBooked && (
                  <button onClick={() => onDelete(slot._id)} className="text-ink-300 hover:text-red-500" aria-label="Delete slot">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default DoctorSlots;
