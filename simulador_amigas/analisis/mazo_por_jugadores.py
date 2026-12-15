"""¿Qué cartas suben o bajan la habilidad con 4 y 6 jugadores?
Quita todas las copias de un tipo, o añade una, sobre propuesta + pasar 2 + penal 2.
Uso: python3 analisis/mazo_por_jugadores.py [repartos]"""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

base = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
R = int(sys.argv[1]) if len(sys.argv) > 1 else 800
tipos = [c for c in base.mazo if c not in ("gris", "miga")]
with Pool() as pool:
    for n in (4, 6):
        ref = medir(base, E.Equilibrada, E.Novata, n, R, pool=pool)
        r0 = ref["indice"][0]
        print(f"\n### {n} jugadores · referencia {r0*100:.1f} % ± {ref['indice'][1]*100:.1f} · min {ref['resumen']['minutos'][0]:.1f}", flush=True)
        for c in tipos:
            fila = [f"{c:11s}"]
            for d in (-base.mazo[c], +1):
                cfg = base.variante(f"{c}{d:+d}", mazo={c: d})
                m = medir(cfg, E.Equilibrada, E.Novata, n, R, pool=pool)
                fila.append(f"{'quitar' if d < 0 else '+1':6s} {(m['indice'][0]-r0)*100:+5.1f}")
            print("  " + " | ".join(fila), flush=True)
