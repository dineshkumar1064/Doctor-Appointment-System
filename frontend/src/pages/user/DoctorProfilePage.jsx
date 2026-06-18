import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { Star, IndianRupee, Clock, ArrowLeft, MapPin, Clock3, LogIn, Stethoscope, CalendarDays, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api, { apiErrorMessage, ASSET_BASE } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';

const EASE = [0.22, 1, 0.36, 1];
const fadeUp  = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE } } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } };

const PENDING_BOOKING_KEY = 'mb_pending_booking';

const formatNextAvailable = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const time = format(d, 'h:mm a');
  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return format(d, 'd MMM, h:mm a');
};

const NEXT_DAYS = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

const DoctorProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { user } = useAuth();

  const [doctor, setDoctor]           = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [slots, setSlots]             = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [pendingSlotId, setPendingSlotId] = useState(null);
  const [notes, setNotes]             = useState('');
  const [booking, setBooking]         = useState(false);

  useEffect(() => {
    api.get(`/doctors/${id}`)
      .then(({ data }) => setDoctor(data))
      .catch((err) => toast.error(apiErrorMessage(err)))
      .finally(() => setLoadingDoctor(false));
  }, [id]);

  useEffect(() => {
    setLoadingSlots(true);
    setSelectedSlot(null);
    api.get(`/doctors/${id}/slots`, { params: { date: selectedDate } })
      .then(({ data }) => setSlots(data))
      .catch((err) => toast.error(apiErrorMessage(err)))
      .finally(() => setLoadingSlots(false));
  }, [id, selectedDate]);

  useEffect(() => {
    if (!user) return;
    const raw = sessionStorage.getItem(PENDING_BOOKING_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_BOOKING_KEY);
    try {
      const pending = JSON.parse(raw);
      if (pending.doctorId !== id) return;
      setNotes(pending.notes || '');
      setPendingSlotId(pending.slotId);
      if (pending.date !== selectedDate) setSelectedDate(pending.date);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id]);

  useEffect(() => {
    if (!pendingSlotId || slots.length === 0) return;
    const match = slots.find((s) => s._id === pendingSlotId);
    if (match) { setSelectedSlot(match); setPendingSlotId(null); }
  }, [slots, pendingSlotId]);

  const dayTabs = useMemo(
    () => NEXT_DAYS.map((d) => ({ key: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE'), sub: format(d, 'd MMM') })),
    []
  );

  const openRazorpayCheckout = (appointment, order, keyId) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'MediBook',
      description: `Appointment with Dr. ${doctor.user?.name}`,
      order_id: order.id,
      handler: async (response) => {
        try {
          await api.post(`/appointments/${appointment._id}/verify-payment`, response);
          toast.success('Payment successful — appointment confirmed!');
          navigate('/app/appointments');
        } catch (err) {
          toast.error(apiErrorMessage(err));
        }
      },
      modal: {
        ondismiss: () => toast('Checkout closed. Your slot is held for a few more minutes.', { icon: '⏳' }),
      },
      prefill: { name: user?.name, email: user?.email, contact: user?.phone },
      theme: { color: '#14b8a6' },
    });
    rzp.open();
  };

  const handleBook = async () => {
    if (!selectedSlot) return;
    if (!user) {
      sessionStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify({ doctorId: id, slotId: selectedSlot._id, date: selectedDate, notes }));
      navigate('/login', { state: { from: routerLocation } });
      return;
    }
    if (user.role !== 'patient') { toast.error('Log in with a patient account to book'); return; }
    setBooking(true);
    try {
      const { data } = await api.post('/appointments', { slotId: selectedSlot._id, notes });
      openRazorpayCheckout(data.appointment, data.razorpayOrder, data.razorpayKeyId);
    } catch (err) {
      toast.error(apiErrorMessage(err));
      const { data } = await api.get(`/doctors/${id}/slots`, { params: { date: selectedDate } });
      setSlots(data);
    } finally {
      setBooking(false);
    }
  };

  if (loadingDoctor) return <Layout><LoadingScreen /></Layout>;
  if (!doctor) return <Layout><EmptyState title="Doctor not found" /></Layout>;

  const locationLabel = [doctor.location?.area, doctor.location?.city].filter(Boolean).join(', ');
  const nextAvail = formatNextAvailable(doctor.nextAvailableSlot);

  return (
    <Layout>
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="mb-5 flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-teal-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to doctors
      </button>

      {/* ── Doctor Hero Card ── */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-teal-700 p-6 text-white shadow-xl shadow-teal-100 sm:p-8"
      >
        <div aria-hidden className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

        <motion.div variants={fadeUp} className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          {/* Left: avatar + info */}
          <div className="flex items-start gap-4">
            {doctor.photoUrl ? (
              <img
                src={`${ASSET_BASE}${doctor.photoUrl}`}
                alt={doctor.user?.name}
                className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white/30"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 text-3xl font-bold">
                {doctor.user?.name?.charAt(0) || 'D'}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold">Dr. {doctor.user?.name}</h1>
              <p className="mt-0.5 text-teal-100">{doctor.specialty} · {doctor.qualifications}</p>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-teal-100">
                <span className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  {doctor.averageRating?.toFixed?.(1) || '—'}
                  <span className="text-teal-200">({doctor.totalRatings || 0} reviews)</span>
                </span>
                {doctor.yearsOfExperience > 0 && (
                  <span className="flex items-center gap-1">
                    <Stethoscope className="h-3.5 w-3.5" />{doctor.yearsOfExperience} yrs experience
                  </span>
                )}
                {locationLabel && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />{locationLabel}
                  </span>
                )}
              </div>

              {nextAvail && (
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-medium text-emerald-200">
                  <Clock3 className="h-3 w-3" /> Available {nextAvail}
                </span>
              )}
            </div>
          </div>

          {/* Right: fee */}
          <div className="rounded-2xl bg-white/15 px-6 py-4 text-center">
            <p className="text-xs text-teal-100">Consultation fee</p>
            <p className="mt-1 flex items-center justify-center gap-0.5 font-display text-3xl font-bold">
              <IndianRupee className="h-6 w-6" />{doctor.patientFacingFee}
            </p>
            <p className="text-xs text-teal-200">per visit</p>
          </div>
        </motion.div>

        {doctor.bio && (
          <motion.p variants={fadeUp} className="mt-5 rounded-2xl bg-white/10 px-5 py-4 text-sm text-teal-50 leading-relaxed">
            {doctor.bio}
          </motion.p>
        )}
      </motion.div>

      {/* ── Slot Booking Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.15, ease: EASE }}
        className="mt-6 rounded-3xl border border-teal-100 bg-white p-6 shadow-md sm:p-8"
      >
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
          <CalendarDays size={20} className="text-teal-500" /> Pick a slot
        </h2>

        {/* Day tabs */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {dayTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedDate(tab.key)}
              className={`flex shrink-0 flex-col items-center rounded-2xl px-4 py-3 text-xs font-semibold transition ${
                selectedDate === tab.key
                  ? 'bg-teal-500 text-white shadow-md shadow-teal-200'
                  : 'border border-slate-100 bg-slate-50 text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700'
              }`}
            >
              <span className="text-base font-bold">{tab.label}</span>
              <span className="mt-0.5 opacity-80">{tab.sub}</span>
            </button>
          ))}
        </div>

        {/* Slots grid */}
        <div className="mt-5">
          {loadingSlots ? (
            <LoadingScreen label="Checking availability…" />
          ) : slots.length === 0 ? (
            <EmptyState icon={Clock} title="No open slots on this day" description="Try a different date." />
          ) : (
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5"
            >
              {slots.map((slot) => (
                <motion.button
                  key={slot._id}
                  variants={fadeUp}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSelectedSlot(slot)}
                  className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                    selectedSlot?._id === slot._id
                      ? 'border-teal-500 bg-teal-500 text-white shadow-md shadow-teal-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700'
                  }`}
                >
                  {format(new Date(slot.startTime), 'h:mm a')}
                </motion.button>
              ))}
            </motion.div>
          )}
        </div>

        {/* Confirm panel */}
        <AnimatePresence>
          {selectedSlot && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="mt-7 border-t border-slate-100 pt-6"
            >
              {/* Notes */}
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                <FileText size={15} className="text-teal-500" /> Notes for the doctor (optional)
              </label>
              <textarea
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 placeholder:text-slate-300 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
                rows={3}
                placeholder="Briefly describe your symptoms or reason for visit…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              {/* Summary bar */}
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-teal-50 px-5 py-4">
                <div>
                  <p className="text-xs font-medium text-teal-600 uppercase tracking-wide">Selected slot</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {format(new Date(selectedSlot.startTime), 'EEEE, d MMMM · h:mm a')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-teal-600 uppercase tracking-wide">Total</p>
                  <p className="mt-0.5 flex items-center gap-0.5 font-display text-xl font-bold text-slate-900">
                    <IndianRupee className="h-4 w-4" />{doctor.patientFacingFee}
                  </p>
                </div>
              </div>

              {!user && (
                <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-700">
                  <LogIn className="h-3.5 w-3.5 shrink-0" />
                  You'll need to log in to complete this booking — your slot stays selected.
                </p>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="mt-4 w-full rounded-xl bg-teal-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-200 transition hover:bg-teal-600 disabled:opacity-50"
                onClick={handleBook}
                disabled={booking}
              >
                {booking ? 'Preparing checkout…' : !user ? 'Log in to book this slot →' : 'Book & pay →'}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </Layout>
  );
};

export default DoctorProfilePage;
