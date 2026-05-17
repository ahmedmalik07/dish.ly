import { useEffect, useState } from 'react';
import api from '../../../shared/lib/api';
import { Plus, Download, RefreshCw, QrCode, Trash2 } from 'lucide-react';

interface Table {
  id: string;
  number: string;
  section: string;
  seats: number;
  qrToken: string;
  isActive: boolean;
}

export default function TableManagement() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [showQR, setShowQR] = useState<{ svg: string; png: string; url: string; table: any } | null>(null);
  const [newTable, setNewTable] = useState({ number: '', section: 'Indoor', seats: 4 });
  const [bulkRange, setBulkRange] = useState({ start: 1, end: 10, section: 'Indoor', seats: 4 });

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    try {
      const res = await api.get('/t');
      setTables(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addTable = async () => {
    try {
      await api.post('/t', newTable);
      setNewTable({ number: '', section: 'Indoor', seats: 4 });
      setShowAddForm(false);
      loadTables();
    } catch (err) {
      console.error(err);
    }
  };

  const bulkAdd = async () => {
    try {
      await api.post('/t/bulk', bulkRange);
      setShowBulkForm(false);
      loadTables();
    } catch (err) {
      console.error(err);
    }
  };

  const generateQR = async (id: string) => {
    try {
      const res = await api.get(`/t/${id}/qr`);
      setShowQR(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const regenerateToken = async (id: string) => {
    try {
      await api.post(`/t/${id}/regenerate`);
      loadTables();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTable = async (id: string) => {
    if (!confirm('Delete this table?')) return;
    try {
      await api.delete(`/t/${id}`);
      loadTables();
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
        <h1 className="text-2xl font-bold">Tables & QR Codes</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowBulkForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            <Plus className="w-4 h-4" /> Bulk Add
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-orange-600"
          >
            <Plus className="w-4 h-4" /> Add Table
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold mb-3">Add Table</h3>
          <div className="flex gap-2">
            <input value={newTable.number} onChange={(e) => setNewTable({ ...newTable, number: e.target.value })} placeholder="Table number" className="flex-1 p-2.5 border border-gray-200 rounded-lg" />
            <select value={newTable.section} onChange={(e) => setNewTable({ ...newTable, section: e.target.value })} className="p-2.5 border border-gray-200 rounded-lg">
              <option>Indoor</option>
              <option>Patio</option>
              <option>Bar</option>
            </select>
            <input value={newTable.seats} onChange={(e) => setNewTable({ ...newTable, seats: parseInt(e.target.value) })} type="number" placeholder="Seats" className="w-20 p-2.5 border border-gray-200 rounded-lg" />
            <button onClick={addTable} className="px-4 py-2 bg-primary text-white rounded-lg font-medium">Add</button>
            <button onClick={() => setShowAddForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      {showBulkForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold mb-3">Bulk Generate Tables</h3>
          <div className="flex gap-2">
            <input value={bulkRange.start} onChange={(e) => setBulkRange({ ...bulkRange, start: parseInt(e.target.value) })} type="number" placeholder="From" className="w-20 p-2.5 border border-gray-200 rounded-lg" />
            <input value={bulkRange.end} onChange={(e) => setBulkRange({ ...bulkRange, end: parseInt(e.target.value) })} type="number" placeholder="To" className="w-20 p-2.5 border border-gray-200 rounded-lg" />
            <select value={bulkRange.section} onChange={(e) => setBulkRange({ ...bulkRange, section: e.target.value })} className="p-2.5 border border-gray-200 rounded-lg">
              <option>Indoor</option>
              <option>Patio</option>
              <option>Bar</option>
            </select>
            <input value={bulkRange.seats} onChange={(e) => setBulkRange({ ...bulkRange, seats: parseInt(e.target.value) })} type="number" placeholder="Seats" className="w-20 p-2.5 border border-gray-200 rounded-lg" />
            <button onClick={bulkAdd} className="px-4 py-2 bg-primary text-white rounded-lg font-medium">Generate</button>
            <button onClick={() => setShowBulkForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {showQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-center mb-1">Table {showQR.table.number}</h3>
            <p className="text-xs text-gray-500 text-center mb-4">{showQR.table.section}</p>
            <div className="flex justify-center mb-4" dangerouslySetInnerHTML={{ __html: showQR.svg }} />
            <p className="text-xs text-gray-400 text-center break-all mb-4">{showQR.url}</p>
            <div className="flex gap-2">
              <a href={showQR.png} download={`table-${showQR.table.number}-qr.png`} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium">
                <Download className="w-4 h-4" /> Download
              </a>
              <button onClick={() => setShowQR(null)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Tables Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tables.map((table) => (
          <div key={table.id} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-bold">{table.number}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${table.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {table.section}
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-3">{table.seats} seats</p>
            <div className="flex gap-1">
              <button onClick={() => generateQR(table.id)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-orange-50 text-primary rounded text-xs font-medium hover:bg-orange-100">
                <QrCode className="w-3 h-3" /> QR
              </button>
              <button onClick={() => regenerateToken(table.id)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-50" title="Regenerate QR">
                <RefreshCw className="w-3 h-3" />
              </button>
              <button onClick={() => deleteTable(table.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50" title="Delete">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
