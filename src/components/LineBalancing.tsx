import React, { useState, useEffect } from 'react';
// Perubahan cara import agar lebih stabil
import Chart from 'react-apexcharts';
import { Activity, Clock, Users } from 'lucide-react';

export default function LineBalancingGantt() {
  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLineBalancingData = async () => {
      try {
        setIsLoading(true);
        
        // Simulasi data dari riset CN235
        const mockApiData = [
          {
            name: 'SEQ-01_INSTALASI',
            data: [
              {
                x: 'Stasiun 1',
                y: [0, 7],
                taskDetails: { id: 4, opNum: '35-001A05-001', name: 'RECEIVED AND PREPARED FUSELAGE', zone: 'FUSELAGE', workers: 1, penalty: '✅ AMAN' }
              },
              {
                x: 'Stasiun 1',
                y: [7, 21],
                taskDetails: { id: 67, opNum: '35-001A05-006', name: 'INSTL. OF WING COMPLETE TO FUSELAGE', zone: 'WING', workers: 3, penalty: '✅ AMAN' }
              }
            ]
          },
          {
            name: 'SEQ-02_SYSTEM',
            data: [
              {
                x: 'Stasiun 2',
                y: [0, 12.5],
                taskDetails: { id: 115, opNum: '35-001B05-012', name: 'INSTALLATION OF HYDRAULIC PIPES', zone: 'CTR FUSELAGE', workers: 2, penalty: '⚠️ PENALTI' }
              },
              {
                x: 'Stasiun 2',
                y: [12.5, 25],
                taskDetails: { id: 189, opNum: '35-001B05-044', name: 'INSTALLATION OF FLIGHT CONTROLS', zone: 'WING', workers: 4, penalty: '✅ AMAN' }
              }
            ]
          },
          {
            name: 'SEQ-09_INTERIOR',
            data: [
              {
                x: 'Stasiun 4',
                y: [0, 11],
                taskDetails: { id: 264, opNum: '35-001D05-029', name: 'TIGHTNESS TEST ON FIRE FIGHTING', zone: 'TIGHTNESS TEST', workers: 2, penalty: '✅ AMAN' }
              }
            ]
          }
        ];

        setChartData(mockApiData);
      } catch (error) {
        console.error("Gagal menarik data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLineBalancingData();
  }, []);

  const chartOptions: any = {
    chart: {
      type: 'rangeBar',
      background: 'transparent',
      toolbar: { show: true }
    },
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '70%',
        borderRadius: 4
      }
    },
    colors: ['#00D4FF', '#00FF9D', '#FFB800', '#A855F7', '#FF4560'],
    xaxis: {
      type: 'numeric',
      labels: { style: { colors: '#6B8CAE' } },
      title: { text: 'Waktu (Jam)', style: { color: '#6B8CAE' } }
    },
    yaxis: {
      labels: { style: { colors: '#E8F0FE', fontWeight: 600 } }
    },
    grid: { borderColor: '#1E2D45', strokeDashArray: 4 },
    theme: { mode: 'dark' },
    tooltip: {
      custom: function({ seriesIndex, dataPointIndex, w }: any) {
        const item = w.config.series[seriesIndex].data[dataPointIndex];
        const det = item.taskDetails;
        return `
          <div style="background: #111827; border: 1px solid #1E2D45; padding: 12px; border-radius: 8px; color: #E8F0FE; font-size: 12px;">
            <div style="margin-bottom: 8px; border-bottom: 1px solid #1E2D45; padding-bottom: 4px;">
              <b style="color: #00D4FF">ID: ${det.id}</b> | <small>${det.opNum}</small>
            </div>
            <div style="font-weight: bold; margin-bottom: 8px;">${det.name}</div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <span>Zone: <b>${det.zone}</b></span>
              <span>Workers: <b style="color: #FFB800">${det.workers} Orang</b></span>
              <span>Status: ${det.penalty}</span>
            </div>
          </div>
        `;
      }
    }
  };

  return (
    <div className="w-full space-y-6 p-6 bg-[#0A0E1A] rounded-xl border border-[#1E2D45]">
      {/* Header Dashboard */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#1E2D45] pb-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="text-cyan-400" /> Line Balancing Analysis
          </h2>
          <p className="text-[#6B8CAE] text-xs mt-1">Alokasi Operasi CN235 (Max 15 Workers/Station)</p>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-[#111827] border border-[#1E2D45] px-4 py-2 rounded-lg flex items-center gap-3">
            <Clock className="text-emerald-400" size={18} />
            <div>
              <p className="text-[10px] text-[#6B8CAE] uppercase font-bold">Cycle Time</p>
              <p className="text-sm font-bold text-white">255.5 h</p>
            </div>
          </div>
          <div className="bg-[#111827] border border-[#1E2D45] px-4 py-2 rounded-lg flex items-center gap-3">
            <Users className="text-amber-400" size={18} />
            <div>
              <p className="text-[10px] text-[#6B8CAE] uppercase font-bold">Max Crew</p>
              <p className="text-sm font-bold text-white">15 Op</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="bg-[#111827] border border-[#1E2D45] rounded-xl p-4 min-h-[450px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-[#6B8CAE]">
            <Activity className="animate-spin mb-4" />
            <p className="text-xs font-bold tracking-widest">LOADING DATA...</p>
          </div>
        ) : (
          <div className="w-full h-[400px]">
            <Chart options={chartOptions} series={chartData} type="rangeBar" height="100%" />
          </div>
        )}
      </div>
    </div>
  );
}