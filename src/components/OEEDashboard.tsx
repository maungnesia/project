import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { OEERecord } from '../types/database';
import { Plus, Trash2, Activity, AlertTriangle, CheckCircle, Clock, TrendingUp, TrendingDown, Calendar, Factory } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function OEEDashboard() {
  const { user } = useAuth();
  const [records, setRecords] = useState<OEERecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedStation, setSelectedStation] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [formData, setFormData] = useState({
    station_name: '',
    date: new Date().toISOString().split('T')[0],
    availability: 0,
    performance: 0,
    quality: 0,
    downtime_minutes: 0,
    actual_output: 0,
    ideal_output: 0,
    defects: 0
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    let query = supabase
      .from('oee_records')
      .select('*')
      .order('date', { ascending: false });

    if (selectedStation !== 'all') {
      query = query.eq('station_name', selectedStation);
    }
    if (dateRange.start) {
      query = query.gte('date', dateRange.start);
    }
    if (dateRange.end) {
      query = query.lte('date', dateRange.end);
    }

    const { data } = await query;
    if (data) setRecords(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchRecords();
  }, [selectedStation, dateRange]);

  const calculateOEE = () => {
    const oee = (formData.availability * formData.performance * formData.quality) / 10000;
    return oee;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const oee_score = calculateOEE();

    const { error } = await supabase.from('oee_records').insert({
      station_name: formData.station_name,
      date: formData.date,
      availability: formData.availability,
      performance: formData.performance,
      quality: formData.quality,
      oee_score,
      downtime_minutes: formData.downtime_minutes,
      actual_output: formData.actual_output,
      ideal_output: formData.ideal_output,
      defects: formData.defects,
      created_by: user?.id
    });

    if (!error) {
      setShowForm(false);
      setFormData({
        station_name: '',
        date: new Date().toISOString().split('T')[0],
        availability: 0,
        performance: 0,
        quality: 0,
        downtime_minutes: 0,
        actual_output: 0,
        ideal_output: 0,
        defects: 0
      });
      fetchRecords();
    }
  };

  const deleteRecord = async (id: string) => {
    await supabase.from('oee_records').delete().eq('id', id);
    fetchRecords();
  };

  const stations = [...new Set(records.map(r => r.station_name))];

  const getOEEColor = (score: number) => {
    if (score >= 85) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  const getOEEStatus = (score: number) => {
    if (score >= 85) return { label: 'Excellent', icon: CheckCircle };
    if (score >= 60) return { label: 'Good', icon: TrendingUp };
    return { label: 'Needs Improvement', icon: AlertTriangle };
  };

  const avgOEE = records.length > 0
    ? records.reduce((sum, r) => sum + Number(r.oee_score), 0) / records.length
    : 0;
  const avgAvailability = records.length > 0
    ? records.reduce((sum, r) => sum + Number(r.availability), 0) / records.length
    : 0;
  const avgPerformance = records.length > 0
    ? records.reduce((sum, r) => sum + Number(r.performance), 0) / records.length
    : 0;
  const avgQuality = records.length > 0
    ? records.reduce((sum, r) => sum + Number(r.quality), 0) / records.length
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">OEE Dashboard</h2>
          <p className="text-slate-600 mt-1">Evaluasi Overall Equipment Effectiveness</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Data
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-sm">Average OEE</span>
            <Activity className="w-5 h-5 text-cyan-600" />
          </div>
          <p className={`text-3xl font-bold ${getOEEColor(avgOEE).split(' ')[0]}`}>
            {avgOEE.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-500 mt-1">{getOEEStatus(avgOEE).label}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-sm">Availability</span>
            <Clock className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">{avgAvailability.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 mt-1">Rata-rata ketersediaan</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-sm">Performance</span>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-blue-600">{avgPerformance.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 mt-1">Rata-rata performa</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-sm">Quality</span>
            <CheckCircle className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-3xl font-bold text-amber-600">{avgQuality.toFixed(1)}%</p>
          <p className="text-xs text-slate-500 mt-1">Rata-rata kualitas</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Stasiun</label>
            <select
              value={selectedStation}
              onChange={(e) => setSelectedStation(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">Semua Stasiun</option>
              {stations.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <button
            onClick={() => setDateRange({ start: '', end: '' })}
            className="px-4 py-2 text-slate-600 hover:text-slate-900"
          >
            Reset
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">Tambah Data OEE</h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nama Stasiun</label>
                  <input
                    type="text"
                    value={formData.station_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, station_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Availability (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formData.availability}
                    onChange={(e) => setFormData(prev => ({ ...prev, availability: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Performance (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formData.performance}
                    onChange={(e) => setFormData(prev => ({ ...prev, performance: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quality (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formData.quality}
                    onChange={(e) => setFormData(prev => ({ ...prev, quality: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Downtime (menit)</label>
                  <input
                    type="number"
                    value={formData.downtime_minutes}
                    onChange={(e) => setFormData(prev => ({ ...prev, downtime_minutes: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Defects</label>
                  <input
                    type="number"
                    value={formData.defects}
                    onChange={(e) => setFormData(prev => ({ ...prev, defects: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Actual Output</label>
                  <input
                    type="number"
                    value={formData.actual_output}
                    onChange={(e) => setFormData(prev => ({ ...prev, actual_output: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ideal Output</label>
                  <input
                    type="number"
                    value={formData.ideal_output}
                    onChange={(e) => setFormData(prev => ({ ...prev, ideal_output: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {formData.availability > 0 && formData.performance > 0 && formData.quality > 0 && (
                <div className={`rounded-lg p-4 ${getOEEColor(calculateOEE()).split(' ')[1]}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">OEE Score</span>
                    <span className={`text-2xl font-bold ${getOEEColor(calculateOEE()).split(' ')[0]}`}>
                      {calculateOEE().toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{getOEEStatus(calculateOEE()).label}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {records.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <Factory className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Belum ada data OEE</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Stasiun</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Tanggal</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Availability</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Performance</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Quality</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">OEE</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Downtime</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Defects</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {records.map((record) => {
                  const StatusIcon = getOEEStatus(Number(record.oee_score)).icon;
                  return (
                    <tr key={record.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Factory className="w-4 h-4 text-slate-400" />
                          <span className="font-medium text-slate-900">{record.station_name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {new Date(record.date).toLocaleDateString('id-ID')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-green-600 font-medium">{Number(record.availability).toFixed(1)}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-blue-600 font-medium">{Number(record.performance).toFixed(1)}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-amber-600 font-medium">{Number(record.quality).toFixed(1)}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium ${getOEEColor(Number(record.oee_score))}`}>
                          <StatusIcon className="w-3 h-3" />
                          {Number(record.oee_score).toFixed(1)}%
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600">{record.downtime_minutes} min</td>
                      <td className="py-3 px-4 text-center text-slate-600">{record.defects}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => deleteRecord(record.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
