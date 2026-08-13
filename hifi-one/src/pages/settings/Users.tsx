import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth, AppUser, Role, UserStatus } from '../../context/AuthContext';
import { ShieldAlert, UserX, UserCog, Loader2, CheckCircle2 } from 'lucide-react';

const ROLES: Role[] = ['MARKETING_EXECUTIVE', 'MARKETING_MANAGER', 'CEO', 'TENDER_OFFICER', 'SALES_MANAGER', 'SENIOR_MANAGER', 'SYSTEM_ADMIN'];

export default function UserManagement() {
  const { appUser } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const canManage = appUser?.role === 'SYSTEM_ADMIN' || appUser?.role === 'CEO';

  useEffect(() => {
    fetchUsers();
  }, [appUser]);

  const fetchUsers = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .order('name');
        
      if (fetchError) throw fetchError;
      setUsers(data as AppUser[]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: Role, oldRole: string, userName: string) => {
    if (!window.confirm(`Are you sure you want to change ${userName}'s role to ${newRole}?`)) return;
    
    setUpdatingId(userId);
    try {
      const { error: updateError } = await supabase.rpc('update_user_role', { 
        target_user_id: userId, 
        new_role: newRole 
      });
      
      if (updateError) throw updateError;
      
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      alert(`Failed to update role: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = async (userId: string, newStatus: UserStatus, userName: string) => {
    if (!window.confirm(`Are you sure you want to change ${userName}'s status to ${newStatus}?`)) return;
    
    setUpdatingId(userId);
    try {
      const { error: updateError } = await supabase.rpc('update_user_status', { 
        target_user_id: userId, 
        new_status: newStatus 
      });
      
      if (updateError) throw updateError;
      
      setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
    } catch (err: any) {
      alert(`Failed to update status: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-purple-500" /></div>;
  }

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <ShieldAlert className="w-16 h-16 text-rose-500 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-gray-400">You do not have permission to access User Management.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">User Management</h1>
          <p className="text-sm text-neutral-400 mt-1">Manage employee roles and system access.</p>
        </div>
      </div>
      
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div className="bg-[#15151A] rounded-2xl shadow-sm border border-[#2A2A35] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#1A1A22] text-gray-400 text-xs uppercase tracking-widest font-semibold">
                <th className="px-6 py-4">Employee</th>
                <th className="px-6 py-4">Current Role</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last Login</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A35]">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-[#1A1A22] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {user.photo_url ? (
                        <img src={user.photo_url} alt={user.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0 font-bold">
                          {user.name?.charAt(0) || 'U'}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-gray-100">{user.name}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <UserCog className="w-4 h-4 text-gray-500" />
                      <select 
                        value={user.role} 
                        onChange={(e) => handleRoleChange(user.id, e.target.value as Role, user.role, user.name)}
                        disabled={updatingId === user.id}
                        className="bg-transparent text-sm text-gray-300 focus:outline-none focus:text-white disabled:opacity-50"
                      >
                        {ROLES.map(r => (
                          <option key={r} value={r} className="bg-[#15151A]">{r.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {user.status === 'ACTIVE' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-green-500/10 text-green-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-500/10 text-rose-400">
                        <UserX className="w-3.5 h-3.5" />
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleStatusChange(user.id, user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE', user.name)}
                      disabled={updatingId === user.id || user.id === appUser?.id}
                      className={`text-sm font-medium transition-colors disabled:opacity-50 ${user.status === 'ACTIVE' ? 'text-rose-400 hover:text-rose-300' : 'text-green-400 hover:text-green-300'}`}
                    >
                      {user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && !loading && (
            <div className="p-8 text-center text-gray-500">
              No users found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
