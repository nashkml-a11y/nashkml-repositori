"""Motor de reglas de ¿Jugamos A-migas? v4.2.

El motor no toma decisiones: se las pide a las estrategias, a las que solo pasa
una `Vista` con lo que vería un jugador real. Todo el azar sale de un único
generador con semilla, así que cualquier partida se puede repetir.

Las decisiones que el manual no cerraba están en DUDAS.md y se citan como (D#).
"""
import random
from collections import Counter, namedtuple

from . import cartas as C

Jugada = namedtuple("Jugada", "carta objetivo")
Jugada.__new__.__defaults__ = (None,)


class CasoNoCubierto(Exception):
    """El motor ha llegado a una situación que ni el manual ni DUDAS.md resuelven."""


class InvarianteRota(Exception):
    """Cartas o migas que aparecen o desaparecen."""


class Vista:
    """Lo que ve un jugador: su mano y la información pública de la mesa (D5)."""
    __slots__ = ("yo", "n", "mano", "centro", "zonas", "nidos", "tamanos", "mazo",
                 "descarte", "estatua", "blanca", "cable", "conocidos", "vuelo",
                 "vuelos", "inicio", "activo", "turno_vuelo", "historial_horda",
                 "blanca_total", "bonus", "pasar", "penal", "gaviota_otro", "mano_penal", "mano_ini")

    def total(self, j):
        return self.nidos[j] + self.zonas[j]


class Activo:
    """Efecto duradero en mesa (Estatua, Paloma blanca, Cable)."""
    __slots__ = ("carta", "dueno", "obj", "util")

    def __init__(self, carta, dueno, obj=None):
        self.carta, self.dueno, self.obj, self.util = carta, dueno, obj, False


class Registro:
    """Datos crudos de una partida para las métricas."""

    def __init__(self, n):
        self.n = n
        # por vuelo
        self.turnos_vuelo = []
        self.causa = []            # "cierre" | "bloqueo"
        self.cerrador = []         # jugador o None
        self.inicio = []
        self.mazo_agotado = []
        self.ganancia = []         # migas que cada jugador pasa al nido en el vuelo
        self.robos_cerrador = []
        self.racha_max = []        # racha máxima de turnos muertos en el vuelo
        self.max_captura = []      # máximo de migas que una sola carta dio a un jugador
        self.carta_top = []        # carta de esa captura
        self.centro_cogido_vuelo = []
        self.nidos_tras_vuelo = []
        # por turno (agregado por partida)
        self.turnos = 0
        self.turnos_muertos = 0
        self.turnos_una = 0
        self.turnos_un_tipo = 0
        self.turnos_gris = 0
        self.cambios_lider = 0
        # cartas
        self.jugadas = Counter()
        self.sin_efecto = Counter()
        self.jugadas_por_jugador = [set() for _ in range(n)]
        self.jpj = [Counter() for _ in range(n)]   # jugadas por jugador y carta
        self.spj = [Counter() for _ in range(n)]   # sin efecto por jugador y carta
        self.raros = Counter()
        self.cobertura = Counter()


class Juego:
    def __init__(self, cfg, estrategias, semilla, registro_texto=False, comprobar=True):
        self.cfg = cfg = cfg.para(len(estrategias))   # mazo ajustado al nº de jugadores
        self.est = estrategias
        self.n = len(estrategias)
        if not 2 <= self.n <= 6:
            raise ValueError("El juego es para 2-6 jugadores")
        self.semilla = semilla
        self.rng = random.Random(semilla)            # azar de efectos (Bandada, Perro, Mesa)
        self.rng_mazo = random.Random(semilla * 7 + 1)  # barajado: no depende de cómo se juega
        self.vuelos = cfg.num_vuelos(self.n)
        self.total_fichas = cfg.fichas_por_vuelo * self.vuelos  # (D6)
        self.total_cartas = cfg.total_cartas
        self.comprobar = comprobar
        self.texto = [] if registro_texto else None
        self.r = Registro(self.n)

        self.migas = {"reserva": self.total_fichas, "centro": 0}
        for j in range(self.n):
            self.migas[("zona", j)] = 0
            self.migas[("nido", j)] = 0
        self.mazo = []
        self.manos = [[] for _ in range(self.n)]
        self.descarte = []
        self.en_juego = []
        self.activos = []
        self.conoc = [[Counter() for _ in range(self.n)] for _ in range(self.n)]
        self.vuelo = 0
        self.inicio_vuelo = None
        self.activo = 0
        self.turno_vuelo = 0
        self.terminado = False
        self.ganadores = None
        self.cartas_final = None

    # ------------------------------------------------------------------ util
    @property
    def centro(self):
        return self.migas["centro"]

    def zona(self, j):
        return self.migas[("zona", j)]

    def nido(self, j):
        return self.migas[("nido", j)]

    def nom(self, j):
        return f"J{j + 1}({self.est[j].nombre})"

    def log(self, msg):
        if self.texto is not None:
            self.texto.append(msg)

    def cov(self, clave):
        self.r.cobertura[clave] += 1

    def mover(self, origen, destino, k, motivo):
        """Único punto por el que se mueven migas."""
        if k <= 0:
            return 0
        if self.migas[origen] < k:
            raise InvarianteRota(f"semilla {self.semilla}: faltan migas en {origen} para {motivo}")
        self.migas[origen] -= k
        self.migas[destino] += k
        self._delta[origen] -= k
        self._delta[destino] += k
        self.log(f"    migas: {k} de {self._z(origen)} a {self._z(destino)} ({motivo})")
        return k

    def _z(self, clave):
        if isinstance(clave, tuple):
            return f"{clave[0]} J{clave[1] + 1}"
        return clave

    def robar(self, j, k, motivo):
        hechos = 0
        for _ in range(k):
            if not self.mazo:
                break
            self.manos[j].append(self.mazo.pop())
            hechos += 1
        if not self.mazo:
            if (hechos and self._ultima_vuelta is None
                    and self.cfg.regla("mazo_ultima_vuelta")):
                # Variante (como Hanabi): al robar la última carta, cada jugador
                # (también quien la robó) juega un último turno y el vuelo termina.
                self._ultima_vuelta = self.n + 1   # se descuenta al acabar este turno
                self.log("    ¡se ha robado la última carta! queda una vuelta")
            self._mazo_agotado = True
        self._robos[j] += hechos
        if hechos:
            self.log(f"    {self.nom(j)} roba {hechos} ({motivo})")
        self._marcar(j)
        return hechos

    def _marcar(self, j):
        """Registra cuándo una mano queda vacía (o se rellena) durante un efecto."""
        if self.manos[j]:
            self._vacio_en.pop(j, None)
        elif j not in self._vacio_en:
            self._vacio_en[j] = (self._paso, (j - self._jugador_efecto) % self.n)

    def _quitar_conocido(self, j, carta):
        for i in range(self.n):
            if self.conoc[i][j][carta] > 0:
                self.conoc[i][j][carta] -= 1
                if not self.conoc[i][j][carta]:
                    del self.conoc[i][j][carta]

    def _a_descarte(self, carta):
        self.descarte.append(carta)
        self._descarte_cnt[carta] += 1

    def _sacar_de_mano(self, j, carta, motivo):
        """Una carta sale de la mano de forma pública (jugada o descartada)."""
        self.manos[j].remove(carta)
        self._quitar_conocido(j, carta)
        if motivo != "jugada":
            self.log(f"    {self.nom(j)} pierde {C.NOMBRE[carta]} ({motivo})")

    def estatua_activa(self):
        """¿Impide la Estatua coger migas del centro? (en la variante estatua_grises, no)."""
        if self.cfg.regla("estatua_grises") or self.cfg.regla("estatua_palomas"):
            return False
        return any(a.carta == C.ESTATUA for a in self.activos)

    def estatua_grises(self):
        return ((self.cfg.regla("estatua_grises") or self.cfg.regla("estatua_palomas"))
                and any(a.carta == C.ESTATUA for a in self.activos))

    def _bloquea_estatua(self):
        for a in self.activos:
            if a.carta == C.ESTATUA:
                a.util = True
                return True
        return False

    def _blanca(self, j):
        for a in self.activos:
            if a.carta == C.BLANCA and a.dueno == j:
                return a
        return None

    def cable_sobre(self, j):
        return any(a.carta == C.CABLE and a.obj == j for a in self.activos)

    # ----------------------------------------------------------------- vista
    def vista(self, j):
        v = Vista()
        v.yo = j
        v.n = self.n
        v.mano = list(self.manos[j])
        v.centro = self.centro
        v.zonas = [self.zona(i) for i in range(self.n)]
        v.nidos = [self.nido(i) for i in range(self.n)]
        v.tamanos = [len(m) for m in self.manos]
        v.mazo = len(self.mazo)
        v.descarte = Counter(self._descarte_cnt)
        v.estatua = (None if (self.cfg.regla("estatua_grises") or self.cfg.regla("estatua_palomas")) else
                     next((a.dueno for a in self.activos if a.carta == C.ESTATUA), None))
        v.blanca = {a.dueno for a in self.activos if a.carta == C.BLANCA}
        v.cable = {a.obj for a in self.activos if a.carta == C.CABLE}
        v.conocidos = {i: Counter(self.conoc[j][i]) for i in range(self.n) if i != j}
        v.vuelo = self.vuelo
        v.vuelos = self.vuelos
        v.inicio = self.inicio_vuelo
        v.activo = self.activo
        v.turno_vuelo = self.turno_vuelo
        v.historial_horda = list(getattr(self, "_horda_hist", []))
        v.blanca_total = self.cfg.regla("blanca_total")
        v.bonus = self.cfg.bonus(self.n)               # reglas conocidas por todos
        v.penal = self.cfg.reglas.get("cierre_penal", 0)
        v.gaviota_otro = self.cfg.regla("gaviota_otro")
        v.pasar = self.cfg.reglas.get("pasar", 0)
        v.mano_penal = self.cfg.reglas.get("mano_penal")
        v.mano_ini = self.cfg.mano(self.n)
        return v

    # --------------------------------------------------------------- jugadas
    def legales(self, j):
        out = self._legales(j)
        k = self.cfg.reglas.get("pasar", 0)
        lim = self.cfg.reglas.get("pasar_limite", 0)
        if (out and k and self.mazo and not (lim and len(self.manos[j]) + k > lim)
                and not (self.cfg.regla("pasar_no_seguido") and self._pasado[j])):
            out.append(Jugada(C.PASAR))  # variante: pasar robando k cartas
        return out

    def _legales(self, j):
        mano = self.manos[j]
        out = []
        vistos = set()
        for c in mano:
            if c in vistos:
                continue
            vistos.add(c)
            if c == C.GRIS:
                if (self.centro >= self.cfg.reglas.get("gris_minimo", 1) and not self.cable_sobre(j) and not self.estatua_grises()
                        and not (len(mano) == 1 and self.cfg.regla("ultima_no_gris"))):
                    out.append(Jugada(c))
            elif c == C.MIGA and ((self.cable_sobre(j) and self.cfg.regla("cable_palomas"))
                                  or (self.cfg.regla("estatua_palomas") and self.estatua_grises())
                                  or self.centro >= self.cfg.reglas.get("miga_tope", 10 ** 9)):
                continue
            elif c in C.CON_OBJETIVO or (c == C.GAVIOTA and self.cfg.regla("gaviota_otro")):
                for t in range(self.n):
                    if t != j:
                        out.append(Jugada(c, t))
            else:
                out.append(Jugada(c))
        return out

    # ----------------------------------------------------------------- vuelo
    def preparar_vuelo(self):
        todas = self.mazo + self.descarte + self.en_juego + [c for m in self.manos for c in m]
        if len(todas) != self.total_cartas and self.vuelo > 0:
            raise InvarianteRota(f"semilla {self.semilla}: {len(todas)} cartas al recoger")
        self.mazo = self.cfg.lista_mazo()
        self.rng_mazo.shuffle(self.mazo)
        self.descarte, self.en_juego, self.activos = [], [], []
        self._descarte_cnt = Counter()
        self.manos = [[] for _ in range(self.n)]
        self._pasado = [False] * self.n
        self.conoc = [[Counter() for _ in range(self.n)] for _ in range(self.n)]
        for _ in range(self.cfg.mano(self.n)):
            for j in range(self.n):
                self.manos[j].append(self.mazo.pop())
        if self.vuelo == 0:
            self.inicio_vuelo = self.rng_mazo.randrange(self.n)
        elif self.cfg.regla("inicio_ultimo"):
            # Variante: empieza quien tiene menos migas en el nido (empate: el primero en
            # sentido horario desde la izquierda de quien empezó el vuelo anterior).
            orden = [(self.inicio_vuelo + 1 + k) % self.n for k in range(self.n)]
            self.inicio_vuelo = min(orden, key=lambda j: self.nido(j) + self.zona(j))
        else:
            self.inicio_vuelo = (self.inicio_vuelo + 1) % self.n
        self.activo = self.inicio_vuelo
        self.turno_vuelo = 0
        self._sin_accion = 0
        self._robos = [0] * self.n
        self._racha = [0] * self.n
        self._racha_max = 0
        self._mazo_agotado = False
        self._ultima_vuelta = None
        self._max_captura = 0
        self._carta_top = None
        self._centro_cogido = False
        self._zona_ini = [self.zona(j) for j in range(self.n)]   # (variante banca_cada)
        self._lider = None
        self._delta = Counter()
        self._vacio_en = {}
        self._paso = 0
        self._jugador_efecto = self.activo
        self.log(f"=== Vuelo {self.vuelo + 1}/{self.vuelos} · empieza {self.nom(self.activo)} ===")
        for j in range(self.n):
            self.log(f"  mano {self.nom(j)}: {', '.join(C.NOMBRE[c] for c in self.manos[j])}")

    def jugar_partida(self):
        while self.vuelo < self.vuelos:
            self.preparar_vuelo()
            while not self.turno():
                pass
            self.vuelo += 1
        self._final()
        return self

    def turno(self):
        """Juega un turno. Devuelve True si el vuelo ha terminado."""
        p = self.activo
        self._delta = Counter()
        antes = dict(self.migas) if self.comprobar else None
        self._vacio_en = {}
        self._paso = 0
        self._jugador_efecto = p
        self.turno_vuelo += 1
        self.r.turnos += 1

        # Inicio de turno: terminan Estatua y Paloma blanca de quien juega (D1).
        for a in [a for a in self.activos if a.dueno == p and a.carta in (C.ESTATUA, C.BLANCA)]:
            self._fin_activo(a, "empieza el turno de quien la jugó")
        cable = [a for a in self.activos if a.carta == C.CABLE and a.obj == p]
        if cable:
            # ¿El bloqueo impide algo de verdad? (para medir "sin efecto")
            if ((self.centro >= 1 and C.GRIS in self.manos[p])
                    or (self.cfg.regla("cable_palomas") and C.MIGA in self.manos[p])):
                for a in cable:
                    a.util = True
            self.cov("cable:turno_bloqueado")
        if self.estatua_grises() and ((self.centro >= 1 and C.GRIS in self.manos[p]) or
                                      (self.cfg.regla("estatua_palomas") and C.MIGA in self.manos[p])):
            for a in self.activos:
                if a.carta == C.ESTATUA and a.dueno != p:
                    a.util = True

        legales = self.legales(p)
        tipos = {j.carta for j in legales}
        if len(legales) == 1:
            self.r.turnos_una += 1
        if len(tipos) == 1:
            self.r.turnos_un_tipo += 1
        self.log(f"-- T{self.turno_vuelo} {self.nom(p)} · centro {self.centro} · "
                 f"mano {len(self.manos[p])} · {len(legales)} jugadas posibles")

        if not legales:
            self.r.turnos_muertos += 1
            self._racha[p] += 1
            self._racha_max = max(self._racha_max, self._racha[p])
            if self.mazo:
                self.robar(p, 1, "no puede jugar")
                self._pasado[p] = False
                self._sin_accion = 0
                self.cov("turno:roba")
            else:
                self._sin_accion += 1
                self.log("    no puede jugar ni robar")
                self.cov("turno:nada")
        else:
            self._racha[p] = 0
            self._sin_accion = 0
            jug = self.est[p].elegir(self.vista(p), legales)
            if jug not in legales:
                raise CasoNoCubierto(f"semilla {self.semilla}: jugada ilegal {jug} de {self.nom(p)}")
            if jug.carta == C.GRIS:
                self.r.turnos_gris += 1
            if jug.carta == C.PASAR:
                self.log(f"    {self.nom(p)} pasa")
                self.robar(p, self.cfg.reglas["pasar"], "pasa")
                self._pasado[p] = True
                self.r.raros["pases"] += 1
                self.cov("pasar")
            else:
                self._pasado[p] = False
                self.jugar(p, jug)

        # Fin de turno: termina el bloqueo de Cable sobre quien acaba de jugar.
        for a in [a for a in self.activos if a.carta == C.CABLE and a.obj == p]:
            self._fin_activo(a, "acaba el turno del bloqueado")

        self._lideres()
        if self.comprobar:
            self.comprobar_invariantes(antes)

        vacios = [j for j in range(self.n) if not self.manos[j]]
        if vacios:
            falta = [j for j in vacios if j not in self._vacio_en]
            if falta:
                raise CasoNoCubierto(f"semilla {self.semilla}: mano vacía sin registrar {falta}")
            cierra = min(vacios, key=lambda j: self._vacio_en[j])
            if len(vacios) > 1:
                self.r.raros["varias_manos_vacias"] += 1
                self.cov("cierre:varias_manos")
            self._cerrar_vuelo(cierra)
            return True
        if self._sin_accion >= self.n:
            self._cerrar_vuelo(None)
            return True
        if self._ultima_vuelta is not None:
            self._ultima_vuelta -= 1
            if self._ultima_vuelta <= 0:
                self.r.raros["fin_por_mazo"] += 1
                self._cerrar_vuelo(None, "se acabó la última vuelta tras agotar el mazo")
                return True
        self.activo = (p + 1) % self.n
        return False

    def _lideres(self):
        tot = [self.nido(j) + self.zona(j) for j in range(self.n)]
        m = max(tot)
        if tot.count(m) == 1:
            lider = tot.index(m)
            if self._lider is not None and lider != self._lider:
                self.r.cambios_lider += 1
            self._lider = lider

    def _fin_activo(self, a, motivo):
        self.activos.remove(a)
        self.en_juego.remove(a.carta)
        self._a_descarte(a.carta)
        if not a.util:
            self.r.sin_efecto[a.carta] += 1
            self.r.spj[a.dueno][a.carta] += 1
        self.log(f"    termina {C.NOMBRE[a.carta]} de {self.nom(a.dueno)} ({motivo})")

    def cierre_ganador(self, j, bonus):
        """¿Va primero quien cierra (contando el bonus)? En el último vuelo cuenta el total."""
        ultimo = self.vuelo == self.vuelos - 1
        pts = [(self.nido(i) if ultimo else 0) + self.zona(i) for i in range(self.n)]
        return pts[j] + bonus >= max(pts[i] for i in range(self.n) if i != j)

    def _cerrar_vuelo(self, cierra, motivo=None):
        r = self.r
        if cierra is not None:
            self.log(f"*** {self.nom(cierra)} se queda sin cartas y cierra el vuelo")
            bonus = self.cfg.bonus(self.n)
            propio = cierra == self.activo
            penal = self.cfg.reglas.get("cierre_penal", 0)
            if not propio and self.cfg.regla("cierre_ajeno_sin_bonus"):
                bonus = 0
                self.log("    cierra por efecto ajeno: sin bonus")
                r.raros["cierre_ajeno"] += 1
            if penal and propio and not self.cierre_ganador(cierra, bonus):
                # Variante (Cabo/Skyjo): cerrar sin ir primero se paga.
                quita = min(penal, self.zona(cierra))
                self.log(f"    cierra sin ir primero: sin bonus y pierde {quita} miga(s)")
                self.mover(("zona", cierra), "reserva", quita, "penalización por cerrar sin ir primero")
                r.raros["cierre_penalizado"] += 1
                self.cov("cierre:penalizado")
                bonus = 0
            if bonus:
                self.mover("reserva", ("zona", cierra), bonus, "bonus de cierre")
            r.causa.append("cierre")
            r.robos_cerrador.append(self._robos[cierra])
            zonas = [self.zona(j) for j in range(self.n)]
            if zonas[cierra] < max(zonas):
                r.raros["cierra_yendo_por_detras"] += 1
            self.cov("vuelo:cierre")
        else:
            self.log(f"*** {motivo or 'bloqueo total'}: el vuelo termina sin bonus")
            r.causa.append("mazo" if motivo else "bloqueo")
            r.robos_cerrador.append(None)
            self.cov("vuelo:bloqueo")
        r.cerrador.append(cierra)
        r.inicio.append(self.inicio_vuelo)
        r.turnos_vuelo.append(self.turno_vuelo)
        r.mazo_agotado.append(self._mazo_agotado)
        r.racha_max.append(self._racha_max)
        r.max_captura.append(self._max_captura)
        r.carta_top.append(self._carta_top)
        r.centro_cogido_vuelo.append(self._centro_cogido)
        mp = self.cfg.reglas.get("mano_penal")
        if mp:  # Variante: las cartas que te quedan en la mano (o las que pasan de la mano inicial) restan
            for j in range(self.n):
                exceso = len(self.manos[j]) - (self.cfg.mano(self.n) if mp == "exceso" else 0)
                quita = min(max(0, exceso), self.zona(j))
                if quita:
                    self.mover(("zona", j), "reserva", quita, "cartas en la mano al cerrar")
                    r.raros["mano_penalizada"] += 1
                    self.cov("mano:penalizada")
        for a in list(self.activos):  # los efectos temporales desaparecen
            self._fin_activo(a, "fin del vuelo")
        # Variante banca_cada = K: las zonas solo pasan al nido cada K vuelos (y en el último).
        # Con centro_persiste, el centro también se queda hasta ese momento.
        k_banca = self.cfg.reglas.get("banca_cada", 1)
        if k_banca == "mitad":     # a mitad de partida (redondeando hacia arriba) y al final
            k_banca = -(-self.vuelos // 2)
        banca = self.vuelo == self.vuelos - 1 or (self.vuelo + 1) % k_banca == 0
        if banca or not self.cfg.regla("centro_persiste"):
            if self.cfg.regla("centro_reparto") and self.centro >= self.n:
                # Variante: el centro se reparte a partes iguales; el resto vuelve a la reserva.
                k = self.centro // self.n
                for j in range(self.n):
                    self.mover("centro", ("zona", j), k, "fin del vuelo: reparto del centro")
            self.mover("centro", "reserva", self.centro, "fin del vuelo: centro a la reserva")
        else:
            self.log(f"    el centro ({self.centro}) se queda para el siguiente vuelo")
        gan = [self.zona(j) - self._zona_ini[j] for j in range(self.n)]
        if banca:
            for j in range(self.n):
                self.mover(("zona", j), ("nido", j), self.zona(j), "fin del vuelo: al nido")
        else:
            self.log("    las zonas se quedan: aún no toca pasar al nido")
            self.cov("banca:espera")
        r.ganancia.append(gan)
        r.nidos_tras_vuelo.append([self.nido(j) + self.zona(j) for j in range(self.n)])
        self.log(f"    ganado en el vuelo: {gan} · nidos: {r.nidos_tras_vuelo[-1]}")

    def _final(self):
        nidos = [self.nido(j) for j in range(self.n)]
        cartas = [len(m) for m in self.manos]
        m = max(nidos)
        cand = [j for j in range(self.n) if nidos[j] == m]
        if len(cand) > 1:
            mc = min(cartas[j] for j in cand)
            cand = [j for j in cand if cartas[j] == mc]
            self.cov("final:desempate_cartas")
            if len(cand) > 1:
                self.cov("final:empate_compartido")
        self.ganadores = cand
        self.cartas_final = cartas
        if self.r.nidos_tras_vuelo:
            self.r.nidos_mitad = self.r.nidos_tras_vuelo[max(1, self.vuelos // 2) - 1]
        self.terminado = True
        self.log(f"=== FINAL · nidos {nidos} · cartas {cartas} · gana "
                 f"{', '.join(self.nom(j) for j in cand)}")

    # ------------------------------------------------------------- escondite
    def _escondite(self, j, carta, autor):
        """Pregunta a j si usa Escondite contra `carta` de `autor`. Devuelve True si se protege."""
        if j == autor or (carta not in C.ESCONDIBLES
                          and not (carta == C.GAVIOTA and self.cfg.regla("gaviota_otro"))):
            return False
        if self.cfg.regla("blanca_total"):
            bl = self._blanca(j)
            if bl:
                bl.util = True
                self.cov(f"blanca_total:{carta}")
                return True
        if C.ESCONDITE not in self.manos[j]:
            return False
        if not self.est[j].usar_escondite(self.vista(j), carta, autor):
            return False
        self._paso += 1
        self._sacar_de_mano(j, C.ESCONDITE, f"Escondite contra {C.NOMBRE[carta]}")
        self._a_descarte(C.ESCONDITE)
        self.r.jugadas[C.ESCONDITE] += 1
        self.r.jpj[j][C.ESCONDITE] += 1
        self.r.jugadas_por_jugador[j].add(C.ESCONDITE)
        self._marcar(j)
        if not self.manos[j]:
            self.r.raros["escondite_ultima_carta"] += 1  # (D2) cierra quien se esconde
        self.cov(f"escondite:{carta}")
        return True

    # ------------------------------------------------------------------ jugar
    def jugar(self, p, jug):
        c, t = jug
        self.log(f"    {self.nom(p)} juega {C.NOMBRE[c]}"
                 + (f" sobre {self.nom(t)}" if t is not None else ""))
        if len(self.manos[p]) == 1:
            self.r.raros["ultima_carta_obligada" if len(self._legales(p)) == 1
                        else "ultima_carta_elegida"] += 1
        self._sacar_de_mano(p, c, "jugada")
        self.en_juego.append(c)
        self.r.jugadas[c] += 1
        self.r.jpj[p][c] += 1
        self.r.jugadas_por_jugador[p].add(c)
        self._marcar(p)
        self._paso += 1
        efecto = getattr(self, "_e_" + c)(p, t)
        if c in C.DURADERAS and efecto == "activo":
            return
        self.en_juego.remove(c)
        self._a_descarte(c)
        if not efecto and not self.manos[p]:
            efecto = True  # era tu última carta: jugarla cierra el vuelo, eso es un efecto
            self.cov("cierre_con_carta_sin_efecto")
        if not efecto:
            self.r.sin_efecto[c] += 1
            self.r.spj[p][c] += 1

    def _captura(self, j, k, carta):
        if k > self._max_captura:
            self._max_captura, self._carta_top = k, carta

    # Cada _e_<carta> devuelve True/False (tuvo efecto) o "activo" (efecto duradero).
    def _e_gris(self, p, t):
        self.cov("gris")
        return False  # sin efecto por diseño

    def _e_miga(self, p, t):
        self.mover("reserva", "centro", 1, "Paloma con miga")
        return True

    def _e_boda(self, p, t):
        self.mover("reserva", "centro", 2, "Boda de palomas")
        return True

    def _e_contenedor(self, p, t):
        self.mover("reserva", "centro", 3, "Contenedor de basura")
        sig = (p + 1) % self.n
        if self._escondite(sig, C.CONTENEDOR, p):
            self.cov("contenedor:escondido")
            return True
        self._paso += 1
        self.robar(sig, 2, "Contenedor de basura")
        return True

    def _e_panadero(self, p, t):
        self.mover("reserva", "centro", 1, "Panadero descuidado")
        self._paso += 1
        if not self.robar(p, 1, "Panadero descuidado"):
            self.cov("panadero:sin_mazo")
        return True

    def _e_horda(self, p, t):
        orden = self.est[p].orden_horda(self.vista(p))
        if sorted(orden) != list(range(self.n)):
            raise CasoNoCubierto(f"semilla {self.semilla}: orden de Horda inválido {orden}")
        self._horda_hist = []
        alguno = False
        for j in orden:
            acepta = False
            if C.MIGA in self.manos[j]:
                acepta = bool(self.est[j].acepta_horda(self.vista(j)))
                if acepta:
                    self._paso += 1
                    self._sacar_de_mano(j, C.MIGA, "Horda de palomas")
                    self._a_descarte(C.MIGA)
                    self.r.jugadas[C.MIGA] += 1
                    self.r.jpj[j][C.MIGA] += 1
                    self.r.jugadas_por_jugador[j].add(C.MIGA)
                    self.mover("reserva", "centro", 1, f"Horda: Paloma con miga de J{j + 1}")
                    self._marcar(j)
                    alguno = True
                    self.cov("horda:acepta")
                else:
                    self.cov("horda:rechaza")
            # Nadie revela su mano: quien no tiene Paloma con miga "no acepta" igual.
            self._horda_hist.append((j, acepta))
            self.log(f"    Horda: {self.nom(j)} {'acepta' if acepta else 'no acepta'}")
        self._horda_hist = []
        return alguno

    def _e_abuelo(self, p, t):
        if self.estatua_activa():
            self._bloquea_estatua()
            self.cov("abuelo:estatua")
            return False
        k = self.mover("centro", ("zona", p), self.centro, "Abuelo del banco")
        if k:
            self._centro_cogido = True
            self._captura(p, k, C.ABUELO)
        return k > 0

    def _e_gaviota(self, p, t):
        if self.estatua_activa():
            self._bloquea_estatua()
            self.cov("gaviota:estatua")
            return False
        if self.cfg.regla("gaviota_otro"):
            # Variante: "Elige otro jugador: intercambia todas sus migas con las del centro".
            if self._escondite(t, C.GAVIOTA, p):
                return False
            z, c = self.zona(t), self.centro
            bl = self._blanca(t)
            if bl and z > 0:
                bl.util = True
                self.cov("gaviota:blanca")
                return False
            if z == 0 and c == 0:
                return False
            self.mover(("zona", t), "centro", z, "Gaviota atracadora (sus migas al centro)")
            self.mover("centro", ("zona", t), c, "Gaviota atracadora (las del centro para el elegido)")
            if c:
                self._centro_cogido = True
            self.cov("gaviota:intercambio")
            return True
        z, c = self.zona(p), self.centro
        bl = self._blanca(p)
        if bl and z > 0:
            bl.util = True
            self.cov("gaviota:blanca")
            return False
        if z == 0 and c == 0:
            return False
        self.mover(("zona", p), "centro", z, "Gaviota atracadora (tus migas al centro)")
        self.mover("centro", ("zona", p), c, "Gaviota atracadora (las del centro para ti)")
        if c:
            self._centro_cogido = True
            self._captura(p, c, C.GAVIOTA)
        self.cov("gaviota:intercambio")
        return True

    def _e_cagada(self, p, t):
        if self._escondite(t, C.CAGADA, p):
            return False
        bl = self._blanca(t)
        if bl:
            if self.zona(t) > 0:
                bl.util = True
            self.cov("cagada:blanca")
            return False
        if self.zona(t) == 0:
            if self.cfg.regla("cagada_centro") and self.centro > 0:
                if self.estatua_activa():
                    self._bloquea_estatua()
                    return False
                self.mover("centro", ("zona", p), 1, "Cagada en el hombro (del centro)")
                self._centro_cogido = True
                self._captura(p, 1, C.CAGADA)
                self.cov("cagada:centro")
                return True
            self.cov("cagada:sin_migas")
            return False
        self.mover(("zona", t), ("zona", p), 1, "Cagada en el hombro")
        self._captura(p, 1, C.CAGADA)
        return True

    def _e_estatua(self, p, t):
        self.activos.append(Activo(C.ESTATUA, p))
        return "activo"

    def _e_escondite(self, p, t):
        self.cov("escondite:en_turno")
        return False  # jugado en tu turno: sin efecto

    def _e_blanca(self, p, t):
        a = Activo(C.BLANCA, p)
        self.activos.append(a)
        if self.cfg.regla("blanca_miga") and self.centro > 0:
            if self.estatua_activa():
                self._bloquea_estatua()
            else:
                self.mover("centro", ("zona", p), 1, "Paloma blanca (variante: coge 1 del centro)")
                self._centro_cogido = True
                self._captura(p, 1, C.BLANCA)
                a.util = True
        return "activo"

    def _e_cable(self, p, t):
        if self._escondite(t, C.CABLE, p):
            return False
        self.activos.append(Activo(C.CABLE, p, t))
        return "activo"

    def _e_caca(self, p, t):
        # (D12) "hasta 2": se quitan min(2, centro); no se elige quitar menos.
        k = self.mover("centro", "reserva", min(2, self.centro), "Caca en el parabrisas")
        return k > 0

    def _e_mensajera(self, p, t):
        if self._escondite(t, C.MENSAJERA, p):
            return False
        hp, ht = self.manos[p], self.manos[t]
        if not hp and self.cfg.regla("mensajera_ultima"):
            self.cov("mensajera:ultima_sin_intercambio")
            return False  # era tu última carta: no hay intercambio y cierras tú
        self._paso += 1
        self.manos[p], self.manos[t] = ht, hp
        # conocimiento: p sabe que t tiene su antigua mano y viceversa
        for i in range(self.n):
            if i not in (p, t):
                self.conoc[i][p], self.conoc[i][t] = self.conoc[i][t], self.conoc[i][p]
        self.conoc[p][t] = Counter(hp)
        self.conoc[t][p] = Counter(ht)
        if not hp:
            self.r.raros["mensajera_ultima_carta_cierra_rival"] += 1
            self.cov("mensajera:ultima_carta")
        self._marcar(p)
        self._marcar(t)
        return True

    def _e_bandada(self, p, t):
        if self._escondite(t, C.BANDADA, p):
            return False
        if not self.manos[p] or not self.manos[t]:
            self.cov("bandada:mano_vacia")
            return False
        cp = self.rng.choice(self.manos[p])
        ct = self.rng.choice(self.manos[t])
        self._paso += 1
        self.manos[p].remove(cp)
        self.manos[t].remove(ct)
        self.manos[p].append(ct)
        self.manos[t].append(cp)
        # Solo p y t saben qué carta ha cambiado; el resto pierde lo que sabía de ambos.
        for i in range(self.n):
            if i not in (p, t):
                self.conoc[i][p] = Counter()
                self.conoc[i][t] = Counter()
        for (a, b, sale, entra) in ((p, t, ct, cp), (t, p, cp, ct)):
            k = self.conoc[a][b]
            if k[sale] > 0:
                k[sale] -= 1
                if not k[sale]:
                    del k[sale]
            k[entra] += 1
        self.log(f"    Bandada: {self.nom(p)} da {C.NOMBRE[cp]} y recibe {C.NOMBRE[ct]}")
        return True

    def _e_mesa(self, p, t):
        if self.estatua_activa():
            self._bloquea_estatua()
            self.cov("mesa:estatua")
            return False
        m = self.centro
        if m == 0:
            self.cov("mesa:centro_vacio")
            return False
        # (D4) Sorteo: si M >= N todos cogen 1; si no, se baraja la lista de
        # jugadores con el generador de la partida y cogen los M primeros.
        if m >= self.n:
            ganan = list(range(self.n))
            self.cov("mesa:todos")
        else:
            orden = list(range(self.n))
            self.rng.shuffle(orden)
            ganan = orden[:m]
            self.log(f"    Mesa (sorteo, AZAR): orden {[j + 1 for j in orden]}")
            self.cov("mesa:sorteo")
        for j in ganan:
            self.mover("centro", ("zona", j), 1, "Mesa de restaurante")
            self._captura(j, 1, C.MESA)
        self._centro_cogido = True
        return True

    def _e_lluvia(self, p, t):
        orden = [(p + k) % self.n for k in range(self.n)]
        protegidos = set()
        for j in orden:
            if j != p and self._escondite(j, C.LLUVIA, p):
                protegidos.add(j)
        # (D3) Todos eligen a la vez sin ver lo que eligen los demás.
        elecciones = {}
        for j in orden:
            if j in protegidos or not self.manos[j]:
                continue
            c = self.est[j].descarte_lluvia(self.vista(j))
            if c not in self.manos[j]:
                raise CasoNoCubierto(f"semilla {self.semilla}: descarte de Lluvia inválido")
            elecciones[j] = c
        self._paso += 1
        for j, c in elecciones.items():
            self._sacar_de_mano(j, c, "Lluvia")
            self._a_descarte(c)
            self._marcar(j)
            self.cov("lluvia:descarta")
        return bool(elecciones)

    def _e_perro(self, p, t):
        if self._escondite(t, C.PERRO, p):
            return False
        if not self.manos[t]:
            raise CasoNoCubierto(f"semilla {self.semilla}: Perro contra mano vacía")
        c = self.rng.choice(self.manos[t])
        self._paso += 1
        self._sacar_de_mano(t, c, "Perro al ataque")
        self._a_descarte(c)
        self._marcar(t)
        if not self.manos[t]:
            self.r.raros["perro_cierra_al_objetivo"] += 1
        return True

    def _e_coja(self, p, t):
        if self._escondite(t, C.COJA, p):
            return False
        self._paso += 1
        return self.robar(t, 1, "Paloma coja") > 0

    def _e_ninos(self, p, t):
        orden = [(p + k) % self.n for k in range(self.n)]
        protegidos = {j for j in orden if j != p and self._escondite(j, C.NINOS, p)}
        self._paso += 1
        hubo = 0
        for j in orden:  # si no hay para todos: en sentido horario empezando por quien juega
            if j not in protegidos:
                hubo += self.robar(j, 1, "Niños corriendo")
        if self.mazo == [] and hubo < self.n - len(protegidos):
            self.cov("ninos:no_hay_para_todos")
        return hubo > 0

    def _e_vueltas(self, p, t):
        if self._escondite(t, C.VUELTAS, p):
            return False
        self.conoc[p][t] = Counter(self.manos[t])
        self.log(f"    {self.nom(p)} ve la mano de {self.nom(t)}: "
                 f"{', '.join(C.NOMBRE[c] for c in self.manos[t])}")
        return True

    # ----------------------------------------------------------- invariantes
    def comprobar_invariantes(self, antes=None):
        total = (len(self.mazo) + len(self.descarte) + len(self.en_juego)
                 + sum(len(m) for m in self.manos))
        if total != self.total_cartas:
            raise InvarianteRota(f"semilla {self.semilla}: hay {total} cartas, no {self.total_cartas}")
        todas = Counter(self.mazo) + Counter(self.descarte) + Counter(self.en_juego)
        for m in self.manos:
            todas.update(m)
        if todas != Counter(self.cfg.mazo) - Counter():
            raise InvarianteRota(f"semilla {self.semilla}: el reparto de cartas no cuadra")
        if len(self.en_juego) != len(self.activos):
            raise InvarianteRota(f"semilla {self.semilla}: cartas en juego sin efecto activo")
        if sum(self.migas.values()) != self.total_fichas:
            raise InvarianteRota(f"semilla {self.semilla}: migas {sum(self.migas.values())} "
                                 f"!= {self.total_fichas}")
        if any(v < 0 for v in self.migas.values()):
            raise InvarianteRota(f"semilla {self.semilla}: migas negativas")
        if antes is not None:
            for k, v in self.migas.items():
                if antes[k] + self._delta[k] != v:
                    raise InvarianteRota(f"semilla {self.semilla}: miga sin explicación en {k}")
        for i in range(self.n):
            for j in range(self.n):
                if self.conoc[i][j] - Counter(self.manos[j]):
                    raise InvarianteRota(f"semilla {self.semilla}: J{i + 1} cree conocer cartas "
                                         f"que J{j + 1} no tiene")


def partida(cfg, clases_estrategia, semilla, registro_texto=False, comprobar=True):
    """Crea y juega una partida completa. Las estrategias reciben su propio generador
    derivado de la semilla, de modo que la partida entera es reproducible."""
    ests = [cls(random.Random(semilla * 1_000_003 + i)) for i, cls in enumerate(clases_estrategia)]
    juego = Juego(cfg, ests, semilla, registro_texto, comprobar)
    return juego.jugar_partida()
