"""Cuatro soluciones al abuso de pasar para llenar la mano, medidas contra la Acumuladora,
con el índice de habilidad (duplicado) y los minutos por partida."""
import dataclasses, random, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.motor import Juego, C
from amigas.duplicado import medir

prop = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
VARS = [
    ("propuesta actual (pasar = robar 2)", {}),
    ("1. límite de mano 8 para pasar", {"pasar_limite": 8}),
    ("2. pasar roba 1", {"pasar": 1}),
    ("3. no pasar dos turnos seguidos", {"pasar_no_seguido": True}),
    ("4a. cada carta por encima de la mano inicial resta 1 miga al cerrar", {"mano_penal": "exceso"}),
    ("4b. cada carta en la mano resta 1 miga al cerrar", {"mano_penal": "todas"}),
]

def acumuladora(K):
    class A(E.Equilibrada):
        nombre = f"Acumuladora{K}"
        def elegir(self, v, legales):
            pasar = [j for j in legales if j.carta == C.PASAR]
            if pasar and len(v.mano) < K:
                return pasar[0]
            return super().elegir(v, legales)
    return A

def una(args):
    reg, n, sem, K = args
    cfg = dataclasses.replace(prop, reglas={**prop.reglas, **reg})
    clases = [E.Equilibrada] * n
    clases[sem % n] = acumuladora(K)
    ests = [c(random.Random(sem * 1_000_003 + i)) for i, c in enumerate(clases)]
    g = Juego(cfg, ests, sem, comprobar=False); g.jugar_partida()
    return 1 / len(g.ganadores) if (sem % n) in g.ganadores else 0.0

if __name__ == "__main__":
    N, R = 2000, 1500
    with Pool() as pool:
        for nombre, reg in VARS:
            print(f"\n### {nombre}", flush=True)
            cfg = dataclasses.replace(prop, reglas={**prop.reglas, **reg})
            for n in range(2, 7):
                acu = []
                for K in (8, 12):
                    res = pool.map(una, [(reg, n, 7_000_000 + s, K) for s in range(N)])
                    acu.append(sum(res) / N)
                d = medir(cfg, E.Equilibrada, E.Novata, n, R, semilla0=91_000_000, pool=pool)
                i, ic = d["indice"]; m = d["resumen"]["minutos"]
                print(f"  {n} jug.: Acumuladora gana {acu[0]:.0%} (hasta 8) / {acu[1]:.0%} (hasta 12), igualado {1/n:.0%}"
                      f" | habilidad {i:.1%} ± {ic:.1%} | min {m[0]:.0f}", flush=True)
