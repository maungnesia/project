import React, { useState } from 'react';
import { Play, Activity, Clock, Users, Target, BrainCircuit, Calendar, Layers } from 'lucide-react';

const C = {
  accent: "#00D4FF",
  border: "#1E2D45",
  surface: "#111827",
  card: "#151E2E",
  textSecondary: "#6B8CAE"
};

export default function DSSResourcePlanning() {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('IDLE'); // IDLE, RUNNING, COMPLETED

  // State untuk semua parameter input sesuai Python (@param)
  const [params, setParams] = useState({
    tanggalMulai: "2026-04-20",
    nPesawat: 1,
    nLine: 1,
    nShift: 2,
    tLimit: 20,
    poolMax: 50,
    mode: 'MIN_OPERATORS'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setParams(prev => ({ ...prev, [name]: value }));
  };

  const [resultData, setResultData] = useState<any>(null)

  const runOptimization = async () => {
      setIsOptimizing(true);
      setStatus('RUNNING');
      setProgress(10); // Mulai progres

      try {
        // Memanggil API Python FastAPI
        const response = await fetch('http://127.0.0.1:8000/optimize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tanggalMulai: params.tanggalMulai,
            nPesawat: parseInt(params.nPesawat.toString()),
            nLine: parseInt(params.nLine.toString()),
            nShift: parseInt(params.nShift.toString()),
            tLimit: parseInt(params.tLimit.toString()),
            poolMax: parseInt(params.poolMax.toString()),
            mode: params.mode
          }),
        });

        if (!response.ok) throw new Error('Gagal menghubungi server Python');

        const data = await response.json();
        
        if (data.status === 'success') {
          setProgress(100);
          // Simpan hasil ke state (opsional jika ingin ditampilkan lebih detail)
          console.log("Hasil dari IJAYA:", data.results);
          
          // Update tampilan hasil dengan data asli dari Python
          setResultData(data); 
          setStatus('COMPLETED');
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Pastikan server Python (FastAPI) sudah dijalankan!");
        setStatus('IDLE');
      } finally {
        setIsOptimizing(false);
      }
    };

  return (
    <div className="grid grid-cols-12 gap-6">
      {/* Panel Input Parameter (Kiri) */}
      <div className="col-span-12 lg:col-span-4 space-y-4">
        <div className="p-6 rounded-xl border" style={{ backgroundColor: C.surface, borderColor: C.border }}>
          <h3 className="text-white font-bold text-sm mb-6 flex items-center gap-2">
            <Target size={16} className="text-cyan-400" /> INPUT PARAMETERS
          </h3>
          
          <div className="space-y-4">
            {/* Tanggal Mulai */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">Tanggal Mulai</label>
              <div className="relative">
                <input 
                  type="date" 
                  name="tanggalMulai"
                  value={params.tanggalMulai} 
                  onChange={handleInputChange}
                  className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm outline-none focus:border-cyan-500" 
                />
              </div>
            </div>

            {/* N Pesawat & N Line */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">N Pesawat</label>
                <input 
                  type="number" 
                  name="nPesawat"
                  value={params.nPesawat} 
                  onChange={handleInputChange}
                  className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm" 
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">N Line (Slider)</label>
                <input 
                  type="range" 
                  name="nLine"
                  min="1" max="2" 
                  value={params.nLine} 
                  onChange={handleInputChange}
                  className="w-full accent-cyan-500" 
                />
                <div className="text-[10px] text-right text-cyan-400">{params.nLine} Line</div>
              </div>
            </div>

            {/* Shift & Pool Max */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">Shift Kerja</label>
                <select 
                  name="nShift"
                  value={params.nShift}
                  onChange={handleInputChange}
                  className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm"
                >
                  <option value="1">1 Shift</option>
                  <option value="2">2 Shift</option>
                  <option value="3">3 Shift</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">Pool Pekerja</label>
                <input 
                  type="number" 
                  name="poolMax"
                  value={params.poolMax} 
                  onChange={handleInputChange}
                  className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm" 
                />
              </div>
            </div>

            {/* T Limit & Mode */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">Target Hari (T-Limit)</label>
              <input 
                type="number" 
                name="tLimit"
                value={params.tLimit} 
                onChange={handleInputChange}
                className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm" 
              />
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-widest text-slate-500 block mb-2">Mode Optimasi</label>
              <select 
                name="mode"
                value={params.mode}
                onChange={handleInputChange}
                className="w-full bg-slate-900 border border-slate-700 p-2 rounded text-white text-sm"
              >
                <option value="MIN_OPERATORS">MIN_OPERATORS</option>
                <option value="MIN_MAKESPAN">MIN_MAKESPAN</option>
              </select>
            </div>
          </div>

          <button 
            onClick={runOptimization}
            disabled={isOptimizing}
            className="w-full mt-8 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 text-slate-950 font-bold rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
          >
            {isOptimizing ? <Activity className="animate-spin" size={18} /> : <Play size={18} />}
            {isOptimizing ? "OPTIMIZING..." : "RUN IJAYA SCHEDULER"}
          </button>
        </div>
      </div>

      {/* Kolom Kanan: Visualisasi & Hasil */}
      <div className="col-span-12 lg:col-span-8 space-y-6">
        {status === 'RUNNING' && (
          <div className="p-12 h-full rounded-xl border border-dashed flex flex-col items-center justify-center text-center" style={{ backgroundColor: C.surface, borderColor: C.border }}>
            <div className="w-64 h-2 bg-slate-800 rounded-full overflow-hidden mb-6">
              <div className="h-full bg-cyan-400 transition-all duration-300 shadow-[0_0_10px_#00D4FF]" style={{ width: `${progress}%` }}></div>
            </div>
            <div className="space-y-2">
              <p className="text-cyan-400 font-mono text-sm tracking-widest animate-pulse">PROCESSING IJAYA ITERATIONS</p>
              <p className="text-slate-500 text-xs">Computing optimal resource allocation for {params.nPesawat} Unit...</p>
            </div>
          </div>
        )}

        {status === 'COMPLETED' && (
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            {/* Summary Result Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Clock size={14} /> <span className="text-[10px] uppercase tracking-widest">Makespan</span>
                </div>
                <p className="text-2xl font-bold text-white">{resultData?.results.makespan} <span className="text-xs font-normal text-slate-400">Hrs</span></p>
              </div>
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Users size={14} /> <span className="text-[10px] uppercase tracking-widest">Peak Operators</span>
                </div>
                <p className="text-2xl font-bold text-amber-400">{resultData?.results.peak_operators} <span className="text-xs font-normal text-slate-400">Pax</span></p>
              </div>
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Activity size={14} /> <span className="text-[10px] uppercase tracking-widest">Status</span>
                </div>
                <p className="text-2xl font-bold text-emerald-400">OPTIMAL</p>
              </div>
            </div>
            
            {/* Chart Area */}
            <div className="h-[450px] rounded-xl border flex flex-col items-center justify-center text-slate-600 bg-slate-900/50" style={{ borderColor: C.border }}>
              <div className="mb-4 p-4 rounded-full bg-slate-800/50">
                <Activity size={32} className="text-cyan-400/20" />
              </div>
              <p className="text-sm italic">Gantt Chart (Python Output) will be rendered here via Plotly.js</p>
              <p className="text-[10px] text-slate-700 mt-2">Connecting to Backend API...</p>
            </div>
          </div>
        )}

        {status === 'IDLE' && (
          <div className="h-full min-h-[500px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-slate-600 bg-slate-900/20" style={{ borderColor: C.border }}>
            <div className="p-6 rounded-full bg-slate-800/30 mb-4">
              <BrainCircuit size={48} className="opacity-20 text-cyan-400" />
            </div>
            <p className="font-semibold text-slate-400">IJAYA Optimization Engine Ready</p>
            <p className="text-xs mt-1">Configure parameters and run simulation to see results.</p>
          </div>
        )}
      </div>
    </div>
  );
}