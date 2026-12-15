"""Las migas pasan al nido cada K vuelos (y el centro se queda, opcional). Sobre la propuesta."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E, experimentos as X
from amigas.duplicado import medir
from amigas.motor import partida

prop = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
con = lambda **r: dataclasses.replace(prop, reglas={**prop.reglas, **r})
VARS = [("propuesta (al nido cada vuelo)", prop),
        ("A: al nido cada 2 vuelos", con(banca_cada=2)),
        ("A: al nido cada 3 vuelos", con(banca_cada=3)),
        ("B: cada 2 vuelos + el centro se queda", con(banca_cada=2, centro_persiste=True)),
        ("B: cada 3 vuelos + el centro se queda", con(banca_cada=3, centro_persiste=True))]

def bloque(a):
    cfg, n, s0 = a
    botin, nadie, vuelos = [], 0, 0
    for s in range(s0, s0 + 250):
        g = partida(cfg, X.asientos("mezcla", n, s, s), s, comprobar=False)
        # botín: lo que el mejor pasa al nido en cada momento de pasar al nido
        nid = [[0] * n] + g.r.nidos_tras_vuelo
        k = cfg.reglas.get("banca_cada", 1)
        hitos = [v for v in range(g.vuelos) if v == g.vuelos - 1 or (v + 1) % k == 0]
        prev = [0] * n
        for v in hitos:
            botin.append(max(nid[v + 1][j] - prev[j] for j in range(n)))
            prev = nid[v + 1]
        for gan in g.r.ganancia:
            vuelos += 1
            nadie += max(gan) <= 0
    return botin, nadie, vuelos

with Pool() as pool:
    for nombre, cfg in VARS:
        print(f"\n### {nombre}", flush=True)
        for n in (2, 3, 4, 6):
            d = medir(cfg, E.Equilibrada, E.Novata, n, 1200, semilla0=66_000_000, pool=pool)
            r = d["resumen"]; i, ic = d["indice"]
            B, N, V = [], 0, 0
            for b, nn, vv in pool.map(bloque, [(cfg, n, 77_000_000 + n * 100_000 + j * 250) for j in range(8)]):
                B += b; N += nn; V += vv
            B.sort()
            print(f"  {n} jug.: HABILIDAD {i*100:5.1f} % ± {ic*100:.1f} | min {r['minutos'][0]:4.1f}"
                  f" | botín del mejor al pasar al nido: media {sum(B)/len(B):4.1f}, P90 {B[int(.9*len(B))]}, máx {B[-1]}"
                  f" | vuelos en que nadie gana nada {N/V*100:4.1f} %"
                  f" | decidida antes del último vuelo {r['decidida'][0]*100:4.1f} %"
                  f" | remonta buena {d['remonta_fuerte'][0]*100:4.1f} % / novata {d['remonta_floja'][0]*100:4.1f} %", flush=True)
