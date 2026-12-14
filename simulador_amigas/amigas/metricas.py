"""Recogida y resumen de métricas. Todo lo que sale de aquí es MEDIDO."""
import math
from collections import Counter, defaultdict


def media_ic(xs):
    """Media e intervalo de confianza al 95 % (aprox. normal)."""
    n = len(xs)
    if n == 0:
        return (float("nan"), float("nan"), 0)
    m = sum(xs) / n
    if n < 2:
        return (m, float("nan"), n)
    var = sum((x - m) ** 2 for x in xs) / (n - 1)
    return (m, 1.96 * math.sqrt(var / n), n)


def percentil(xs, q):
    if not xs:
        return float("nan")
    s = sorted(xs)
    k = (len(s) - 1) * q
    f = math.floor(k)
    c = min(f + 1, len(s) - 1)
    return s[f] + (s[c] - s[f]) * (k - f)


def clave_rango(nidos, cartas, j):
    return (nidos[j], -cartas[j])


class Colector:
    def __init__(self):
        # por partida
        self.turnos = []
        self.minutos = []
        self.frac_muertos = []
        self.frac_una = []
        self.frac_un_tipo = []
        self.frac_gris = []
        self.cambios_lider = []
        self.gana_inicio_partida = []
        self.n_jug = []
        self.margen = []
        self.remontada = []
        self.ventaja_penultimo = []
        self.lider_penultimo_gana = []
        self.sin_centro = []
        # por vuelo
        self.turnos_vuelo = []
        self.bloqueo = []
        self.mazo_agotado = []
        self.racha4 = []
        self.cierre_sin_robar = []
        self.gana_vuelo_inicio = []
        self.gana_vuelo_cerrador = []
        self.peso_bonus = []        # bonus / migas repartidas (vuelos con cierre y >0 migas)
        self.una_carta = []         # una carta dio > 50 % de las migas del vuelo
        self.ganancia_jugador = []  # migas de cada jugador en cada vuelo
        self.patrones = Counter()
        # cartas
        self.jugadas = Counter()
        self.sin_efecto = Counter()
        self.jugadas_int = Counter()      # sin contar a Azar (jugadas con intención)
        self.sin_efecto_int = Counter()
        self.carta_ganar = defaultdict(list)   # carta -> cuota de victoria de quien la jugó
        self.cuota_base = []
        # estrategias
        self.est_cuota = defaultdict(list)       # nombre -> cuota de victoria por asiento
        self.pareja = defaultdict(list)          # (a, b) -> resultado de a contra b (1, .5, 0)
        self.raros = Counter()
        self.cobertura = Counter()

    def unir(self, otro):
        for k, v in self.__dict__.items():
            o = getattr(otro, k)
            if isinstance(v, Counter):
                v.update(o)
            elif isinstance(v, defaultdict):
                for kk, vv in o.items():
                    v[kk].extend(vv)
            elif isinstance(v, list):
                v.extend(o)
        return self

    def anadir(self, g, cfg):
        r = g.r
        n = g.n
        V = g.vuelos
        nombres = [e.nombre for e in g.est]
        cuota = [0.0] * n
        for j in g.ganadores:
            cuota[j] = 1.0 / len(g.ganadores)
        nidos = [g.nido(j) for j in range(n)]
        cartas = g.cartas_final

        self.n_jug.append(n)
        self.turnos.append(r.turnos)
        self.minutos.append((r.turnos * cfg.segundos_por_turno
                             + V * cfg.segundos_preparar_vuelo) / 60)
        self.frac_muertos.append(r.turnos_muertos / r.turnos)
        self.frac_una.append(r.turnos_una / r.turnos)
        self.frac_un_tipo.append(r.turnos_un_tipo / r.turnos)
        self.frac_gris.append(r.turnos_gris / r.turnos)
        self.cambios_lider.append(r.cambios_lider)
        self.gana_inicio_partida.append(cuota[r.inicio[0]])
        orden = sorted(nidos, reverse=True)
        self.margen.append(orden[0] - orden[1])
        self.sin_centro.append(0 if any(r.centro_cogido_vuelo) else 1)

        # remontada: el ganador (único) iba último (estricto) a mitad de partida
        mitad = max(1, V // 2)
        nm = r.nidos_tras_vuelo[mitad - 1]
        if len(g.ganadores) == 1 and V > 1:
            w = g.ganadores[0]
            self.remontada.append(1 if nm[w] == min(nm) and min(nm) < max(nm) else 0)
        if V >= 2:
            np_ = r.nidos_tras_vuelo[V - 2]
            o = sorted(np_, reverse=True)
            self.ventaja_penultimo.append(o[0] - o[1])
            lideres = [j for j in range(n) if np_[j] == o[0]]
            if len(lideres) == 1:
                self.lider_penultimo_gana.append(cuota[lideres[0]])

        for v in range(V):
            self.turnos_vuelo.append(r.turnos_vuelo[v])
            self.bloqueo.append(1 if r.causa[v] == "bloqueo" else 0)
            self.mazo_agotado.append(1 if r.mazo_agotado[v] else 0)
            self.racha4.append(1 if r.racha_max[v] >= 4 else 0)
            gan = r.ganancia[v]
            self.ganancia_jugador.extend(gan)
            m = max(gan)
            top = [j for j in range(n) if gan[j] == m]
            cuota_v = [(1.0 / len(top) if j in top else 0.0) for j in range(n)]
            self.gana_vuelo_inicio.append(cuota_v[r.inicio[v]])
            total = sum(gan)
            c = r.cerrador[v]
            if c is not None:
                self.cierre_sin_robar.append(1 if r.robos_cerrador[v] == 0 else 0)
                self.gana_vuelo_cerrador.append(cuota_v[c])
                if total > 0:
                    self.peso_bonus.append(cfg.bonus(n) / total)
            if total > 0:
                self.una_carta.append(1 if r.max_captura[v] > 0.5 * total else 0)
            patron = (r.causa[v],
                      r.carta_top[v] or "ninguna",
                      "gana quien cierra" if (c is not None and cuota_v[c] > 0) else "gana otro")
            self.patrones[patron] += 1

        self.jugadas.update(r.jugadas)
        self.sin_efecto.update(r.sin_efecto)
        for j in range(n):
            if nombres[j] != "Azar":
                self.jugadas_int.update(r.jpj[j])
                self.sin_efecto_int.update(r.spj[j])
        for j in range(n):
            self.cuota_base.append(cuota[j])
            for c in r.jugadas_por_jugador[j]:
                self.carta_ganar[c].append(cuota[j])
            self.est_cuota[nombres[j]].append(cuota[j])
        # enfrentamientos por pares entre estrategias distintas
        for a in range(n):
            for b in range(a + 1, n):
                if nombres[a] == nombres[b]:
                    continue
                ka, kb = clave_rango(nidos, cartas, a), clave_rango(nidos, cartas, b)
                res = 1.0 if ka > kb else 0.0 if ka < kb else 0.5
                self.pareja[(nombres[a], nombres[b])].append(res)
                self.pareja[(nombres[b], nombres[a])].append(1 - res)
        self.raros.update(r.raros)
        self.cobertura.update(r.cobertura)

    # ------------------------------------------------------------ resumen
    def resumen(self):
        R = {}
        R["partidas"] = len(self.turnos)
        R["turnos_partida"] = media_ic(self.turnos) + (min(self.turnos), percentil(self.turnos, .05),
                                                        percentil(self.turnos, .95), max(self.turnos))
        tv = self.turnos_vuelo
        R["turnos_vuelo"] = media_ic(tv) + (min(tv), percentil(tv, .05), percentil(tv, .95), max(tv))
        R["minutos"] = media_ic(self.minutos) + (min(self.minutos), percentil(self.minutos, .05),
                                                  percentil(self.minutos, .95), max(self.minutos))
        R["muertos"] = media_ic(self.frac_muertos)
        R["racha4"] = media_ic(self.racha4)
        R["bloqueo"] = media_ic(self.bloqueo)
        R["mazo_agotado"] = media_ic(self.mazo_agotado)
        R["cierre_sin_robar"] = media_ic(self.cierre_sin_robar)
        R["gana_inicio_partida"] = media_ic(self.gana_inicio_partida)
        R["gana_vuelo_inicio"] = media_ic(self.gana_vuelo_inicio)
        R["gana_vuelo_cerrador"] = media_ic(self.gana_vuelo_cerrador)
        R["peso_bonus"] = media_ic(self.peso_bonus)
        R["una_jugada"] = media_ic(self.frac_una)
        R["un_tipo"] = media_ic(self.frac_un_tipo)
        R["gris"] = media_ic(self.frac_gris)
        R["cambios_lider"] = media_ic(self.cambios_lider) + (max(self.cambios_lider),)
        R["remontada"] = media_ic(self.remontada)
        R["margen"] = media_ic(self.margen) + (percentil(self.margen, .5), percentil(self.margen, .9))
        p99 = percentil(self.ganancia_jugador, .99)
        R["p99_ganancia_vuelo"] = p99
        R["decidida"] = media_ic([1 if x > p99 else 0 for x in self.ventaja_penultimo])
        R["lider_penultimo_gana"] = media_ic(self.lider_penultimo_gana)
        R["una_carta"] = media_ic(self.una_carta)
        R["sin_centro"] = media_ic(self.sin_centro)
        tot = sum(self.patrones.values())
        R["patrones"] = [(p, k / tot) for p, k in self.patrones.most_common(5)]
        base = sum(self.cuota_base) / len(self.cuota_base)
        R["cuota_base"] = base
        cartas = {}
        for c, k in self.jugadas.items():
            ganar = media_ic(self.carta_ganar.get(c, []))
            cartas[c] = {"jugadas": k, "por_partida": k / len(self.turnos),
                         "sin_efecto_todos": self.sin_efecto[c] / k if k else float("nan"),
                         "sin_efecto": (self.sin_efecto_int[c] / self.jugadas_int[c]
                                        if self.jugadas_int[c] else float("nan")),
                         "jugadas_int": self.jugadas_int[c],
                         "ganar": ganar, "dif_pp": (ganar[0] - base) * 100}
        R["cartas"] = cartas
        R["estrategias"] = {e: media_ic(v) for e, v in self.est_cuota.items()}
        R["pareja"] = {k: media_ic(v) for k, v in self.pareja.items()}
        R["raros"] = dict(self.raros)
        R["cobertura"] = dict(self.cobertura)
        return R
