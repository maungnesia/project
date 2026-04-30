import re
import pandas as pd
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel

# Mengambil mesin dari scheduler.py
from scheduler import IJAYAScheduler, KAPASITAS_AREA, parse_duration_to_hours

app = FastAPI()

# Mengizinkan website (React) mengakses API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class OptimizationParams(BaseModel):
    tanggalMulai: str
    nPesawat: int
    nLine: int
    nShift: int
    tLimit: int
    poolMax: int
    mode: str

@app.post("/optimize")
async def run_optimization(params: OptimizationParams):
    try:
        # 1. Membaca data sumber
        file_path = "Olah Data TA 0 (version 1).xlsx"
        df_all = pd.read_excel(file_path, sheet_name="Precedence FINAL")
        
        # Bersihkan spasi di nama kolom
        df_all.columns = df_all.columns.str.strip()

        # --- SINKRONISASI NAMA KOLOM (PENTING) ---
        # Kita paksa nama kolom agar SESUAI dengan yang diminta oleh scheduler.py
        mapping = {
            'STATION': 'STATION',
            'GROUP': 'GROUP',
            'ID': 'ID',
            'Predecessors': 'Predecessors',
            'Successors': 'Successors',
            'Task Name': 'Task Name',
            'Duration': 'Duration'
        }
        
        # Cari kolom yang mirip meskipun huruf besar/kecilnya beda
        for col in df_all.columns:
            for key in mapping.keys():
                if col.lower() == key.lower():
                    df_all = df_all.rename(columns={col: mapping[key]})

        # Pastikan baris kosong dibuang
        df_all = df_all.dropna(subset=['ID', 'STATION']).copy()
        df_all['ID'] = df_all['ID'].astype(int)
        
        # Membuat kolom 'Station_Data' untuk sorting
        def get_st_num(val):
            found = re.search(r'\d+', str(val))
            return int(found.group()) if found else 0
        df_all['Station_Data'] = df_all['STATION'].apply(get_st_num)
        
        # Menghitung jam standar
        df_all['Std_Hours'] = df_all['Duration'].apply(parse_duration_to_hours)
        
        # Membersihkan kolom relasi agar menjadi list angka
        for col in ['Predecessors', 'Successors']:
            df_all[col] = df_all[col].apply(
                lambda x: [int(float(s.strip())) for s in str(x).replace(';',',').split(',') 
                          if s.strip().replace('.','').isdigit()]
            )

        # 2. Menyiapkan Mesin Scheduler
        total_limit_hours = params.tLimit * 7 * params.nShift
        
        scheduler = IJAYAScheduler(
            df=df_all,
            n_shift=params.nShift,
            capacity_area=KAPASITAS_AREA,
            pool_max=params.poolMax,
            start_date=params.tanggalMulai,
            limit_hours=total_limit_hours,
            kolom_area="GROUP", 
            n_pesawat=params.nPesawat,
            n_line=params.nLine,
            mode=params.mode
        )
        
        # 3. Jalankan Optimasi
        best_sol = scheduler.solve(max_iter=10, pop_size=5)
        makespan, peak, schedule = scheduler.decode_schedule(best_sol)
        
        return jsonable_encoder({
            "status": "success",
            "results": {
                "makespan": round(makespan, 2),
                "peak_operators": peak,
                "days": round(makespan / (params.nShift * 7), 2),
                "is_optimal": makespan <= total_limit_hours
            },
            "schedule_data": schedule
        })

    except Exception as e:
        print(f"CRASH ERROR: {str(e)}")
        return {"status": "error", "message": f"Terjadi kesalahan kolom: {str(e)}"}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)