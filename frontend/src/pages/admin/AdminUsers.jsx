import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api, { apiErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';

const ROLE_TABS = [
  { key: '', label: 'All' },
  { key: 'patient', label: 'Patients' },
  { key: 'doctor', label: 'Doctors' },
  { key: 'admin', label: 'Admins' },
];

const AdminUsers = () => {
  const [role, setRole] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: role ? { role } : {} });
      setUsers(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [role]);

  const toggleStatus = async (user) => {
    try {
      const { data } = await api.put(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      setUsers((list) => list.map((u) => (u._id === user._id ? data.user : u)));
      toast.success(data.message);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <Layout wide>
      <h1 className="font-display text-2xl font-bold text-ink-900">Users</h1>

      <div className="mt-5 flex gap-2">
        {ROLE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setRole(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              role === t.key ? 'bg-ink-500 text-white' : 'bg-ink-50 text-ink-600 hover:bg-ink-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card mt-5 overflow-hidden">
        {loading ? (
          <LoadingScreen />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-50 text-xs text-ink-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-t border-ink-50">
                  <td className="px-4 py-3 font-medium text-ink-800">{u.name}</td>
                  <td className="px-4 py-3 text-ink-500">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-ink-500">{u.role}</td>
                  <td className="px-4 py-3 text-ink-500">{format(new Date(u.createdAt), 'd MMM yyyy')}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button onClick={() => toggleStatus(u)} className="text-xs font-medium text-ink-600 hover:text-ink-800">
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
};

export default AdminUsers;
