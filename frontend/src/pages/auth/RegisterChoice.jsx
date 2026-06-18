import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, User, BriefcaseMedical, Check } from 'lucide-react';
import { useMotionVariants } from '../../lib/motion';

const MotionLink = motion.create(Link);

const PATIENT_POINTS = ['Book in 2 taps', 'No surprise fees', 'Appointment reminders'];
const DOCTOR_POINTS = ['List your practice free', 'Set your own schedule', 'Get paid directly'];

const RegisterChoice = () => {
  const { fadeUp, stagger } = useMotionVariants();

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-10">
      <div className="w-full max-w-3xl">
        <motion.div variants={fadeUp} initial="hidden" animate="visible">
          <Link to="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-bold text-ink-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-500 text-white">
              <Stethoscope className="h-4.5 w-4.5" />
            </span>
            MediBook
          </Link>

          <h1 className="text-center font-display text-2xl font-bold text-ink-900 sm:text-3xl">How would you like to join?</h1>
          <p className="mt-2 text-center text-sm text-ink-400">You can always reach the other path later.</p>
        </motion.div>

        <motion.div
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="mt-9 grid gap-5 sm:grid-cols-2"
        >
          <MotionLink
            to="/register/patient"
            variants={fadeUp}
            whileHover={{ y: -6 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="group card flex flex-col items-start gap-4 p-7"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink-50 text-ink-600 transition-colors duration-300 group-hover:bg-ink-500 group-hover:text-white">
              <User className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-ink-900">I'm looking for a doctor</p>
              <p className="mt-1 text-sm text-ink-500">Browse doctors, book appointments, and keep your prescriptions in one place.</p>
            </div>
            <ul className="mt-1 space-y-2">
              {PATIENT_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-2 text-sm text-ink-600">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Check className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </MotionLink>

          <MotionLink
            to="/register/doctor"
            variants={fadeUp}
            whileHover={{ y: -6 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="group card flex flex-col items-start gap-4 p-7"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-clay-50 text-clay-500 transition-colors duration-300 group-hover:bg-clay-400 group-hover:text-white">
              <BriefcaseMedical className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-ink-900">I'm a doctor, let's grow together</p>
              <p className="mt-1 text-sm text-ink-500">List your practice, set your fee and availability, and manage bookings.</p>
            </div>
            <ul className="mt-1 space-y-2">
              {DOCTOR_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-2 text-sm text-ink-600">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Check className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </MotionLink>
        </motion.div>

        <motion.p variants={fadeUp} initial="hidden" animate="visible" className="mt-6 text-center text-sm text-ink-400">
          Already have an account? <Link to="/login" className="font-medium text-ink-700">Log in</Link>
        </motion.p>
      </div>
    </div>
  );
};

export default RegisterChoice;
