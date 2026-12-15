"""Habilidad con 4 y 6 jugadores según el número de vuelos (propuesta + pasar 2 + penal 2)."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

prop = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
base = dataclasses.replace(prop, reglas={**prop.reglas, "pasar": 2, "cierre_penal": 2})
R = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
with Pool() as pool:
    for n, vs in ((4, (4, 6, 8)), (6, (3, 5, 6))):
        for v in vs:
            cfg = base.variante(f"{v} vuelos", vuelos={n: v})
            d = medir(cfg, E.Equilibrada, E.Novata, n, R, pool=pool)
            i, ic = d["indice"]
            print(f"{n} jug. · {v} vuelos: HABILIDAD {i*100:5.1f} % ± {ic*100:.1f} | min {d['resumen']['minutos'][0]:4.1f}", flush=True)
