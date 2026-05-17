import { useEffect, useState } from 'react';
import api from '../../../shared/lib/api';
import { Plus, Trash2 } from 'lucide-react';

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  pinCode?: string;
  isActive: boolean;
}

export default function StaffManagement() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newStaff, setNewStaff] = useState({ firstName: '', lastName: '', email: '', role: 'staff', pinCode: '' });
  const [generatedPassword, setGeneratedPassword] = useState('');

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      const res = await api.get('/manager/staff');
      setStaff(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addStaff = async () => {
    try {
      const res = await api.post('/manager/staff', newStaff);
      setGeneratedPassword(res.data.tempPassword || '');
      setNewStaff({ firstName: '', lastName: '', email: '', role: 'staff', pinCode: '' });
      loadStaff();
    } catch (err) {
      console.error(err);
    }
  };

  const deactivate = async (id: string) => {
    if (!confirm('Deactivate this staff member?')) return;
    try {
      await api.patch(`/manager/staff/${id}`, { isActive: false });
      loadStaff();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Staff Management</h1>
        <button
          onClick={() => { setShowForm(true); setGeneratedPassword(''); }}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-orange-600"
        >
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold mb-3">Add Staff Member</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={newStaff.firstName} onChange={(e) => setNewStaff({ ...newStaff, firstName: e.target.value })} placeholder="First Name" className="p-2.5 border border-gray-200 rounded-lg" />
            <input value={newStaff.lastName} onChange={(e) => setNewStaff({ ...newStaff, lastName: e.target.value })} placeholder="Last Name" className="p-2.5 border border-gray-200 rounded-lg" />
            <input value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} placeholder="Email" type="email" className="p-2.5 border border-gray-200 rounded-lg" />
            <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="p-2.5 border border-gray-200 rounded-lg">
              <option value="staff">Staff</option>
              <option value="chef">Chef</option>
              <option value="manager">Manager</option>
            </select>
            <input value={newStaff.pinCode} onChange={(e) => setNewStaff({ ...newStaff, pinCode: e.target.value })} placeholder="PIN Code (for KDS)" maxLength={6} className="p-2.5 border border-gray-200 rounded-lg" />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={addStaff} className="px-4 py-2 bg-primary text-white rounded-lg font-medium">Add Staff</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg">Cancel</button>
          </div>
          {generatedPassword && (
            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800 font-medium">Staff added successfully!</p>
              <p className="text-sm text-green-700 mt-1">Temporary password: <span className="font-mono font-bold">{generatedPassword}</span></p>
              <p className="text-xs text-green-600 mt-1">Please share this securely with the staff member.</p>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-gray-100 text-sm font-medium text-gray-500">
          <div className="col-span-3">Name</div>
          <div className="col-span-3">Email</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>
        <div className="divide-y divide-gray-100">
          {staff.map((member) => (
            <div key={member.id} className="grid grid-cols-12 gap-4 px-4 py-3 items-center">
              <div className="col-span-3 font-medium">{member.firstName} {member.lastName}</div>
              <div className="col-span-3 text-sm text-gray-500">{member.email}</div>
              <div className="col-span-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  member.role === 'owner' ? 'bg-purple-100 text-purple-700' :
                  member.role === 'manager' ? 'bg-blue-100 text-blue-700' :
                  member.role === 'chef' ? 'bg-orange-100 text-orange-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {member.role}
                </span>
              </div>
              <div className="col-span-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${member.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="col-span-2 text-right">
                <button onClick={() => deactivate(member.id)} className="p-1.5 text-gray-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {staff.length === 0 && (
            <p className="p-4 text-gray-500 text-sm text-center">No staff members yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
