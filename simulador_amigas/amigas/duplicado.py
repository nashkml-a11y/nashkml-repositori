"""Formato duplicado: ¿cuánto decide saber jugar y cuánto deciden las cartas?

Cada reparto (semilla) se juega N veces con las MISMAS cartas en el mismo orden
(el barajado no depende de cómo se juega). En cada repetición la jugadora fuerte
se sienta en un asiento distinto y el resto son flojas.

- Si el resultado lo decidieran solo las cartas, ganaría siempre el mismo asiento:
  la fuerte ganaría 1 de N repeticiones (1/N).
- Si lo decidiera solo el juego, la fuerte ganaría las N.

Índice de habilidad = (victorias de la fuerte − 1/N) / (1 − 1/N):
0 % = todo cartas, 100 % = todo juego. El objetivo pedido es ~50 %.
"""
from multiprocessing import Pool

from .metricas import Colector, media_ic
from .motor import partida


def _bloque(args):
    cfg, fuerte, floja, n, semillas = args
    col = Colector()
    k_por_reparto = []         # victorias de la fuerte en las N repeticiones / N
    remonta_fuerte, remonta_floja = [], []
    for s in semillas:
        k = 0.0
        for r in range(n):
            asientos = [floja] * n
            asientos[r] = fuerte
            g = partida(cfg, asientos, s, comprobar=False)
            col.anadir(g, cfg)
            cuota = [0.0] * n
            for j in g.ganadores:
                cuota[j] = 1.0 / len(g.ganadores)
            k += cuota[r]
            mid = g.r.nidos_mitad
            if g.vuelos > 1 and min(mid) < max(mid):
                for j in range(n):
                    if mid[j] == min(mid) and mid.count(min(mid)) == 1:
                        (remonta_fuerte if j == r else remonta_floja).append(cuota[j])
        k_por_reparto.append(k / n)
    return col, k_por_reparto, remonta_fuerte, remonta_floja


def medir(cfg, fuerte, floja, n, repartos, semilla0=8_000_000, pool=None, trozo=50):
    tareas = [(cfg, fuerte, floja, n, range(semilla0 + a, semilla0 + min(a + trozo, repartos)))
              for a in range(0, repartos, trozo)]
    col = Colector()
    ks, rf, rl = [], [], []
    for c, k, a, b in (pool.imap_unordered(_bloque, tareas) if pool else map(_bloque, tareas)):
        col.unir(c)
        ks += k
        rf += a
        rl += b
    m, ic, _ = media_ic(ks)
    base = 1 / n
    indice = ((m - base) / (1 - base), ic / (1 - base))
    # Con 2 jugadores, reparto por tipo de resultado
    tipos = None
    if n == 2:
        tipos = {"lo decide el juego (gana la fuerte en los 2 asientos)": sum(1 for k in ks if k == 1) / len(ks),
                 "lo deciden las cartas (gana el mismo asiento las 2 veces)": sum(1 for k in ks if k == 0.5) / len(ks),
                 "gana la floja en los 2 asientos": sum(1 for k in ks if k == 0) / len(ks)}
    return {"indice": indice, "victoria_fuerte": (m, ic), "tipos": tipos,
            "remonta_fuerte": media_ic(rf), "remonta_floja": media_ic(rl),
            "resumen": col.resumen()}
