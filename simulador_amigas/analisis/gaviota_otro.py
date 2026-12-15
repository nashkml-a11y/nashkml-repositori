"""Gaviota contra otro jugador frente a la Gaviota del manual (sobre la propuesta y sobre la v4.2)."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

RAIZ = Path(__file__).resolve().parent.parent
prop = config.cargar(RAIZ / "config" / "propuesta.toml")
v42 = config.cargar(RAIZ / "config" / "v42.toml")
con = lambda c: dataclasses.replace(c, reglas={**c.reglas, "gaviota_otro": True})
with Pool() as pool:
    for nombre, cfg in (("propuesta", prop), ("propuesta + Gaviota contra otro", con(prop)),
                        ("v4.2", v42), ("v4.2 + Gaviota contra otro", con(v42))):
        print(f"\n### {nombre}", flush=True)
        for n in range(2, 7):
            d = medir(cfg, E.Equilibrada, E.Novata, n, 1500, semilla0=55_000_000, pool=pool)
            r = d["resumen"]; i, ic = d["indice"]
            g = r["cartas"].get("gaviota", {})
            print(f"  {n} jug.: HABILIDAD {i*100:5.1f} % ± {ic*100:.1f} | min {r['minutos'][0]:4.1f}"
                  f" | Gaviota sin efecto {g.get('sin_efecto', float('nan'))*100:4.1f} %"
                  f" | remonta buena {d['remonta_fuerte'][0]*100:4.1f} % / novata {d['remonta_floja'][0]*100:4.1f} %", flush=True)
