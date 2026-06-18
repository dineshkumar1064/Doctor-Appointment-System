import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CalendarDays, Clock3, ShieldCheck, HeartPulse,
  Video, FileText, Users, Sparkles,
  Search, BookOpen, Stethoscope, Star, Activity, CheckCircle2,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

/* ─── Motion helpers ─────────────────────────────────── */
const EASE = [0.22, 1, 0.36, 1];

const fadeUp   = { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } };
const scaleIn  = { hidden: { opacity: 0, scale: 0.93 }, visible: { opacity: 1, scale: 1, transition: { duration: 0.45, ease: EASE } } };
const slideLeft= { hidden: { opacity: 0, x: 36 }, visible: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } } };
const stagger  = { hidden: {}, visible: { transition: { staggerChildren: 0.13, delayChildren: 0.06 } } };

function Reveal({ children, variants = fadeUp, className = '', once = true, delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={reduce ? { hidden: { opacity: 0 }, visible: { opacity: 1 } } : variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: '-60px' }}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </motion.div>
  );
}

/* ─── Data ───────────────────────────────────────────── */
const features = [
  ['Verified Doctors',  'Consult trusted, credentialled specialists', ShieldCheck],
  ['Fast Booking',      'Find & confirm slots in under a minute',      Clock3],
  ['Digital Records',   'Your full health history, always accessible', FileText],
  ['Online Consultations','Connect via video from anywhere',           Video],
];

const steps = [
  {
    icon: Search,
    step: '01',
    title: 'Search your specialist',
    desc: 'Browse verified doctors by specialty, location, or availability. Read patient reviews and compare credentials.',
  },
  {
    icon: CalendarDays,
    step: '02',
    title: 'Book a slot instantly',
    desc: 'Pick a time that suits you — same-day, next-day, or scheduled in advance. No phone calls, no waiting.',
  },
  {
    icon: Stethoscope,
    step: '03',
    title: 'Attend & get better',
    desc: 'Visit in-clinic or connect online. Your consultation notes and prescriptions are saved to your health profile.',
  },
];

const stats = [
  { value: '500+', label: 'Verified Doctors', icon: Users },
  { value: '98%',  label: 'Patient Satisfaction', icon: Star },
  { value: '24h',  label: 'Avg. Booking Time', icon: Clock3 },
  { value: '15+',  label: 'Specialties Covered', icon: Activity },
];

const services = [
  ['Specialists',   'Expert doctors for every condition and life stage'],
  ['Appointments',  'Effortless online & offline slot management'],
  ['Digital Records','Secure, portable medical history'],
  ['24 / 7 Support','Get help or advice whenever you need it'],
];

const trustPoints = [
  [CheckCircle2, 'Every doctor is background-checked and credential-verified before joining our platform.'],
  [ShieldCheck,  'Your health data is encrypted end-to-end and never shared without your consent.'],
  [Clock3,       'Most appointments are confirmed in under 60 seconds — no hold music, ever.'],
];

/* ─── Component ──────────────────────────────────────── */
export default function Home() {
  const { user } = useAuth();

  return (
    <Layout bleed>
      <div className="overflow-x-hidden text-slate-900">

        {/* ── HERO ── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-teal-50/60 to-white">
          {/* Decorative blobs */}
          <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-teal-100/50 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute top-1/2 -left-24 h-72 w-72 rounded-full bg-teal-200/30 blur-3xl" />

          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center">
            {/* Left copy */}
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="visible"
            >
              <motion.p variants={fadeUp} className="mb-4 flex items-center gap-2 font-semibold text-teal-600">
                <HeartPulse size={20} /> Smart Healthcare Platform
              </motion.p>

              <motion.h1
                variants={fadeUp}
                className="font-display text-5xl font-bold leading-tight sm:text-6xl"
              >
                Your health,<br />
                <span className="text-teal-500">our priority.</span>
              </motion.h1>

              <motion.p variants={fadeUp} className="mt-6 max-w-xl text-lg text-slate-500">
                Book appointments with verified specialists, manage your medical records, and stay connected with your care team — all in one place.
              </motion.p>

              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-4">
                <Link to="/doctors" className="btn rounded-full bg-teal-500 px-7 text-white shadow-md hover:bg-teal-600">
                  <CalendarDays size={18} /> Browse Doctors →
                </Link>
                {!user && (
                  <Link to="/login" className="btn rounded-full border border-teal-200 bg-white px-7 text-teal-700 hover:bg-teal-50">
                    Patient Login →
                  </Link>
                )}
              </motion.div>
            </motion.div>

            {/* Right card — floating animation */}
            <motion.div
              variants={slideLeft}
              initial="hidden"
              animate="visible"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-[40px] bg-white p-4 shadow-2xl"
              >
                <div className="flex min-h-[380px] flex-col items-center justify-center gap-6 rounded-[32px] bg-gradient-to-br from-teal-400 to-teal-600 p-10 text-white">
                  {/* Pulse ring */}
                  <div className="relative flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 1.6, 1], opacity: [0.4, 0, 0.4] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute h-24 w-24 rounded-full bg-white/30"
                    />
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
                      <HeartPulse size={34} className="text-white" />
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-sm font-medium text-teal-100">Available today</p>
                    <h2 className="mt-1 text-3xl font-bold">Same-day<br />appointments</h2>
                  </div>

                  {/* Mini stat row */}
                  <div className="flex w-full justify-around rounded-2xl bg-white/15 px-4 py-3">
                    {[['500+', 'Doctors'], ['15+', 'Specialties'], ['24h', 'Booking']].map(([v, l]) => (
                      <div key={l} className="text-center">
                        <p className="text-lg font-bold">{v}</p>
                        <p className="text-xs text-teal-100">{l}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ── STATS BAR ── */}
        <section className="border-y border-teal-100 bg-white">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
            className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-10 md:grid-cols-4"
          >
            {stats.map(({ value, label, icon: Icon }) => (
              <motion.div key={label} variants={fadeUp} className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50">
                  <Icon size={22} className="text-teal-500" />
                </div>
                <p className="text-3xl font-bold text-teal-600">{value}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ── FEATURES ── */}
        <section className="bg-gradient-to-b from-white to-teal-50/40 py-16 px-6">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <h2 className="text-3xl font-bold">Why choose our platform?</h2>
              <p className="mt-2 text-slate-500">Everything you need for effortless, trustworthy healthcare access.</p>
            </Reveal>
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              className="mt-8 grid gap-5 sm:grid-cols-2 md:grid-cols-4"
            >
              {features.map(([title, text, Icon]) => (
                <motion.div
                  key={title}
                  variants={fadeUp}
                  whileHover={{ y: -5, boxShadow: '0 16px 40px rgba(20,184,166,.15)' }}
                  className="rounded-3xl bg-white p-6 shadow-md transition-shadow"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
                    <Icon size={20} className="text-teal-500" />
                  </div>
                  <h3 className="mt-4 font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-slate-500">{text}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── HOW IT WORKS  (replaces the old "Need a doctor today?" teal CTA) ── */}
        <section className="bg-teal-50/60 py-20 px-6">
          <div className="mx-auto max-w-6xl">
            <Reveal className="text-center">
              <p className="mb-2 font-semibold text-teal-600 uppercase tracking-widest text-xs">Simple process</p>
              <h2 className="text-3xl font-bold">How it works</h2>
              <p className="mt-2 text-slate-500">From search to consultation in three easy steps.</p>
            </Reveal>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              className="relative mt-12 grid gap-8 md:grid-cols-3"
            >
              {/* Connector line (desktop) */}
              <div aria-hidden className="absolute top-10 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] hidden h-0.5 bg-teal-200 md:block" />

              {steps.map(({ icon: Icon, step, title, desc }) => (
                <motion.div
                  key={step}
                  variants={fadeUp}
                  className="relative flex flex-col items-center text-center"
                >
                  {/* Step bubble */}
                  <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-teal-500 shadow-lg shadow-teal-200">
                    <Icon size={28} className="text-white" />
                    <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-teal-600 shadow">
                      {step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-slate-500 max-w-xs">{desc}</p>
                </motion.div>
              ))}
            </motion.div>

            <Reveal className="mt-12 flex justify-center" delay={0.25}>
              <Link
                to={user ? '/doctors' : '/register'}
                className="btn rounded-full bg-teal-500 px-9 py-3 text-base font-semibold text-white shadow-lg shadow-teal-200 hover:bg-teal-600"
              >
                {user ? 'Find a Doctor →' : 'Get started for free →'}
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ── SERVICES (flip cards) ── */}
        <section className="bg-white py-16 px-6">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <h2 className="text-3xl font-bold">Healthcare services</h2>
              <p className="mt-2 text-slate-500">Hover to learn more about what we offer.</p>
            </Reveal>
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-4"
            >
              {services.map(([title, desc]) => (
                <motion.div key={title} variants={scaleIn} className="flip-card h-44">
                  <div className="flip-inner">
                    <div className="flip-front rounded-3xl bg-teal-50 p-6 shadow-md">
                      <Sparkles className="text-teal-500" />
                      <h3 className="mt-4 font-bold text-slate-800">{title}</h3>
                    </div>
                    <div className="flip-back rounded-3xl bg-teal-500 p-6 text-white">
                      <h3 className="font-bold">{title}</h3>
                      <p className="mt-3 text-sm text-teal-50">{desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── TRUST ── */}
        <section className="bg-gradient-to-br from-teal-50 to-white py-16 px-6">
          <div className="mx-auto max-w-6xl">
            <div className="rounded-3xl bg-white p-10 shadow-md md:flex md:gap-12 md:items-start">
              <Reveal className="md:w-1/3">
                <p className="font-semibold text-teal-600 uppercase tracking-widest text-xs">Our promise</p>
                <h2 className="mt-2 text-3xl font-bold">Why patients trust us</h2>
                <p className="mt-3 text-slate-500 text-sm">We built every feature around one belief: healthcare should be transparent, safe, and fast.</p>
              </Reveal>

              <motion.div
                variants={stagger}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-60px' }}
                className="mt-8 flex flex-col gap-5 md:mt-0 md:w-2/3"
              >
                {trustPoints.map(([Icon, text]) => (
                  <motion.div key={text} variants={fadeUp} className="flex items-start gap-4">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50">
                      <Icon size={18} className="text-teal-500" />
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer className="bg-slate-900 px-6 py-12 text-white">
          <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
            <div>
              <h3 className="flex items-center gap-2 text-xl font-bold">
                <HeartPulse size={20} className="text-teal-400" /> MediBook
              </h3>
              <p className="mt-2 text-slate-400 text-sm">Simple, safe, and fast healthcare access — for everyone.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-200">Services</h4>
              <p className="mt-3 flex flex-col gap-1 text-slate-400 text-sm">
                <span>Appointments</span>
                <span>Doctor Search</span>
                <span>Medical Records</span>
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-200">Support</h4>
              <p className="mt-3 text-slate-400 text-sm">Our care team is available to help you navigate your health journey, any time.</p>
            </div>
          </div>
          <p className="mx-auto mt-10 max-w-6xl text-center text-xs text-slate-600">© {new Date().getFullYear()} MediBook. All rights reserved.</p>
        </footer>
      </div>
    </Layout>
  );
}
