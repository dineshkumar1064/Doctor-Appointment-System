import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Search, Star, IndianRupee, MapPin, LocateFixed, Stethoscope, Clock3, SlidersHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api, { apiErrorMessage, ASSET_BASE } from '../api/axios';
import Layout from '../components/Layout';
import LoadingScreen from '../components/LoadingScreen';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';

const EASE = [0.22, 1, 0.36, 1];
const fadeUp  = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };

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

const FindDoctors = () => {
  const { user } = useAuth();

  const [doctors, setDoctors]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [specialty, setSpecialty]   = useState('');
  const [specialties, setSpecialties] = useState([]);
  const [city, setCity]             = useState('');
  const [cities, setCities]         = useState([]);
  const [area, setArea]             = useState('');
  const [areas, setAreas]           = useState([]);
  const [nearMe, setNearMe]         = useState(null);
  const [locatingMe, setLocatingMe] = useState(false);

  useEffect(() => {
    api.get('/doctors/specialties').then(({ data }) => setSpecialties(data)).catch(() => {});
    api.get('/doctors/cities').then(({ data }) => setCities(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!city) { setAreas([]); setArea(''); return; }
    api.get('/doctors/areas', { params: { city } }).then(({ data }) => setAreas(data)).catch(() => {});
  }, [city]);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (specialty) params.specialty = specialty;
      if (nearMe) { params.lat = nearMe.lat; params.lng = nearMe.lng; }
      else { if (city) params.city = city; if (area) params.area = area; }
      const { data } = await api.get('/doctors', { params });
      setDoctors(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, specialty, city, area, nearMe]);

  useEffect(() => {
    const t = setTimeout(loadDoctors, 250);
    return () => clearTimeout(t);
  }, [loadDoctors]);

  const handleNearMe = () => {
    if (nearMe) { setNearMe(null); return; }
    if (!navigator.geolocation) { toast.error("Your browser doesn't support location search"); return; }
    setLocatingMe(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setNearMe({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocatingMe(false); },
      () => { toast.error('Could not get your location'); setLocatingMe(false); },
      { timeout: 10000 }
    );
  };

  return (
    <Layout wide>
      {/* ── Hero Banner ── */}
      {/* <div className="relative -mx-4 mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-teal-700 px-8 py-10 text-white sm:-mx-6 sm:px-10">
        <div aria-hidden className="pointer-events-none absolute -top-10 -right-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-teal-400/30 blur-xl" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <p className="mb-1 text-sm font-semibold text-teal-100 uppercase tracking-widest">Find & Book</p>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {user ? `Find a doctor, ${user.name?.split(' ')[0]}` : 'Find the right doctor for you'}
          </h1>
          <p className="mt-2 text-teal-100">
            Prices shown include the platform fee — nothing extra at checkout.
          </p>
        </motion.div>
      </div> */}

      {/* ── Filter Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1, ease: EASE }}
        className="relative -mx-4 mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-teal-700 px-8 py-10 text-white sm:-mx-6 sm:px-10"
      >
        <div className="flex items-center gap-2 mb-3">
          <SlidersHorizontal size={16} className="text-teal-500" />
          <span className="font-display text-2xl font-bold sm:text-3xl">Filter doctors</span>
        </div>

        <div className="flex flex-col gap-3">
          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-400" />
            <input
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-300 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
              placeholder="Doctor name or specialty…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Dropdowns row */}
          <div className="flex flex-wrap gap-2">
            {[
              { value: specialty, onChange: (v) => setSpecialty(v), options: specialties, placeholder: 'All specialties', disabled: false },
              { value: city,      onChange: (v) => setCity(v),      options: cities,      placeholder: 'All cities',      disabled: !!nearMe },
              { value: area,      onChange: (v) => setArea(v),      options: areas,       placeholder: 'All areas',       disabled: !city || !!nearMe },
            ].map(({ value, onChange, options, placeholder, disabled }, i) => (
              <select
                key={i}
                disabled={disabled}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-40 sm:max-w-[200px]"
              >
                <option value="">{placeholder}</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ))}

            <button
              onClick={handleNearMe}
              disabled={locatingMe}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                nearMe
                  ? 'bg-teal-500 text-white shadow-md shadow-teal-200'
                  : 'border border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100'
              }`}
            >
              <LocateFixed className="h-4 w-4" />
              {locatingMe ? 'Locating…' : nearMe ? 'Near me ✓' : 'Near me'}
            </button>
          </div>
        </div>
      </motion.div>

      {/* ── Results ── */}
      <div className="mt-6">
        {loading ? (
          <LoadingScreen label="Finding doctors…" />
        ) : doctors.length === 0 ? (
          <EmptyState icon={Search} title="No doctors match your search" description="Try a different specialty, location, or clear your filters." />
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-400">{doctors.length} doctor{doctors.length !== 1 ? 's' : ''} found</p>
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="visible"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {doctors.map((doc) => {
                const locationLabel = [doc.location?.area, doc.location?.city].filter(Boolean).join(', ');
                const nextAvailable = formatNextAvailable(doc.nextAvailableSlot);
                return (
                  <motion.div key={doc._id} variants={fadeUp}>
                    <Link
                      to={`/doctors/${doc._id}`}
                      className="group flex h-full flex-col gap-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-md transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-50"
                    >
                      {/* Avatar + name */}
                      <div className="flex items-center gap-3">
                        {doc.photoUrl ? (
                          <img
                            src={`${ASSET_BASE}${doc.photoUrl}`}
                            alt={doc.user?.name}
                            className="h-12 w-12 rounded-full object-cover ring-2 ring-teal-100"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-base font-bold text-teal-600 ring-2 ring-teal-100">
                            {doc.user?.name?.charAt(0) || 'D'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-semibold text-slate-900">Dr. {doc.user?.name}</p>
                          <p className="truncate text-xs text-teal-600">{doc.specialty}</p>
                        </div>
                      </div>

                      <p className="line-clamp-2 text-xs text-slate-400">{doc.qualifications}</p>

                      {/* Badges */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {doc.yearsOfExperience > 0 && (
                          <span className="flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-teal-700">
                            <Stethoscope className="h-3 w-3" />{doc.yearsOfExperience} yrs
                          </span>
                        )}
                        {locationLabel && (
                          <span className="flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-slate-600">
                            <MapPin className="h-3 w-3" />
                            {locationLabel}
                            {typeof doc.distanceKm === 'number' && ` · ${doc.distanceKm} km`}
                          </span>
                        )}
                      </div>

                      {nextAvailable && (
                        <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 flex items-center gap-1">
                          <Clock3 className="h-3 w-3" /> Available {nextAvailable}
                        </span>
                      )}

                      {/* Footer */}
                      <div className="mt-auto flex items-center justify-between border-t border-slate-50 pt-3">
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {doc.averageRating?.toFixed?.(1) || '—'}
                          <span className="text-slate-300">({doc.totalRatings || 0})</span>
                        </div>
                        <div className="flex items-center gap-0.5 font-display text-sm font-bold text-slate-800">
                          <IndianRupee className="h-3.5 w-3.5" />{doc.patientFacingFee}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default FindDoctors;
