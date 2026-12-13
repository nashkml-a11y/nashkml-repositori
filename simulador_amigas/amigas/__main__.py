"""Uso:
  python3 -m amigas todo [--partidas 10000] [--semilla 20261213]
      Pruebas + todas las simulaciones + INFORME.md (un solo comando).
  python3 -m amigas informe
      Rehace INFORME.md con los resultados ya guardados.
  python3 -m amigas partida --semilla 7 --estrategias Equilibrada,Azar,Agresiva [--variante v4.2]
      Registro legible, turno a turno, de una partida.
  python3 -m amigas repetir --experimento "v4.2|mezcla|4" --indice 17
      Repite y muestra la partida n.º 17 de un experimento del informe.
"""
import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

from . import config, estrategias as E, experimentos as X, informe
from .motor import partida

RAIZ = Path(__file__).resolve().parent.parent


def cmd_todo(a):
    print("== Pruebas ==")
    r = subprocess.run([sys.executable, "-m", "pytest", "-q", str(RAIZ / "tests")], cwd=RAIZ)
    if r.returncode != 0:
        print("Las pruebas fallan: no se simula.")
        return r.returncode
    print("== Simulaciones ==")
    t0 = time.time()
    res = X.ejecutar_todo(a.partidas, a.semilla, a.procesos, a.config)
    seg = time.time() - t0
    (RAIZ / "resultados").mkdir(exist_ok=True)
    def limpio(o):
        if isinstance(o, dict):
            return {(" vs ".join(k) if isinstance(k, tuple) else k): limpio(v) for k, v in o.items()}
        if isinstance(o, (list, tuple)):
            return [limpio(x) for x in o]
        return o
    datos = limpio(res)
    datos["_meta"] = {"semilla": a.semilla, "partidas": a.partidas, "segundos": seg}
    with open(RAIZ / "resultados" / "resultados.json", "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, default=lambda o: list(o) if isinstance(o, tuple) else str(o),
                  indent=1)
    interp = RAIZ / "INTERPRETACION.md"
    texto = interp.read_text(encoding="utf-8") if interp.exists() else None
    informe.generar(res, {"semilla": a.semilla, "partidas": a.partidas, "segundos": seg},
                    RAIZ / "INFORME.md", texto)
    print(f"INFORME.md escrito ({seg:.0f} s).")
    return 0


def cmd_informe(a):
    """Rehace INFORME.md con los resultados guardados (p. ej. tras editar INTERPRETACION.md)."""
    with open(RAIZ / "resultados" / "resultados.json", encoding="utf-8") as f:
        datos = json.load(f)
    meta = datos.pop("_meta")
    for v in datos.values():
        r = v["resumen"]
        r["pareja"] = {tuple(k.split(" vs ")): t for k, t in r["pareja"].items()}
    interp = RAIZ / "INTERPRETACION.md"
    texto = interp.read_text(encoding="utf-8") if interp.exists() else None
    informe.generar(datos, meta, RAIZ / "INFORME.md", texto)
    print("INFORME.md rehecho con resultados/resultados.json")


def mostrar(cfg, clases, semilla):
    g = partida(cfg, clases, semilla, registro_texto=True)
    print(f"# Partida · semilla {semilla} · {cfg.nombre} · "
          + ", ".join(f"J{i + 1}={c.nombre}" for i, c in enumerate(clases)))
    print("\n".join(g.texto))


def cmd_partida(a):
    cfg = X.variante_cfg(config.cargar(a.config), a.variante)
    clases = [E.POR_NOMBRE[x.strip()] for x in a.estrategias.split(",")]
    mostrar(cfg, clases, a.semilla)


def cmd_repetir(a):
    plan = X.plan(1)
    claves = [p[0] for p in plan]
    k = claves.index(a.experimento)
    _, variante, tipo, n, _ = plan[k]
    s0 = a.semilla * 1000 + k * 10_000_000
    s = s0 + a.indice
    cfg = X.variante_cfg(config.cargar(a.config), variante)
    mostrar(cfg, X.asientos(tipo, n, s, a.indice), s)


def main():
    p = argparse.ArgumentParser(prog="amigas")
    sub = p.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("todo")
    t.add_argument("--partidas", type=int, default=10_000)
    t.add_argument("--semilla", type=int, default=20261213)
    t.add_argument("--procesos", type=int, default=None)
    t.add_argument("--config", default=None)
    q = sub.add_parser("partida")
    q.add_argument("--semilla", type=int, required=True)
    q.add_argument("--estrategias", required=True)
    q.add_argument("--variante", default="v4.2", choices=["v4.2", "abuelos", "6vuelos"])
    q.add_argument("--config", default=None)
    r = sub.add_parser("repetir")
    r.add_argument("--experimento", required=True)
    r.add_argument("--indice", type=int, required=True)
    r.add_argument("--semilla", type=int, default=20261213)
    r.add_argument("--config", default=None)
    sub.add_parser("informe")
    a = p.parse_args()
    return {"todo": cmd_todo, "informe": cmd_informe, "partida": cmd_partida, "repetir": cmd_repetir}[a.cmd](a) or 0


if __name__ == "__main__":
    sys.exit(main())
