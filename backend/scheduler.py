import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import re

# --- KONSTANTA & HELPER ---
# Kapasitas area sesuai spesifikasi riset Anda
KAPASITAS_AREA = {
    'FUSELAGE': 999, 'CTR FUSELAGE': 8, 'REAR FUSELAGE': 4, 'NOSE': 3,
    'WING': 8, 'MAIN L/G': 6, 'ENGINE': 4, 'INTERIOR': 8,
    'TYRE INSTALLATION': 6, 'FIRST POWER': 999, 'TIGHTNESS TEST': 999, 'LEVELING': 999,
    'ELECTRIC TEST': 999, 'HYDRAULIC TEST': 999, 'AVIONIC TEST': 999
}

def parse_duration_to_hours(val):
    if pd.isna(val): return 0
    if isinstance(val, timedelta): return val.total_seconds() / 3600
    s = str(val).strip().lower()
    match = re.match(r'(\d+)\s*(hr|hours?)', s)
    if match: return float(match.group(1))
    return 0
    
# --- CLASS UTAMA IJAYA ---
class IJAYAScheduler:
    def __init__(self, df, n_shift, capacity_area, pool_max, start_date, limit_hours, kolom_area, n_pesawat, n_line, mode):
        # Pengurutan data berdasarkan stasiun dan ID adalah kunci agar precedence tidak error
        self.df_base = df.sort_values(['Station_Data', 'ID']).reset_index(drop=True)
        self.n_shift = n_shift
        self.capacity_area = capacity_area
        self.pool_max = pool_max
        self.limit_hours = limit_hours
        self.start_date = datetime.strptime(start_date, "%Y-%m-%d") if isinstance(start_date, str) else start_date
        self.mode = mode
        self.kolom_area = kolom_area
        self.n_pesawat = n_pesawat
        self.n_line = n_line
        self.w_max, self.w_min = 2.0, 0.5
        self.id_to_idx = {id_val: i for i, id_val in enumerate(self.df_base['ID'])}

    def get_working_intervals(self, start_h, duration_h):
        remaining = duration_h
        current_t = start_h
        intervals = []
        while remaining > 0:
            h_mod = current_t % 24
            active_sh, sh_end = None, 0
            # Definisi Jendela Shift (Sesuai jam kerja industri Anda)
            if 8 <= h_mod < 15: active_sh, sh_end = 1, 15
            elif 16 <= h_mod < 23 and self.n_shift >= 2: active_sh, sh_end = 2, 23
            elif (h_mod < 7 or h_mod >= 24) and self.n_shift >= 3: 
                active_sh, sh_end = 3, (7 if h_mod < 7 else 31)
            
            if active_sh:
                work = min(remaining, sh_end - h_mod)
                intervals.append((current_t, current_t + work, active_sh))
                remaining -= work
                current_t += work
                if remaining > 0:
                    # Loncat ke shift berikutnya jika tugas belum selesai
                    if active_sh == 1: current_t = (current_t // 24) * 24 + (16 if self.n_shift >= 2 else 32)
                    elif active_sh == 2: current_t = (current_t // 24) * 24 + (24 if self.n_shift >= 3 else 32)
                    else: current_t = (current_t // 24) * 24 + 8
            else:
                # Loncat ke jam mulai kerja terdekat jika saat ini di luar jam kerja
                if h_mod < 8: current_t = (current_t // 24) * 24 + 8
                elif h_mod < 16: current_t = (current_t // 24) * 24 + (16 if self.n_shift >= 2 else 32)
                else: current_t = (current_t // 24 + 1) * 24 + (0 if self.n_shift >= 3 else 8)
        return intervals

    def decode_schedule(self, solution):
        num_tasks = len(self.df_base)
        finish_times = np.zeros((self.n_pesawat + 1, num_tasks))
        schedule_data, active_ivs = [], []
        st_comp, f_events = {}, {0.0}
        
        # Tracker penggunaan personil per shift (S1, S2, S3 berbeda orang)
        op_usage = {sh: {i: [] for i in range(1, 201)} for sh in [1, 2, 3]}

        for p_id in range(1, self.n_pesawat + 1):
            line_id = (p_id - 1) % self.n_line
            for i, row in self.df_base.iterrows():
                n_op = int(round(solution[i]))
                dur = row['Std_Hours'] / n_op
                area = row[self.kolom_area]
                lim_area = self.capacity_area.get(area, 4) * self.n_line
                
                # Cek Precedence (Tugas sebelumnya harus kelar)
                t_est = 0
                if row['Predecessors']:
                    preds = [self.id_to_idx[p] for p in row['Predecessors'] if p in self.id_to_idx]
                    if preds: t_est = np.max(finish_times[p_id, preds])
                
                # Cek Batasan Stasiun (Serial)
                t_est = max(t_est, st_comp.get((p_id, row['Station_Data'] - 1), 0))

                t_s = t_est
                while True:
                    ivs = self.get_working_intervals(t_s, dur)
                    conflict, temp_assign = False, []
                    for ps, pe, psh in ivs:
                        overlap = [t for t in active_ivs if not (pe <= t[0] or ps >= t[1])]
                        a_load = sum(t[2] for t in overlap if t[3] == area)
                        
                        # Cari Operator ID yang nganggur di shift tersebut
                        avail_ids = [oid for oid, pds in op_usage[psh].items() if all(pe <= s or ps >= e for s, e in pds)]
                        
                        # Batasan Area Fisik & Ketersediaan Pool
                        if (a_load + n_op > lim_area) or (len(avail_ids) < n_op) or (self.mode == 'MIN_MAKESPAN' and len(avail_ids) > self.pool_max):
                            conflict = True; break
                        else:
                            temp_assign.append((psh, avail_ids[:n_op]))

                    if not conflict:
                        for idx, (ps, pe, psh) in enumerate(ivs):
                            assigned_ids = temp_assign[idx][1]
                            active_ivs.append((ps, pe, n_op, area, line_id, psh, assigned_ids))
                            f_events.add(pe)
                            for oid in assigned_ids:
                                op_usage[psh][oid].append((ps, pe))
                                schedule_data.append({
                                    'Plane': f"P{p_id}", 
                                    'Task': row['Task Name'],
                                    'Start_DT': (self.start_date + timedelta(hours=ps)).isoformat(),
                                    'Finish_DT': (self.start_date + timedelta(hours=pe)).isoformat(),
                                    'Operator_ID': f"S{psh}-Op{oid:02d}", 
                                    'Shift': f"Shift {psh}",
                                    'Area': area, 
                                    'Station': row['Station_Data'], 
                                    'Line': line_id+1
                                })
                        finish_times[p_id, i] = ivs[-1][1]
                        break
                    else:
                        # Loncat ke event waktu selesai terdekat (Event-based jump)
                        t_s = min([ev for ev in f_events if ev > t_s] or [t_s + 0.5])
                
                st_comp[(p_id, row['Station_Data'])] = max(st_comp.get((p_id, row['Station_Data']), 0), finish_times[p_id, i])

        total_peak = sum(len([1 for oid in op_usage[sh] if op_usage[sh][oid]]) for sh in [1, 2, 3])
        return np.max(finish_times), total_peak, schedule_data

    def fitness_function(self, sol):
        ms, pk, _ = self.decode_schedule(sol)
        if self.mode == 'MIN_OPERATORS':
            if ms > self.limit_hours:
                return 1e8 + (ms - self.limit_hours) * 100 + pk
            return (pk * 1000) + ms
        else:
            if pk > (self.pool_max * self.n_shift):
                return 1e8 + (pk - self.pool_max * self.n_shift) * 100 + ms
            return (ms * 1000) + pk

    def solve(self, max_iter, pop_size):
        num_tasks = len(self.df_base)
        pop = [np.array([self.capacity_area.get(self.df_base.iloc[i][self.kolom_area], 4) for i in range(num_tasks)]) for _ in range(pop_size)]
        best_sol, min_val = None, float('inf')

        for t in range(max_iter):
            fitness = np.array([self.fitness_function(ind) for ind in pop])
            b_idx = np.argmin(fitness)
            X_best, X_worst = pop[b_idx], pop[np.argmax(fitness)]
            
            # Bobot dinamis IJAYA
            w_t = 2.0 - (1.5 * (t / max_iter))
            
            for i in range(pop_size):
                r1, r2 = np.random.rand(), np.random.rand()
                X_new = pop[i] + w_t * (r1 * (X_best - np.abs(pop[i])) - r2 * (X_worst - np.abs(pop[i])))
                for idx in range(num_tasks):
                    lim = self.capacity_area.get(self.df_base.iloc[idx][self.kolom_area], 4)
                    X_new[idx] = np.clip(round(X_new[idx]), 1, lim)
                if self.fitness_function(X_new) < fitness[i]: pop[i] = X_new
            
            for ind in pop:
                ms, pk, _ = self.decode_schedule(ind)
                score = pk if self.mode == 'MIN_OPERATORS' and ms <= self.limit_hours else ms
                if score < min_val: min_val = score; best_sol = ind.copy()
            print(f"Iterasi {t+1} Selesai...")
        
        return best_sol if best_sol is not None else pop[0]