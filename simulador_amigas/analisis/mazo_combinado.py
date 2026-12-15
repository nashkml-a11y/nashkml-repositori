"""Combinaciones de ajuste de mazo por nº de jugadores (sobre la propuesta)."""
import dataclasses, sys
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.duplicado import medir

base = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
R = int(sys.argv[1]) if len(sys.argv) > 1 else 1500
A4 = {"contenedor": -2, "lluvia": -1}
B4 = {**A4, "vueltas": -1, "mensajera": -1}
A6 = {"contenedor": -2, "lluvia": -1}
B6 = {**A6, "horda": -1, "perro": -1, "mensajera": -1, "abuelo": +1}
PRUEBAS = [(4, "referencia", {}, None), (4, "sin Contenedor ni Lluvia", A4, None),
           (4, "+ sin Vueltas ni Mensajera", B4, None), (4, "B + 6 vuelos", B4, 6),
           (6, "referencia", {}, None), (6, "sin Contenedor ni Lluvia", A6, None),
           (6, "+ sin Horda/Perro/Mensajera, +1 Abuelo", B6, None), (6, "B + 5 vuelos", B6, 5)]
with Pool() as pool:
    for n, nombre, aj, vu in PRUEBAS:
        cfg = dataclasses.replace(base, ajuste_mazo={n: aj})
        if vu:
            cfg = cfg.variante(nombre, vuelos={n: vu})
        d = medir(cfg, E.Equilibrada, E.Novata, n, R, pool=pool)
        res = d["resumen"]; i, ic = d["indice"]
        print(f"{n} jug. · {nombre:42s} ({cfg.para(n).total_cartas} cartas): HABILIDAD {i*100:5.1f} % ± {ic*100:.1f}"
              f" | min {res['minutos'][0]:4.1f} | turnos muertos {res['muertos'][0]*100:4.1f} %"
              f" | quien cierra gana el vuelo {res['gana_vuelo_cerrador'][0]*100:3.0f} %"
              f" | remonta: buena {d['remonta_fuerte'][0]*100:4.1f} % vs novata {d['remonta_floja'][0]*100:4.1f} %", flush=True)
