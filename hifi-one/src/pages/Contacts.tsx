import React, { useState, useEffect } from 'react';
import { User, Search, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Contact {
  id: string;
  organization_id: string;
  name: string;
  position?: string;
  phone?: string;
  email?: string;
  created_at?: string;
}

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchOrganizations = async () => {
    const { data, error } = await supabase.from('organizations').select('*');
    if (!error && data) {
      setOrganizations(data);
    }
  };

  const fetchContacts = async () => {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setContacts(data);
    }
  };

  useEffect(() => {
    fetchOrganizations();
    fetchContacts();
  }, []);

  const contactsWithOrgs = contacts.map(c => ({
    ...c,
    organizationName: organizations.find(o => o.id === c.organization_id)?.name || 'Unknown'
  }));

  const filteredContacts = contactsWithOrgs.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.organizationName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-gray-100">Contacts</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-white hover:bg-gray-200 text-black px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Contact
        </button>
      </div>

      <div className="bg-[#15151A] rounded-2xl shadow-sm border border-[#2A2A35] overflow-hidden">
        <div className="p-4 border-b border-[#2A2A35]">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search contacts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-yellow-500 focus:border-transparent transition-all"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#1A1A22] text-gray-400 text-xs uppercase tracking-widest font-semibold">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Organization</th>
                <th className="px-6 py-4">Position</th>
                <th className="px-6 py-4">Contact Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A35]">
              {filteredContacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-[#1A1A22] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400 shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="font-medium text-gray-100">{contact.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">{contact.organizationName}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{contact.position || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    <div>{contact.phone || '-'}</div>
                    <div>{contact.email || '-'}</div>
                  </td>
                </tr>
              ))}
              {filteredContacts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                    No contacts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <AddContactModal organizations={organizations} onClose={() => {
          setIsModalOpen(false);
          fetchContacts();
        }} />
      )}
    </div>
  );
}

function AddContactModal({ organizations, onClose }: { organizations: any[], onClose: () => void }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data: any = {
      organization_id: formData.get('organizationId') as string,
      name: formData.get('name') as string,
      position: formData.get('position') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      created_by: user.id,
    };

    Object.keys(data).forEach(key => {
      if (data[key] === '') {
        delete data[key];
      }
    });

    try {
      const { error } = await supabase.from('contacts').insert([data]);
      if (error) throw error;
      onClose();
    } catch (error: any) {
      console.error(error);
      alert('Failed to add contact: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#15151A] border border-[#2A2A35] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-[#2A2A35]">
          <h2 className="text-xl font-bold text-white">Add New Contact</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 flex flex-col gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Organization *</label>
            <select required name="organizationId" className="w-full px-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-white focus:outline-none focus:ring-1 focus:ring-yellow-500 transition-all">
              <option value="">Select an organization...</option>
              {organizations.map(org => (
                <option key={org.id} value={org.id}>{org.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Contact Name *</label>
            <input required name="name" type="text" className="w-full px-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-white focus:outline-none focus:ring-1 focus:ring-yellow-500 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Position / Job Title</label>
            <input name="position" type="text" className="w-full px-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-white focus:outline-none focus:ring-1 focus:ring-yellow-500 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Phone</label>
            <input name="phone" type="tel" className="w-full px-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-white focus:outline-none focus:ring-1 focus:ring-yellow-500 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Email</label>
            <input name="email" type="email" className="w-full px-4 py-2.5 rounded-xl border border-[#2A2A35] bg-[#0B0B0E] text-white focus:outline-none focus:ring-1 focus:ring-yellow-500 transition-all" />
          </div>
          
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-gray-400 font-medium hover:text-white hover:bg-[#2A2A35] rounded-xl transition-colors">
              Cancel
            </button>
            <button disabled={loading} type="submit" className="px-5 py-2.5 bg-yellow-600 text-white font-medium hover:bg-yellow-700 rounded-xl transition-colors disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
