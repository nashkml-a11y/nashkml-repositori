"""Ronda 2 de ajuste de mazo para 4-6 jugadores, sobre la propuesta con el mazo reducido.
Para cada tipo: quitar 1 copia y añadir 1 (grises y con miga: ±2). Mismos repartos (pareado).
Uso: python3 analisis/mazo_ronda2.py [repartos]"""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

base = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
R = int(sys.argv[1]) if len(sys.argv) > 1 else 800

def con(n, extra):
    aj = dict(base.ajuste_mazo[n])
    for k, v in extra.items():
        aj[k] = aj.get(k, 0) + v
    return dataclasses.replace(base, ajuste_mazo={**base.ajuste_mazo, n: aj})

with Pool() as pool:
    for n in (4, 6):
        ref = medir(base, E.Equilibrada, E.Novata, n, R, pool=pool)
        r0 = ref["indice"][0]
        print(f"\n### {n} jugadores · referencia (mazo reducido) {r0*100:.1f} % ± {ref['indice'][1]*100:.1f}"
              f" · min {ref['resumen']['minutos'][0]:.1f}", flush=True)
        m = base.para(n).mazo
        for c in m:
            paso = 2 if c in ("gris", "miga") else 1
            fila = [f"{c:11s} ({m[c]:2d})"]
            for d in (-paso, +paso):
                if m[c] + d < 0:
                    fila.append(" " * 20); continue
                x = medir(con(n, {c: d}), E.Equilibrada, E.Novata, n, R, pool=pool)
                fila.append(f"{d:+d}: {(x['indice'][0]-r0)*100:+5.1f} ({x['resumen']['minutos'][0]:4.1f} min)")
            print("  " + " | ".join(fila), flush=True)
