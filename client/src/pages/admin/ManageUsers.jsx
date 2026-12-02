import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { FilterTabs, Empty, Loading, input, btnSm, link, linkDanger, box } from '../../components/dashboard/ui';

const ROLES = [
  ['student', 'Student'],
  ['parent', 'Parent'],
  ['school-owner', 'School owner'],
  ['tutor', 'Tutor'],
  ['admin', 'Admin'],
];
const ROLE_LABEL = Object.fromEntries(ROLES);
const joined = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter !== 'all') params.role = roleFilter;
      if (search) params.search = search;
      const { data } = await api.get('/users', { params });
      setUsers(data.users);
      setTotal(data.total);
    } catch {
      toast.error('We couldn’t load users.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  // Refetch only when the filter or search changes (previously this ran after every render).
  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  const changeRole = async (id, role) => {
    try {
      await api.patch(`/users/${id}/role`, { role });
      toast.success(`Now a ${ROLE_LABEL[role]?.toLowerCase() || role}`);
      fetchUsers();
    } catch {
      toast.error('We couldn’t change that role.');
    }
  };

  const deleteUser = async (id, name) => {
    if (!confirm(`Delete ${name}’s account? This can’t be undone.`)) return;
    try {
      await api.delete(`/users/${id}`);
      toast.success('Account deleted');
      fetchUsers();
    } catch {
      toast.error('We couldn’t delete that account.');
    }
  };

  const roleSelect = (u) => (
    <select value={u.role} onChange={(e) => changeRole(u._id, e.target.value)} aria-label={`Role for ${u.name}`}
      className={`${input} py-1.5 w-auto text-[13px]`}>
      {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <AdminPage
      title="Users"
      subtitle={`${total.toLocaleString()} accounts${search ? ` matching “${search}”` : ''}.`}
      toolbar={(
        <>
          <FilterTabs value={roleFilter} onChange={setRoleFilter} label="Filter by role" options={[['all', 'Everyone'], ...ROLES.map(([v, l]) => [v, `${l}s`])]} />
          <form onSubmit={handleSearch} className="flex items-center gap-3 max-w-md">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
              <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Name or email" aria-label="Search users" className={`${input} pl-9`} />
            </div>
            <button type="submit" className={btnSm}>Search</button>
            {search && <button type="button" onClick={() => { setSearch(''); setSearchInput(''); }} className={link}>Clear</button>}
          </form>
        </>
      )}
    >
      {loading ? <Loading>Loading users…</Loading> : users.length === 0 ? (
        <Empty title="No one matches that." />
      ) : (
        <>
          <ul className={`md:hidden ${box}`}>
            {users.map((u) => (
              <li key={u._id} className="px-4 py-4 border-b border-gray-900/10 last:border-0">
                <p className="text-[15px] font-semibold text-gray-900">{u.name}</p>
                <p className="text-[13px] text-gray-600">{[u.email, u.phone, `joined ${joined(u.createdAt)}`].filter(Boolean).join(' · ')}</p>
                <div className="mt-2 flex items-center gap-4">
                  {roleSelect(u)}
                  <button type="button" onClick={() => deleteUser(u._id, u.name)} className={linkDanger}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <div className={`hidden md:block ${box} overflow-x-auto`}>
            <table className="w-full min-w-180">
              <thead className={thead}>
                <tr>{['Name', 'Phone', 'Joined', 'Role', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className={tr}>
                    <td className={td}>
                      <p className="font-semibold text-gray-900">{u.name}</p>
                      <p className="text-[13px] text-gray-600">{u.email}</p>
                    </td>
                    <td className={td}>{u.phone || '—'}</td>
                    <td className={`${td} whitespace-nowrap`}>{joined(u.createdAt)}</td>
                    <td className={td}>{roleSelect(u)}</td>
                    <td className={`${td} text-right`}><button type="button" onClick={() => deleteUser(u._id, u.name)} className={linkDanger}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminPage>
  );
}
