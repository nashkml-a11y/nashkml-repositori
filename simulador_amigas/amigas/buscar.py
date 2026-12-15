"""Banco de pruebas de variantes: mide TODOS los umbrales de METRICAS.md para cada
combinación de cambios de reglas y dice cuáles siguen fallando.

Ninguna variante cambia las reglas base: son propuestas para que decida el autor.
"""
import dataclasses
import time
from multiprocessing import Pool

from . import cartas as C
from . import config, estrategias as E, experimentos as X, informe
from .metricas import Colector
from .motor import partida

MANO_VARIABLE = {2: 6, 3: 6, 4: 5, 5: 5, 6: 4}   # del borrador v3.1 ("mano inicial variable")

# Qué hace cada opción (para el informe)
DESCRIPCION = {
    "bonus": "bonus de cierre",
    "mano": "cartas por mano",
    "vuelos": "vuelos por número de jugadores",
    "abuelos": "2 Palomas grises → 2 Abuelos",
    "cagada_centro": "Cagada: si el elegido no tiene migas, coges 1 del centro",
    "blanca_total": "Paloma blanca: además, hasta tu próximo turno te protege como un Escondite (sin gastarlo)",
    "mensajera_ultima": "Mensajera como última carta: no hay intercambio (cierras tú)",
    "estatua_grises": "Estatua: hasta tu próximo turno nadie puede jugar Palomas grises (en vez de bloquear el centro)",
    "cable_palomas": "Cable: el elegido no puede jugar Palomas grises ni con miga",
    "inicio_ultimo": "Cada vuelo (desde el 2.º) lo empieza quien tiene menos migas en el nido",
    "estatua_palomas": "Estatua: hasta tu próximo turno nadie puede jugar Palomas grises ni con miga (en vez de bloquear el centro)",
    "centro_reparto": "Al cerrar, las migas del centro se reparten a partes iguales (el resto a la reserva)",
    "blanca_miga": "Paloma blanca: además, coges 1 miga del centro",
    "ultima_no_gris": "No puedes jugar una Paloma gris como última carta (no se cierra con una gris)",
}


def construir(base, spec):
    cfg = base
    if spec.get("abuelos"):
        cfg = cfg.variante(cfg.nombre, mazo={C.GRIS: -2, C.ABUELO: 2})
    if "vuelos" in spec:
        cfg = cfg.variante(cfg.nombre, vuelos=spec["vuelos"])
    cambios = {"nombre": spec["nombre"],
               "reglas": {k: True for k in DESCRIPCION if spec.get(k) is True and k != "abuelos"}}
    if "bonus" in spec:  # número o {n_jugadores: bonus}
        cambios["bonus_cierre"] = spec["bonus"]
    if "mano" in spec:
        cambios["cartas_por_mano"] = spec["mano"]
    return dataclasses.replace(cfg, **cambios)


def _bloque(args):
    spec, tipo, n, s0, a, b = args
    if "ruta" in spec:   # configuración completa desde un fichero (+ ajuste de mazo opcional)
        cfg = dataclasses.replace(config.cargar(spec["ruta"]), nombre=spec["nombre"])
        if "ajuste_mazo" in spec:
            cfg = dataclasses.replace(cfg, ajuste_mazo=spec["ajuste_mazo"])
        if "reglas" in spec:
            cfg = dataclasses.replace(cfg, reglas={**cfg.reglas, **spec["reglas"]})
    else:
        cfg = construir(config.cargar(), spec)
    col = Colector()
    for i in range(a, b):
        s = s0 + i
        col.anadir(partida(cfg, X.asientos(tipo, n, s, i), s, comprobar=False), cfg)
    return col


def evaluar(spec, partidas, pool, semilla=777):
    res = {}
    tipos = [("mezcla", partidas)] + [(f"iguales:{e.nombre}", max(1, partidas // 5)) for e in E.TODAS] \
        + [("eq_vs_azar", partidas)]
    for n in informe.NS:
        for k, (tipo, np_) in enumerate(tipos):
            s0 = semilla * 10_000_000 + n * 1_000_000 + k * 100_000
            col = Colector()
            for c in pool.imap_unordered(_bloque, [(spec, tipo, n, s0, a, min(a + 250, np_))
                                                   for a in range(0, np_, 250)]):
                col.unir(c)
            res[f"v4.2|{tipo}|{n}"] = {"resumen": col.resumen(), "partidas": np_}
    return res


def fallos(res):
    """Lista de (medida, [n...]) que superan el umbral."""
    out = []
    for f in informe.filas(res):
        if f.problema:
            out.append((f.nombre, [f"{n}: {f.valores[n]}" for n in informe.NS if f.marcas[n]]))
    sin, dif = informe.problemas_cartas(res)
    porc = {}
    for c, n, v in sin:
        porc.setdefault(f"Sin efecto > 50 %: {C.NOMBRE[c]}", []).append(f"{n}: {v * 100:.0f} %")
    for c, n, v in dif:
        porc.setdefault(f"Relación con ganar > 15 puntos: {C.NOMBRE[c]}", []).append(f"{n}: {v:.1f}")
    out += [(k, sorted(v)) for k, v in porc.items()]
    for a, d in informe.dominante(res).items():
        if d:
            out.append((f"{a} domina a todas", [str(n) for n in informe.NS]))
    return out


def resumen_corto(res):
    R = lambda n: res[f"v4.2|mezcla|{n}"]["resumen"]
    E_ = lambda n: res[f"v4.2|eq_vs_azar|{n}"]["resumen"]["pareja"][("Equilibrada", "Azar")][0]
    return {
        "Equilibrada gana a Azar": " / ".join(f"{E_(n) * 100:.0f}" for n in informe.NS),
        "Gana el vuelo quien cierra": " / ".join(f"{R(n)['gana_vuelo_cerrador'][0] * 100:.0f}" for n in informe.NS),
        "Minutos": " / ".join(f"{R(n)['minutos'][0]:.0f}" for n in informe.NS),
    }


def buscar(specs, partidas=2000, avisar=print):
    filas = []
    t0 = time.time()
    with Pool() as pool:
        for spec in specs:
            res = evaluar(spec, partidas, pool)
            fl = fallos(res)
            filas.append((spec, fl, resumen_corto(res), res))
            avisar(f"[{time.time() - t0:5.0f} s] {spec['nombre']}: {len(fl)} medidas fuera de umbral")
            for nombre, ns in fl:
                avisar(f"      - {nombre}: {' | '.join(ns)}")
    return filas
