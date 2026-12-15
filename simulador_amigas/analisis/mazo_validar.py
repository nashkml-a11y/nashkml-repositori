"""Validación con repartos nuevos (otras semillas) de los ajustes de mazo."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

base = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
B4 = {"contenedor": -2, "lluvia": -1, "vueltas": -1, "mensajera": -1}
B6 = {"contenedor": -2, "lluvia": -1, "horda": -1, "perro": -1, "mensajera": -1, "abuelo": +1}
C4 = {**B6, "vueltas": -1}
PRUEBAS = [(4, "referencia", {}, None), (4, "B4", B4, None), (4, "B6 en 4 jug.", B6, None),
           (4, "B6 + sin Vueltas", C4, None), (4, "B6 + sin Vueltas, 5 vuelos", C4, 5),
           (5, "referencia", {}, None), (5, "B6", B6, None), (5, "B6, 4 vuelos", B6, 4),
           (6, "referencia", {}, None), (6, "B6", B6, None), (6, "B6, 4 vuelos", B6, 4)]
with Pool() as pool:
    for n, nombre, aj, vu in PRUEBAS:
        cfg = dataclasses.replace(base, ajuste_mazo={n: aj})
        if vu:
            cfg = cfg.variante(nombre, vuelos={n: vu})
        d = medir(cfg, E.Equilibrada, E.Novata, n, 1500, semilla0=21_000_000, pool=pool)
        res = d["resumen"]; i, ic = d["indice"]
        print(f"{n} jug. · {nombre:28s} ({cfg.para(n).total_cartas} cartas, {cfg.num_vuelos(n)} vuelos): HABILIDAD {i*100:5.1f} % ± {ic*100:.1f}"
              f" | min {res['minutos'][0]:4.1f} | turnos muertos {res['muertos'][0]*100:4.1f} %"
              f" | remonta: buena {d['remonta_fuerte'][0]*100:4.1f} % vs novata {d['remonta_floja'][0]*100:4.1f} %", flush=True)
