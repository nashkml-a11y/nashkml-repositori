"""Previsora: estrategia de diagnóstico (no es una de las cinco pedidas).

Antes de cada jugada simula el resto del vuelo varias veces. En cada simulación
reparte al azar las cartas que no ve (respetando lo que sabe por Palomas dando
vueltas, Mensajera o Bandada), juega la jugada candidata y deja que el resto lo
jueguen estrategias Equilibradas. Elige la jugada con mejor resultado medio
(sus migas menos las del mejor rival).

Solo usa la Vista: no hace trampas. Sirve para estimar cuánto puede pesar la
habilidad: si ni jugando así se gana mucho más que Azar, el resultado depende
sobre todo de la suerte.
"""
import random
from collections import Counter

from . import cartas as C
from . import estrategias as E
from .motor import Activo, Juego


class _Primera(E.Equilibrada):
    def __init__(self, rng, jugada):
        super().__init__(rng)
        self.primera = jugada

    def elegir(self, v, legales):
        if self.primera is not None:
            j, self.primera = self.primera, None
            return j
        return super().elegir(v, legales)


class Previsora(E.Equilibrada):
    nombre = "Previsora"
    simulaciones = 8
    cfg = None  # se asigna al crear

    def elegir(self, v, legales):
        if len(legales) == 1:
            return legales[0]
        # primero descarta jugadas equivalentes (misma carta sin objetivo)
        mejor, mejor_v = None, None
        for jug in legales:
            total = 0.0
            for k in range(self.simulaciones):
                total += self._simular(v, jug, k)
            if mejor_v is None or total > mejor_v:
                mejor, mejor_v = jug, total
        return mejor

    def _simular(self, v, jug, k):
        cfg = self.cfg
        rng = random.Random(self.rng.random())
        n = v.n
        ests = [E.Equilibrada(random.Random(rng.random())) for _ in range(n)]
        ests[v.yo] = _Primera(random.Random(rng.random()), jug)
        g = Juego(cfg, ests, rng.randrange(1 << 30), comprobar=False)
        g.preparar_vuelo()
        g.vuelo = v.vuelo
        # --- reconstruir lo que se ve ---
        en_juego = []
        activos = []
        if v.estatua is not None:
            activos.append(Activo(C.ESTATUA, v.estatua)); en_juego.append(C.ESTATUA)
        for d in v.blanca:
            activos.append(Activo(C.BLANCA, d)); en_juego.append(C.BLANCA)
        for o in v.cable:
            activos.append(Activo(C.CABLE, (o - 1) % n, o)); en_juego.append(C.CABLE)
        vistas = Counter(v.mano) + v.descarte + Counter(en_juego)
        ocultas = Counter(cfg.para(n).mazo) - vistas
        manos = [None] * n
        manos[v.yo] = list(v.mano)
        for j in range(n):
            if j == v.yo:
                continue
            conocidas = v.conocidos.get(j, Counter()) & ocultas
            ocultas -= conocidas
            manos[j] = list(conocidas.elements())
        bolsa = list(ocultas.elements())
        rng.shuffle(bolsa)
        for j in range(n):
            if j != v.yo:
                while len(manos[j]) < v.tamanos[j]:
                    manos[j].append(bolsa.pop())
        g.manos = manos
        g.mazo = bolsa
        g.descarte = list(v.descarte.elements())
        g._descarte_cnt = Counter(v.descarte)
        g.en_juego, g.activos = en_juego, activos
        g.migas["centro"] = v.centro
        for j in range(n):
            g.migas[("zona", j)] = v.zonas[j]
            g.migas[("nido", j)] = v.nidos[j]
        g.migas["reserva"] = g.total_fichas - v.centro - sum(v.zonas) - sum(v.nidos)
        g.activo = v.yo
        g.inicio_vuelo = v.inicio
        g.turno_vuelo = v.turno_vuelo
        # --- jugar hasta el final del vuelo ---
        for _ in range(500):
            if g.turno():
                break
        nid = [g.nido(j) for j in range(n)]
        return nid[v.yo] - max(nid[j] for j in range(n) if j != v.yo)
