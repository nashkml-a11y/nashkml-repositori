"""Carga de configuración (mazo, jugadores, vuelos, cartas por mano)."""
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

from . import cartas as C

RAIZ = Path(__file__).resolve().parent.parent


@dataclass
class Config:
    mazo: dict
    cartas_por_mano: int = 5
    bonus_cierre: int = 2
    fichas_por_vuelo: int = 35
    vuelos: dict = field(default_factory=dict)  # n_jugadores -> vuelos
    segundos_por_turno: float = 10
    segundos_preparar_vuelo: float = 60
    nombre: str = "v4.2"

    @property
    def total_cartas(self):
        return sum(self.mazo.values())

    def lista_mazo(self):
        out = []
        for carta, n in self.mazo.items():
            out.extend([carta] * n)
        return out

    def num_vuelos(self, n):
        return self.vuelos[n]

    def variante(self, nombre, mazo=None, vuelos=None):
        m = dict(self.mazo)
        if mazo:
            for k, v in mazo.items():
                m[k] = m.get(k, 0) + v
        vu = dict(self.vuelos)
        if vuelos:
            vu.update(vuelos)
        return Config(m, self.cartas_por_mano, self.bonus_cierre, self.fichas_por_vuelo,
                      vu, self.segundos_por_turno, self.segundos_preparar_vuelo, nombre)


def cargar(ruta=None):
    ruta = Path(ruta) if ruta else RAIZ / "config" / "v42.toml"
    with open(ruta, "rb") as f:
        d = tomllib.load(f)
    mazo = {k: int(v) for k, v in d["mazo"].items()}
    desconocidas = set(mazo) - set(C.TODAS)
    if desconocidas:
        raise ValueError(f"Cartas desconocidas en la configuración: {desconocidas}")
    p = d.get("partida", {})
    t = d.get("tiempo", {})
    return Config(
        mazo=mazo,
        cartas_por_mano=p.get("cartas_por_mano", 5),
        bonus_cierre=p.get("bonus_cierre", 2),
        fichas_por_vuelo=p.get("fichas_por_vuelo", 35),
        vuelos={int(k): int(v) for k, v in d["vuelos"].items()},
        segundos_por_turno=t.get("segundos_por_turno", 10),
        segundos_preparar_vuelo=t.get("segundos_preparar_vuelo", 60),
    )
