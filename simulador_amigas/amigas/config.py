"""Carga de configuración (mazo, jugadores, vuelos, cartas por mano)."""
import tomllib
import dataclasses
from dataclasses import dataclass, field
from pathlib import Path

from . import cartas as C

RAIZ = Path(__file__).resolve().parent.parent


@dataclass
class Config:
    mazo: dict
    cartas_por_mano: object = 5   # número, o {n_jugadores: cartas}
    bonus_cierre: object = 2      # número, o {n_jugadores: bonus}
    fichas_por_vuelo: int = 35
    vuelos: dict = field(default_factory=dict)  # n_jugadores -> vuelos
    segundos_por_turno: float = 10
    segundos_preparar_vuelo: float = 60
    nombre: str = "v4.2"
    reglas: dict = field(default_factory=dict)  # variantes de reglas (todas apagadas en v4.2)
    ajuste_mazo: dict = field(default_factory=dict)  # {n_jugadores: {carta: +/-copias}}

    def para(self, n):
        """La configuración con el mazo ajustado a n jugadores (sin ajuste: la misma)."""
        aj = self.ajuste_mazo.get(n)
        if not aj:
            return self
        m = dict(self.mazo)
        for k, v in aj.items():
            m[k] = m.get(k, 0) + v
            if m[k] < 0:
                raise ValueError(f"Ajuste de mazo imposible: {k} quedaría en {m[k]}")
        return dataclasses.replace(self, mazo=m, ajuste_mazo={})

    def mano(self, n):
        c = self.cartas_por_mano
        return c[n] if isinstance(c, dict) else c

    def bonus(self, n):
        b = self.bonus_cierre
        return b[n] if isinstance(b, dict) else b

    def regla(self, nombre):
        return bool(self.reglas.get(nombre, False))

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
                      vu, self.segundos_por_turno, self.segundos_preparar_vuelo, nombre,
                      dict(self.reglas), dict(self.ajuste_mazo))


def cargar(ruta=None):
    ruta = Path(ruta) if ruta else RAIZ / "config" / "v42.toml"
    with open(ruta, "rb") as f:
        d = tomllib.load(f)
    mazo = {k: int(v) for k, v in d["mazo"].items()}
    desconocidas = set(mazo) - set(C.TODAS)
    if desconocidas:
        raise ValueError(f"Cartas desconocidas en la configuración: {desconocidas}")
    p = d.get("partida", {})
    mano = p.get("cartas_por_mano", 5)
    if isinstance(mano, dict):
        mano = {int(k): int(v) for k, v in mano.items()}
    bonus = p.get("bonus_cierre", 2)
    if isinstance(bonus, dict):
        bonus = {int(k): int(v) for k, v in bonus.items()}
    t = d.get("tiempo", {})
    return Config(
        mazo=mazo,
        cartas_por_mano=mano,
        bonus_cierre=bonus,
        fichas_por_vuelo=p.get("fichas_por_vuelo", 35),
        vuelos={int(k): int(v) for k, v in d["vuelos"].items()},
        segundos_por_turno=t.get("segundos_por_turno", 10),
        segundos_preparar_vuelo=t.get("segundos_preparar_vuelo", 60),
        reglas=dict(d.get("reglas", {})),
        nombre=d.get("nombre", "v4.2"),
        ajuste_mazo={int(n): {k: int(v) for k, v in aj.items()}
                     for n, aj in d.get("ajuste_mazo", {}).items()},
    )
