"""Definición y ejecución en paralelo de los experimentos."""
import random
import time
from multiprocessing import Pool

from . import config, estrategias as E
from .metricas import Colector
from .motor import partida

BLOQUE = 250


RUTAS = {"v4.2": config.RAIZ / "config" / "v42.toml",
         "prop": config.RAIZ / "config" / "propuesta.toml"}


def variante_cfg(nombre, ruta=None):
    """Configuración de cada caso. `ruta` sustituye el fichero de la v4.2 (opción --config)."""
    if nombre == "prop":
        return config.cargar(RUTAS["prop"])
    base = config.cargar(ruta or RUTAS["v4.2"])
    if nombre == "v4.2":
        return base
    if nombre == "abuelos":   # 2 Palomas grises -> 2 Abuelos (sigue habiendo 71 cartas)
        return base.variante("2 grises → 2 Abuelos", mazo={"gris": -2, "abuelo": 2})
    if nombre == "6vuelos":   # con 2 jugadores, 6 vuelos en vez de 4
        return base.variante("2 jugadores, 6 vuelos", vuelos={2: 6})
    raise ValueError(nombre)


def asientos(tipo, n, semilla, indice):
    """Qué estrategia se sienta en cada asiento."""
    if tipo == "mezcla":
        rng = random.Random(semilla ^ 0x5EED)
        if n <= len(E.TODAS):
            cl = rng.sample(E.TODAS, n)
        else:
            cl = list(E.TODAS) + [rng.choice(E.TODAS) for _ in range(n - len(E.TODAS))]
            rng.shuffle(cl)
        return cl
    if tipo == "eq_vs_azar":
        return [E.Equilibrada if (i + indice) % 2 == 0 else E.Azar for i in range(n)]
    if tipo == "prev_vs_azar":
        from .previsora import Previsora
        return [Previsora if (i + indice) % 2 == 0 else E.Azar for i in range(n)]
    if tipo.startswith("iguales:"):
        return [E.POR_NOMBRE[tipo.split(":", 1)[1]]] * n
    raise ValueError(tipo)


def _bloque(args):
    variante, tipo, n, semilla0, inicio, fin, ruta_cfg = args
    cfg = variante_cfg(variante, ruta_cfg)
    from .previsora import Previsora
    Previsora.cfg = cfg
    col = Colector()
    for i in range(inicio, fin):
        s = semilla0 + i
        g = partida(cfg, asientos(tipo, n, s, i), s)
        col.anadir(g, cfg)
    return col


def ejecutar(variante, tipo, n, partidas, semilla0, pool, ruta_cfg=None):
    bloque = BLOQUE if tipo != "prev_vs_azar" else 10
    tareas = [(variante, tipo, n, semilla0, a, min(a + bloque, partidas), ruta_cfg)
              for a in range(0, partidas, bloque)]
    col = Colector()
    for c in pool.imap_unordered(_bloque, tareas):
        col.unir(c)
    return col


def plan(partidas, repartos=2000):
    """Lista de experimentos: (clave, variante, tipo, n, partidas).
    "prop" = propuesta (config/propuesta.toml); "v4.2" = manual (config/v42.toml)."""
    p = []
    por = max(1, partidas // len(E.TODAS))
    for var in ("prop", "v4.2"):
        for n in range(2, 7):
            p.append((f"{var}|mezcla|{n}", var, "mezcla", n, partidas))
            for e in E.TODAS:
                p.append((f"{var}|iguales:{e.nombre}|{n}", var, f"iguales:{e.nombre}", n, por))
            p.append((f"{var}|eq_vs_azar|{n}", var, "eq_vs_azar", n, partidas))
            p.append((f"{var}|duplicado|{n}", var, "duplicado", n, repartos))
    for n in range(2, 7):
        p.append((f"abuelos|mezcla|{n}", "abuelos", "mezcla", n, partidas))
    p.append(("6vuelos|mezcla|2", "6vuelos", "mezcla", 2, partidas))
    for e in E.TODAS:
        p.append((f"6vuelos|iguales:{e.nombre}|2", "6vuelos", f"iguales:{e.nombre}", 2, por))
    return p


def ejecutar_todo(partidas=10_000, semilla=20261213, procesos=None, ruta_cfg=None, avisar=print,
                  repartos=2000):
    from .duplicado import medir
    resultados = {}
    t0 = time.time()
    with Pool(procesos) as pool:
        for k, (clave, variante, tipo, n, np_) in enumerate(plan(partidas, repartos)):
            # semillas disjuntas por experimento
            s0 = semilla * 1000 + k * 10_000_000
            if tipo == "duplicado":
                # Formato duplicado: Equilibrada (buena) contra Novata, mismo reparto en cada asiento.
                d = medir(variante_cfg(variante, ruta_cfg), E.Equilibrada, E.Novata, n, np_,
                          semilla0=s0, pool=pool)
                resultados[clave] = {"resumen": d["resumen"], "semilla0": s0, "partidas": np_ * n,
                                     "repartos": np_, "variante": variante, "tipo": tipo, "n": n,
                                     "dup": {x: d[x] for x in ("indice", "victoria_fuerte", "tipos",
                                                               "remonta_fuerte", "remonta_floja")}}
                avisar(f"[{time.time() - t0:6.0f} s] {clave}: {np_} repartos × {n} asientos")
                continue
            col = ejecutar(variante, tipo, n, np_, s0, pool, ruta_cfg)
            resultados[clave] = {"resumen": col.resumen(), "semilla0": s0, "partidas": np_,
                                 "variante": variante, "tipo": tipo, "n": n}
            avisar(f"[{time.time() - t0:6.0f} s] {clave}: {np_} partidas")
    return resultados
