"""¿Cuánto decide saber jugar? Formato duplicado: Equilibrada (estratégica) contra Novata.
Uso: python3 analisis/habilidad.py [repartos]"""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

base = config.cargar()
prop = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")

def con(cfg, nombre, **reglas):
    return dataclasses.replace(cfg, nombre=nombre, reglas={**cfg.reglas, **reglas})

VARS = [con(base, "v4.2"),
        con(prop, "propuesta + pasar robando 2", pasar=2),
        con(prop, "propuesta + pasar 2 + cerrar sin ir primero: -2", pasar=2, cierre_penal=2),
        con(prop, "propuesta + pasar 2 + cerrar sin ir primero: -4", pasar=2, cierre_penal=4),
        con(prop, "propuesta + pasar 2 + -2 + sin bonus si te vacían", pasar=2, cierre_penal=2, cierre_ajeno_sin_bonus=True),
        con(prop, "propuesta + pasar 2 + -4 + sin bonus si te vacían", pasar=2, cierre_penal=4, cierre_ajeno_sin_bonus=True)]
SOLO = sys.argv[2].split(",") if len(sys.argv) > 2 else None
if SOLO:
    VARS = [VARS[int(i)] for i in SOLO]
R = int(sys.argv[1]) if len(sys.argv) > 1 else 1500
with Pool() as pool:
    for cfg in VARS:
        print(f"\n### {cfg.nombre}", flush=True)
        for n in (2, 4, 6):
            d = medir(cfg, E.Equilibrada, E.Novata, n, R, pool=pool)
            res = d["resumen"]
            i, ic = d["indice"]
            print(f"  {n} jug.: HABILIDAD {i*100:5.1f} % ± {ic*100:.1f} | gana la buena {d['victoria_fuerte'][0]*100:4.1f} % (azar puro {100/n:.0f} %)"
                  f" | remonta yendo última: buena {d['remonta_fuerte'][0]*100:4.1f} % vs novata {d['remonta_floja'][0]*100:4.1f} %"
                  f" | quien cierra gana el vuelo {res['gana_vuelo_cerrador'][0]*100:3.0f} % | turnos muertos {res['muertos'][0]*100:4.1f} %"
                  f" | min {res['minutos'][0]:4.1f} | pases/partida {res['raros'].get('pases',0)/res['partidas']:.1f}"
                  f" | cierra yendo por detrás {res['raros'].get('cierra_yendo_por_detras',0)/max(1,res['raros'].get('ultima_carta_obligada',0)+res['raros'].get('ultima_carta_elegida',0))*100:3.0f} %", flush=True)
            if d["tipos"]:
                print("        " + " · ".join(f"{k}: {v*100:.0f} %" for k, v in d["tipos"].items()), flush=True)
