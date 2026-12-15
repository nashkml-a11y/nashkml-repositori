"""Estrategias programadas. Solo reciben una `Vista` (lo que vería un jugador real).

Todas, salvo Azar, puntúan cada jugada legal con la misma función de valor
(`valorar`) y unos pesos propios. Equilibrada cambia los pesos según la situación.
"""
from . import cartas as C

# Valor de conservar una carta en mano (para Lluvia y para no gastarla en balde).
VALOR_GUARDAR = {
    C.GRIS: 0.0, C.MIGA: 0.3, C.ABUELO: 3.0, C.GAVIOTA: 2.5, C.ESCONDITE: 1.5,
    C.BLANCA: 1.0, C.ESTATUA: 1.0, C.CAGADA: 1.0, C.MESA: 1.0,
}


class Estrategia:
    nombre = "base"

    def __init__(self, rng):
        self.rng = rng

    # Interfaz que usa el motor -------------------------------------------
    def elegir(self, v, legales):
        raise NotImplementedError

    def orden_horda(self, v):
        # yo primero, luego en sentido horario
        return [(v.yo + k) % v.n for k in range(v.n)]

    def acepta_horda(self, v):
        return True

    def usar_escondite(self, v, carta, autor):
        return False

    def descarte_lluvia(self, v):
        return min(v.mano, key=lambda c: (VALOR_GUARDAR.get(c, 0.5), self.rng.random()))


class Azar(Estrategia):
    """Cualquier jugada legal, con la misma probabilidad. Referencia."""
    nombre = "Azar"

    def elegir(self, v, legales):
        return self.rng.choice(legales)

    def orden_horda(self, v):
        o = list(range(v.n))
        self.rng.shuffle(o)
        return o

    def acepta_horda(self, v):
        return self.rng.random() < 0.5

    def usar_escondite(self, v, carta, autor):
        return self.rng.random() < 0.5

    def descarte_lluvia(self, v):
        return self.rng.choice(v.mano)


# ----------------------------------------------------------------- utilidades
def lider_rival(v):
    """Rival que va ganando (nido + zona). Empates: el que tenga menos cartas."""
    rivales = [j for j in range(v.n) if j != v.yo]
    return max(rivales, key=lambda j: (v.total(j), -v.tamanos[j]))


def cerca_del_cierre(v):
    """Menor número de cartas entre los rivales."""
    return min(v.tamanos[j] for j in range(v.n) if j != v.yo)


def voy_ganando(v):
    yo = v.total(v.yo)
    return all(yo >= v.total(j) for j in range(v.n) if j != v.yo)


def tengo(v, carta, salvo=None):
    k = v.mano.count(carta)
    if salvo == carta:
        k -= 1
    return k > 0


class Pesos:
    def __init__(self, migas=1.0, centro=1.0, cierre=0.3, ataque=0.3, frenar=0.2,
                 guardar=1.0, lider=1.0, estrategico=False, ruido=0.01):
        self.estrategico = estrategico  # solo cierra si le conviene; evita quedarse con 1 carta jugable
        self.ruido = ruido
        self.migas = migas      # migas propias ganadas
        self.centro = centro    # cuánto me importa lo que quede en el centro
        self.cierre = cierre    # soltar cartas de mi mano
        self.ataque = ataque    # quitar migas a rivales
        self.frenar = frenar    # dar cartas a rivales que están cerca de cerrar
        self.guardar = guardar  # coste de gastar Abuelo/Gaviota con poco premio
        self.lider = lider      # multiplicador si el objetivo es el líder


def valorar(v, jug, w, rng):
    c, t = jug
    yo = v.yo
    if c == C.PASAR:
        # Pasar: no juegas y robas. Solo compensa si todo lo demás es peor (p. ej. cerrar perdiendo).
        coste = 0.0
        if v.mano_penal:  # variante: las cartas de más en la mano al cerrar restan migas
            base = v.mano_ini if v.mano_penal == "exceso" else 0
            coste = max(0, len(v.mano) + v.pasar - base) - max(0, len(v.mano) - base)
        return -w.cierre * v.pasar - 0.5 - coste + rng.random() * w.ruido
    n = v.n
    est = v.estatua is not None
    mano_tras = len(v.mano) - 1
    lider = lider_rival(v)
    tengo_robo = tengo(v, C.ABUELO, c) or (tengo(v, C.GAVIOTA, c) and not v.gaviota_otro)
    # Valor de una miga que se queda en el centro: buena si podré cogerla.
    vc = 0.5 if tengo_robo else -0.35

    d_yo = 0.0         # migas que gano
    d_centro = 0       # cambio en el centro
    d_mano = -1        # cambio en mi mano
    dano = 0.0         # migas que pierden los rivales (ponderado)
    frena = 0.0        # cartas que reciben rivales (ponderado por cercanía al cierre)
    extra = 0.0

    def cercania(j):
        return 1.0 / max(1, v.tamanos[j])

    def peso(j):
        return w.lider if j == lider else 1.0

    if c == C.MIGA:
        d_centro = 1
    elif c == C.BODA:
        d_centro = 2
    elif c == C.CONTENEDOR:
        d_centro = 3
        sig = (yo + 1) % n
        frena += 2 * cercania(sig) * peso(sig)
    elif c == C.PANADERO:
        d_centro = 1
        d_mano = 0 if v.mazo else -1
    elif c == C.HORDA:
        d_centro = 1 + (1 if tengo(v, C.MIGA) else 0)
        d_mano = -1 - (1 if tengo(v, C.MIGA) else 0)
    elif c == C.ABUELO:
        if not est:
            d_yo = v.centro
            d_centro = -v.centro
        extra -= w.guardar * VALOR_GUARDAR[C.ABUELO] / 3
    elif c == C.GAVIOTA and v.gaviota_otro:
        # Contra otro: le cambio su zona por el centro. Me conviene si él tiene más que el centro.
        if not (est or (t in v.blanca and v.zonas[t] > 0)):
            dif = v.zonas[t] - v.centro
            dano += dif * peso(t)
            d_centro = dif
    elif c == C.GAVIOTA:
        bloqueada = est or (yo in v.blanca and v.zonas[yo] > 0)
        if not bloqueada:
            d_yo = v.centro - v.zonas[yo]
            d_centro = -d_yo
        extra -= w.guardar * VALOR_GUARDAR[C.GAVIOTA] / 3
    elif c == C.CAGADA:
        if v.zonas[t] > 0 and t not in v.blanca:
            d_yo = 1
            dano += 1 * peso(t)
    elif c == C.ESTATUA:
        # Bloquea a todos: útil si hay migas y no puedo cogerlas yo.
        extra += (0.15 * v.centro) if not tengo_robo else -0.3 * v.centro
    elif c == C.ESCONDITE:
        # En tu turno no tiene efecto: solo merece la pena para cerrar.
        if mano_tras > 0:
            extra -= VALOR_GUARDAR[C.ESCONDITE] + w.cierre
    elif c == C.BLANCA:
        extra += 0.15 * v.zonas[yo]
        if getattr(v, "blanca_total", False):
            extra += 0.3
    elif c == C.CABLE:
        frena += 0.3 * peso(t)
    elif c == C.CACA:
        d_centro = -min(2, v.centro)
    elif c == C.MENSAJERA:
        d_mano = v.tamanos[t] - len(v.mano)  # recibo su mano y le doy la mía (sin la Mensajera)
        frena += (mano_tras - v.tamanos[t]) * cercania(t) * peso(t)
    elif c == C.BANDADA:
        d_mano = -1
    elif c == C.MESA:
        if not est and v.centro > 0:
            p = min(1.0, v.centro / n)
            d_yo = p
            dano -= p * (n - 1)  # los rivales también cogen
            d_centro = -min(v.centro, n)
    elif c == C.LLUVIA:
        d_mano = -2 if mano_tras > 0 else -1
        for j in range(n):
            if j != yo:
                frena -= cercania(j) * peso(j)
    elif c == C.PERRO:
        frena -= cercania(t) * peso(t)
        dano += 0.4 * peso(t)  # le quita una carta que podía ser buena
    elif c == C.COJA:
        if v.mazo:
            frena += cercania(t) * peso(t)
    elif c == C.NINOS:
        d_mano = 0 if v.mazo else -1
        for j in range(n):
            if j != yo:
                frena += cercania(j) * peso(j) * (1 if v.mazo else 0)
    elif c == C.VUELTAS:
        extra += 0.05

    if w.estrategico:
        extra += valor_cierre(v, jug, d_yo, d_mano, dano)
    return (w.migas * d_yo + w.centro * vc * d_centro + w.cierre * (-d_mano)
            + w.ataque * dano + w.frenar * frena + extra + rng.random() * w.ruido)


def ganaria_cerrando(v, d_yo, dano_obj=None):
    """¿Si el vuelo acaba ahora conmigo cerrando, voy primero? En el último vuelo cuenta
    el total (nido + zona); antes, las migas de la mesa en este vuelo."""
    ultimo = v.vuelo == v.vuelos - 1
    def puntos(j):
        return (v.nidos[j] if ultimo else 0) + v.zonas[j]
    mio = puntos(v.yo) + d_yo + v.bonus
    otros = [puntos(j) - (1 if j == dano_obj else 0) for j in range(v.n) if j != v.yo]
    return mio >= max(otros)  # empate: gana quien tiene menos cartas (yo, con 0)


def valor_cierre(v, jug, d_yo, d_mano, dano):
    c, t = jug
    mano_final = len(v.mano) + d_mano
    obj = t if (c == C.CAGADA and d_yo > 0) else None
    if mano_final <= 0:
        return 3.0 if ganaria_cerrando(v, d_yo, obj) else -6.0 - v.penal
    if mano_final == 1:
        resto = list(v.mano)
        resto.remove(c)
        queda = resto[0] if len(resto) == 1 else None
        if ganaria_cerrando(v, d_yo, obj):
            return 0.5
        # me quedaría una sola carta: si se puede jugar, me obligará a cerrar yendo por detrás
        return (-0.3 if queda == C.GRIS else -0.8) * (1 + v.penal / 2)
    return 0.0


class Puntuadora(Estrategia):
    pesos = Pesos()

    def pesos_para(self, v):
        return self.pesos

    def elegir(self, v, legales):
        w = self.pesos_para(v)
        return max(legales, key=lambda j: valorar(v, j, w, self.rng))

    def usar_escondite(self, v, carta, autor):
        if len(v.mano) == 1:
            return True  # (D2) usarlo como última carta cierra el vuelo con bonus
        if carta == C.GAVIOTA:  # variante Gaviota contra otro: me protejo si pierdo migas
            return v.zonas[v.yo] > v.centro and v.yo not in v.blanca
        return self._escondite(v, carta, autor)

    def _escondite(self, v, carta, autor):
        yo = v.yo
        if carta == C.CAGADA:
            return v.zonas[yo] > 0 and yo not in v.blanca
        if carta in (C.PERRO, C.MENSAJERA, C.BANDADA, C.LLUVIA):
            return tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA)
        return False


class Acaparadora(Puntuadora):
    """Maximiza sus migas y guarda Abuelo y Gaviota para cuando haya mucho que coger."""
    nombre = "Acaparadora"
    pesos = Pesos(migas=1.0, centro=1.0, cierre=0.15, ataque=0.4, frenar=0.1, guardar=2.0,
                  estrategico=True)

    def acepta_horda(self, v):
        return tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA)

    def descarte_lluvia(self, v):
        return min(v.mano, key=lambda c: (VALOR_GUARDAR.get(c, 0.5), self.rng.random()))


class Cerradora(Puntuadora):
    """Intenta quedarse sin cartas cuanto antes."""
    nombre = "Cerradora"
    pesos = Pesos(migas=0.3, centro=0.2, cierre=1.5, ataque=0.1, frenar=0.6, guardar=0.0)

    def _escondite(self, v, carta, autor):
        if carta in (C.CONTENEDOR, C.COJA, C.NINOS):
            return True
        if carta == C.MENSAJERA:
            return v.tamanos[autor] - 1 > len(v.mano)
        if carta == C.CABLE:
            return C.GRIS in v.mano
        return False

    def descarte_lluvia(self, v):
        # Suelta primero lo que más le cuesta jugar (grises si el centro está vacío)
        return min(v.mano, key=lambda c: (0 if c == C.GRIS else 1, self.rng.random()))


class Agresiva(Puntuadora):
    """Ataca a quien va ganando."""
    nombre = "Agresiva"
    pesos = Pesos(migas=0.6, centro=0.6, cierre=0.3, ataque=1.2, frenar=0.8, guardar=0.8,
                  lider=3.0, estrategico=True)

    def acepta_horda(self, v):
        return tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA) or voy_ganando(v)

    def _escondite(self, v, carta, autor):
        if carta == C.CAGADA:
            return v.zonas[v.yo] > 0 and v.yo not in v.blanca
        return carta in (C.PERRO, C.MENSAJERA) and (tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA))


class Equilibrada(Puntuadora):
    """Combina: cierra si va ganando, acapara si va perdiendo, cobra si el vuelo acaba."""
    nombre = "Equilibrada"

    def pesos_para(self, v):
        ganando = voy_ganando(v)
        urgente = cerca_del_cierre(v) <= 2  # el vuelo puede acabar pronto
        if ganando:
            w = Pesos(migas=1.0, centro=0.8, cierre=1.0, ataque=0.4, frenar=0.6, guardar=1.0,
                      lider=2.0, estrategico=True)
        else:
            w = Pesos(migas=1.0, centro=1.0, cierre=0.3, ataque=0.8, frenar=0.6, guardar=2.0,
                      lider=2.5, estrategico=True)
        if urgente:
            w.guardar = 0.0   # cobrar ahora: las migas del centro se pierden al cerrar
            w.frenar *= 1.5
        if v.vuelo == v.vuelos - 1 and ganando:
            w.cierre *= 1.5   # último vuelo y voy delante: acabar
        return w

    def acepta_horda(self, v):
        return tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA) or voy_ganando(v)

    def _escondite(self, v, carta, autor):
        yo = v.yo
        if carta == C.CAGADA:
            return v.zonas[yo] > 0 and yo not in v.blanca
        if voy_ganando(v) and carta in (C.CONTENEDOR, C.COJA, C.NINOS):
            return True
        if carta == C.MENSAJERA:
            return v.tamanos[autor] - 1 > len(v.mano) or tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA)
        if carta in (C.PERRO, C.BANDADA, C.LLUVIA):
            return tengo(v, C.ABUELO) or tengo(v, C.GAVIOTA)
        return False


class Novata(Puntuadora):
    """Jugadora con sentido común pero sin planificar: coge migas cuando puede, se defiende
    si la atacan, y por lo demás suelta cartas sin pensar en cuándo cerrar.
    Sirve de rival para medir cuánto se premia saber jugar (formato duplicado)."""
    nombre = "Novata"
    pesos = Pesos(migas=1.0, centro=0.0, cierre=0.3, ataque=0.2, frenar=0.0, guardar=0.0,
                  ruido=0.6)

    def acepta_horda(self, v):
        return self.rng.random() < 0.5


TODAS = [Azar, Acaparadora, Cerradora, Agresiva, Equilibrada]
POR_NOMBRE = {e.nombre: e for e in TODAS + [Novata]}
