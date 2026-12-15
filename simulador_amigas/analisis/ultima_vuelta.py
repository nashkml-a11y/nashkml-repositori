"""Fin del vuelo al agotar el mazo (una vuelta más) y pasar al nido a mitad y al final."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir
from amigas.buscar import buscar

RUTA = Path(__file__).resolve().parent.parent / "config" / "propuesta.toml"
prop = config.cargar(RUTA)
U = {"mazo_ultima_vuelta": True}
UA = {**U, "banca_cada": "mitad"}
VARS = [("propuesta", {}), ("+ última vuelta al agotar el mazo", U), ("+ última vuelta + al nido a mitad y al final", UA)]
with Pool() as pool:
    for nombre, reg in VARS:
        cfg = dataclasses.replace(prop, reglas={**prop.reglas, **reg})
        print(f"\n### {nombre}", flush=True)
        for n in range(2, 7):
            d = medir(cfg, E.Equilibrada, E.Novata, n, 1500, semilla0=88_000_000, pool=pool)
            r = d["resumen"]; i, ic = d["indice"]; tv = r["turnos_vuelo"]
            print(f"  {n} jug.: HABILIDAD {i*100:5.1f} % ± {ic*100:.1f} | min {r['minutos'][0]:4.1f}"
                  f" | vueltas por vuelo: media {tv[0]/n:4.1f}, P95 {tv[5]/n:4.1f}, máx {tv[6]/n:4.1f}"
                  f" | vuelos acabados por el mazo {r['raros'].get('fin_por_mazo', 0)/len(r['turnos_vuelo_lista']) if 'turnos_vuelo_lista' in r else r['raros'].get('fin_por_mazo', 0)}"
                  f" | remonta buena {d['remonta_fuerte'][0]*100:4.1f} % / novata {d['remonta_floja'][0]*100:4.1f} %", flush=True)
print("\n### Umbrales (2.000 partidas por caso, estrategias mezcladas)", flush=True)
buscar([{"nombre": nombre, "ruta": str(RUTA), "reglas": reg} for nombre, reg in VARS], partidas=2000)
