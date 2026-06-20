import csv
import json
import os
import re
from datetime import datetime

# Mapeamento de meses em português para números
MONTH_MAP = {
    'jan': 1, 'feb': 2, 'fev': 2, 'mar': 3, 'apr': 4, 'abr': 4,
    'may': 5, 'mai': 5, 'jun': 6, 'jul': 7, 'aug': 8, 'ago': 8,
    'sep': 9, 'set': 9, 'oct': 10, 'out': 10, 'nov': 11, 'dec': 12, 'dez': 12
}

def parse_portuguese_date(date_str):
    date_str = date_str.replace('"', '').strip()
    match = re.search(r'(\d+)\s+de\s+(\w+)\.?\s+de\s+(\d{4}),\s+(\d{2}):(\d{2}):(\d{2})', date_str, re.IGNORECASE)
    if match:
        day = int(match.group(1))
        month_name = match.group(2).lower()[:3]
        year = int(match.group(3))
        hour = int(match.group(4))
        minute = int(match.group(5))
        second = int(match.group(6))
        
        month = MONTH_MAP.get(month_name, 1)
        try:
            dt = datetime(year, month, day, hour, minute, second)
            return dt.isoformat(), dt.strftime('%d/%m/%Y %H:%M')
        except ValueError:
            pass
    return None, date_str

def parse_float(val):
    if not val:
        return 0.0
    try:
        return float(val.replace(',', '.'))
    except ValueError:
        return 0.0

def parse_activities():
    csv_path = 'activities.csv'
    json_path = 'activities.json'
    
    if not os.path.exists(csv_path):
        print(f"Erro: {csv_path} não encontrado!")
        return
        
    activities = []
    
    with open(csv_path, mode='r', encoding='utf-8') as f:
        reader = csv.reader(f)
        headers = next(reader)
        
        col_indices = {
            'id': -1, 'data': -1, 'nome': -1, 'tipo': -1, 'desc': -1,
            'tempo_total': -1, 'distancia_km': -1, 'fc_max': -1, 'esforco': -1,
            'tempo_mov': -1, 'distancia_m': -1, 'vel_max': -1, 'vel_med': -1,
            'elev_ganho': -1, 'elev_perda': -1, 'elev_min': -1, 'elev_max': -1,
            'fc_med': -1, 'calorias': -1, 'midia': -1
        }
        
        for i, header in enumerate(headers):
            h_lower = header.lower().strip()
            if h_lower == 'id da atividade':
                col_indices['id'] = i
            elif h_lower == 'data da atividade':
                col_indices['data'] = i
            elif h_lower == 'nome da atividade':
                col_indices['nome'] = i
            elif h_lower == 'tipo de atividade':
                col_indices['tipo'] = i
            elif h_lower == 'descrição da atividade':
                col_indices['desc'] = i
            elif h_lower == 'tempo decorrido' and col_indices['tempo_total'] == -1:
                col_indices['tempo_total'] = i
            elif h_lower == 'distância' and col_indices['distancia_km'] == -1:
                col_indices['distancia_km'] = i
            elif h_lower == 'frequência cardíaca máxima' and col_indices['fc_max'] == -1:
                col_indices['fc_max'] = i
            elif h_lower == 'esforço relativo' and col_indices['esforco'] == -1:
                col_indices['esforco'] = i
            elif h_lower == 'tempo de movimentação':
                col_indices['tempo_mov'] = i
            elif h_lower == 'distância' and i > 10:
                col_indices['distancia_m'] = i
            elif h_lower == 'velocidade máx.':
                col_indices['vel_max'] = i
            elif h_lower == 'velocidade média':
                col_indices['vel_med'] = i
            elif h_lower == 'ganho de elevação':
                col_indices['elev_ganho'] = i
            elif h_lower == 'perda de elevação':
                col_indices['elev_perda'] = i
            elif h_lower == 'elevação mínima':
                col_indices['elev_min'] = i
            elif h_lower == 'elevação máxima':
                col_indices['elev_max'] = i
            elif h_lower == 'frequência cardíaca média':
                col_indices['fc_med'] = i
            elif h_lower == 'calorias':
                col_indices['calorias'] = i
            elif h_lower == 'mídia':
                col_indices['midia'] = i

        print("Mapeamento de colunas:", col_indices)
        
        for row in reader:
            if not row or len(row) <= max(col_indices.values()):
                continue
                
            act_id = row[col_indices['id']] if col_indices['id'] != -1 else ""
            raw_date = row[col_indices['data']] if col_indices['data'] != -1 else ""
            name = row[col_indices['nome']] if col_indices['nome'] != -1 else ""
            act_type = row[col_indices['tipo']] if col_indices['tipo'] != -1 else ""
            desc = row[col_indices['desc']] if col_indices['desc'] != -1 else ""
            
            tempo_total = parse_float(row[col_indices['tempo_total']]) if col_indices['tempo_total'] != -1 else 0.0
            tempo_mov = parse_float(row[col_indices['tempo_mov']]) if col_indices['tempo_mov'] != -1 else 0.0
            
            dist_m = parse_float(row[col_indices['distancia_m']]) if col_indices['distancia_m'] != -1 else 0.0
            if dist_m > 0:
                distance_km = dist_m / 1000.0
            else:
                distance_km = parse_float(row[col_indices['distancia_km']]) if col_indices['distancia_km'] != -1 else 0.0
            
            fc_max = parse_float(row[col_indices['fc_max']]) if col_indices['fc_max'] != -1 else 0.0
            fc_med = parse_float(row[col_indices['fc_med']]) if col_indices['fc_med'] != -1 else 0.0
            esforco = parse_float(row[col_indices['esforco']]) if col_indices['esforco'] != -1 else 0.0
            
            vel_max = parse_float(row[col_indices['vel_max']]) if col_indices['vel_max'] != -1 else 0.0
            vel_med = parse_float(row[col_indices['vel_med']]) if col_indices['vel_med'] != -1 else 0.0
            
            elev_ganho = parse_float(row[col_indices['elev_ganho']]) if col_indices['elev_ganho'] != -1 else 0.0
            elev_perda = parse_float(row[col_indices['elev_perda']]) if col_indices['elev_perda'] != -1 else 0.0
            elev_min = parse_float(row[col_indices['elev_min']]) if col_indices['elev_min'] != -1 else 0.0
            elev_max = parse_float(row[col_indices['elev_max']]) if col_indices['elev_max'] != -1 else 0.0
            
            calorias = parse_float(row[col_indices['calorias']]) if col_indices['calorias'] != -1 else 0.0
            
            raw_media = row[col_indices['midia']] if col_indices['midia'] != -1 else ""
            media_files = []
            if raw_media:
                parts = raw_media.split('|')
                for part in parts:
                    part_clean = part.strip()
                    if part_clean:
                        media_files.append(part_clean)
            
            iso_date, formatted_date = parse_portuguese_date(raw_date)
            
            pace_str = ""
            pace_seconds = 0
            if act_type.lower() in ['corrida', 'run'] and distance_km > 0 and tempo_mov > 0:
                total_minutes = (tempo_mov / 60.0)
                pace_decimal = total_minutes / distance_km
                p_min = int(pace_decimal)
                p_sec = int((pace_decimal - p_min) * 60)
                pace_str = f"{p_min}:{p_sec:02d} /km"
                pace_seconds = int(pace_decimal * 60)
            elif act_type.lower() in ['pedalada', 'ride', 'ciclismo'] and tempo_mov > 0 and distance_km > 0:
                km_h = distance_km / (tempo_mov / 3600.0)
                pace_str = f"{km_h:.1f} km/h"
                pace_seconds = int(3600 / km_h) if km_h > 0 else 0
                
            activities.append({
                'id': act_id,
                'raw_date': raw_date,
                'iso_date': iso_date,
                'formatted_date': formatted_date,
                'name': name,
                'type': act_type,
                'description': desc,
                'elapsed_time': tempo_total,
                'moving_time': tempo_mov,
                'distance': round(distance_km, 2),
                'max_hr': int(fc_max) if fc_max > 0 else None,
                'avg_hr': int(fc_med) if fc_med > 0 else None,
                'relative_effort': int(esforco) if esforco > 0 else None,
                'max_speed': round(vel_max * 3.6, 2) if vel_max > 0 else 0.0,
                'avg_speed': round(vel_med * 3.6, 2) if vel_med > 0 else 0.0,
                'elevation_gain': int(elev_ganho),
                'elevation_loss': int(elev_perda),
                'elevation_min': int(elev_min),
                'elevation_max': int(elev_max),
                'calories': int(calorias),
                'media': media_files,
                'pace_str': pace_str,
                'pace_seconds': pace_seconds
            })
            
    activities.sort(key=lambda x: x['iso_date'] if x['iso_date'] else "", reverse=True)
    
    # Processar a galeria de mídia a partir dos arquivos locais
    gallery = []
    destaques_dir = os.path.join('media', 'destaques')
    media_dir = 'media'
    
    # Capturas e fotos em destaque
    if os.path.exists(destaques_dir):
        for f in os.listdir(destaques_dir):
            if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')) and os.path.isfile(os.path.join(destaques_dir, f)):
                title = "Destaque"
                if "152638" in f or "152944" in f or "153053" in f or "153103" in f:
                    title = "Estatísticas de Evolução"
                elif "da6f3b45" in f or "76eb3bed" in f or "d301f7ac" in f:
                    title = "Live Run 10km"
                elif "9706ddb4" in f:
                    title = "Pódio GTRun"
                elif "f61bb2cb" in f:
                    title = "Treino de Foco"
                elif "2b1a56d1" in f:
                    title = "Meta Conquistada"
                gallery.append({
                    'path': f'media/destaques/{f}',
                    'category': 'destaque',
                    'title': title
                })
                
    # Fotos gerais de treinos
    if os.path.exists(media_dir):
        for f in os.listdir(media_dir):
            if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')) and os.path.isfile(os.path.join(media_dir, f)):
                title = "Treino Diário"
                if "79aa7506" in f:
                    title = "Corrida da Unimed 10km"
                elif "a4eeb7aa" in f or "b74e06b8" in f or "be49d187" in f or "1c008354" in f:
                    title = "Treino Progressivo"
                elif "fc8d2ae0" in f:
                    title = "Treino Matinal"
                gallery.append({
                    'path': f'media/{f}',
                    'category': 'treino',
                    'title': title
                })
    
    running_activities = [a for a in activities if a['type'].lower() in ['corrida', 'run']]
    cycling_activities = [a for a in activities if a['type'].lower() in ['pedalada', 'ride', 'ciclismo']]
    
    total_dist = sum(a['distance'] for a in activities)
    total_time = sum(a['moving_time'] for a in activities)
    total_elevation = sum(a['elevation_gain'] for a in activities)
    total_calories = sum(a['calories'] for a in activities)
    
    avg_run_distance = sum(a['distance'] for a in running_activities) / len(running_activities) if running_activities else 0
    avg_run_hr = sum(a['avg_hr'] for a in running_activities if a['avg_hr']) / len([a for a in running_activities if a['avg_hr']]) if any(a['avg_hr'] for a in running_activities) else 0
    
    stats = {
        'total_activities': len(activities),
        'total_distance_km': round(total_dist, 2),
        'total_time_hours': round(total_time / 3600.0, 1),
        'total_elevation_gain': total_elevation,
        'total_calories': total_calories,
        'run_count': len(running_activities),
        'cycle_count': len(cycling_activities),
        'avg_run_distance': round(avg_run_distance, 2),
        'avg_run_hr': int(avg_run_hr),
        'last_updated': datetime.now().strftime('%d/%m/%Y %H:%M')
    }
    
    output_data = {
        'stats': stats,
        'activities': activities,
        'gallery': gallery
    }
    
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, ensure_ascii=False, indent=2)
        
    print(f"Sucesso! {len(activities)} atividades e {len(gallery)} fotos processadas.")

if __name__ == '__main__':
    parse_activities()
