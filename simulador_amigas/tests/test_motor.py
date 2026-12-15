"""Pruebas del motor: una por carta y por interacción (Estatua, Paloma blanca,
Escondite, Cable y manos vacías por efecto), más invariantes y reproducibilidad."""
import random
from collections import Counter

import pytest

from amigas import cartas as C
from amigas import config, estrategias as E
from amigas.motor import Juego, Jugada, InvarianteRota, partida

CFG = config.cargar()


class Guion(E.Estrategia):
    """Estrategia de prueba: juega lo que se le indica."""
    nombre = "Guion"

    def __init__(self, rng=None, jugadas=(), escondite=False, horda=True, lluvia=None,
                 orden=None):
        super().__init__(rng or random.Random(0))
        self.jugadas = list(jugadas)
        self.escondite = escondite
        self.horda = horda
        self.lluvia = lluvia
        self.orden = orden
        self.preguntas_escondite = []

    def elegir(self, v, legales):
        if self.jugadas:
            j = self.jugadas.pop(0)
            assert j in legales, f"{j} no es legal: {legales}"
            return j
        return legales[0]

    def usar_escondite(self, v, carta, autor):
        self.preguntas_escondite.append(carta)
        return self.escondite

    def acepta_horda(self, v):
        return self.horda

    def orden_horda(self, v):
        return self.orden or super().orden_horda(v)

    def descarte_lluvia(self, v):
        if self.lluvia and self.lluvia in v.mano:
            return self.lluvia
        return v.mano[0]


def mesa(manos, mazo=(), centro=0, zonas=None, nidos=None, activo=0, ests=None, semilla=1):
    """Monta una situación concreta respetando 71 cartas y las migas totales."""
    n = len(manos)
    ests = ests or [Guion() for _ in range(n)]
    g = Juego(CFG, ests, semilla)
    g.preparar_vuelo()
    g.manos = [list(m) for m in manos]
    g.mazo = list(mazo)
    usadas = Counter(g.mazo)
    for m in g.manos:
        usadas.update(m)
    resto = Counter(CFG.mazo) - usadas
    assert not (usadas - Counter(CFG.mazo)), "más cartas de las que hay en el mazo"
    g.descarte = list(resto.elements())
    g._descarte_cnt = Counter(g.descarte)
    g.en_juego, g.activos = [], []
    zonas = zonas or [0] * n
    nidos = nidos or [0] * n
    g.migas["centro"] = centro
    for j in range(n):
        g.migas[("zona", j)] = zonas[j]
        g.migas[("nido", j)] = nidos[j]
    g.migas["reserva"] = g.total_fichas - centro - sum(zonas) - sum(nidos)
    g.activo = g.inicio_vuelo = activo
    g.comprobar_invariantes()
    return g


def jugar(g, carta, objetivo=None):
    """El jugador activo juega `carta` en un turno completo. Devuelve si el vuelo terminó."""
    g.est[g.activo].jugadas = [Jugada(carta, objetivo)]
    return g.turno()


G, M = C.GRIS, C.MIGA

# ------------------------------------------------------------------ mazo


def test_mazo_71_cartas():
    assert CFG.total_cartas == 71
    assert CFG.mazo[C.GRIS] == 24 and CFG.mazo[C.MIGA] == 21
    assert sum(v for k, v in CFG.mazo.items() if k not in (G, M)) == 26
    assert len(CFG.mazo) == 22


def test_vuelos_por_jugadores():
    assert [CFG.num_vuelos(n) for n in range(2, 7)] == [4, 3, 4, 5, 6]


# ------------------------------------------------------- jugadas legales


def test_gris_necesita_miga_en_el_centro():
    g = mesa([[G, G], [G, G]], mazo=[M])
    assert g.legales(0) == []
    g = mesa([[G, G], [G, G]], centro=1)
    assert g.legales(0) == [Jugada(G)]


def test_regla_de_oro_sin_jugada_roba_y_termina():
    g = mesa([[G, G], [G, G]], mazo=[M, C.ABUELO])
    assert not g.turno()
    assert sorted(g.manos[0]) == sorted([G, G, C.ABUELO])  # roba y no juega la robada
    assert g.activo == 1


def test_sin_mazo_no_roba():
    g = mesa([[G, G], [G, M]], mazo=[])
    g.turno()
    assert len(g.manos[0]) == 2


def test_objetivo_otro_jugador_nunca_uno_mismo():
    g = mesa([[C.CAGADA, G], [G], [G]])
    assert {j.objetivo for j in g.legales(0)} == {1, 2}


def test_especial_siempre_jugable_sin_efecto():
    g = mesa([[C.ABUELO, G], [G, G]])
    assert Jugada(C.ABUELO) in g.legales(0)
    jugar(g, C.ABUELO)
    assert g.r.sin_efecto[C.ABUELO] == 1


# ------------------------------------------------------------ cada carta


def test_gris_no_tiene_efecto():
    g = mesa([[G, G], [G, G]], centro=2)
    jugar(g, G)
    assert g.centro == 2 and g.zona(0) == 0


def test_paloma_con_miga():
    g = mesa([[M, G], [G, G]])
    jugar(g, M)
    assert g.centro == 1 and g.zona(0) == 0


def test_boda():
    g = mesa([[C.BODA, G], [G, G]], centro=1)
    jugar(g, C.BODA)
    assert g.centro == 3


def test_contenedor_siguiente_roba_dos():
    g = mesa([[C.CONTENEDOR, G], [G, G], [G, G]], mazo=[M, M, M])
    jugar(g, C.CONTENEDOR)
    assert g.centro == 3 and len(g.manos[1]) == 4 and len(g.manos[2]) == 2


def test_contenedor_con_mazo_corto():
    g = mesa([[C.CONTENEDOR, G], [G, G]], mazo=[M])
    jugar(g, C.CONTENEDOR)
    assert len(g.manos[1]) == 3


def test_panadero():
    g = mesa([[C.PANADERO, G], [G, G]], mazo=[C.ABUELO])
    jugar(g, C.PANADERO)
    assert g.centro == 1 and sorted(g.manos[0]) == sorted([G, C.ABUELO]) and g.activo == 1


def test_panadero_sin_mazo_solo_miga():
    g = mesa([[C.PANADERO, G], [G, G]])
    jugar(g, C.PANADERO)
    assert g.centro == 1 and g.manos[0] == [G]


def test_horda_orden_elegido_y_rechazos():
    ests = [Guion(orden=[2, 0, 1]), Guion(horda=False), Guion()]
    g = mesa([[C.HORDA, M, G], [M, G], [M, M, G]], ests=ests)
    jugar(g, C.HORDA)
    assert g.centro == 2                       # J1 y J3 aceptan, J2 no
    assert g.manos[0] == [G] and g.manos[1] == [M, G] and g.manos[2] == [M, G]


def test_abuelo():
    g = mesa([[C.ABUELO, G], [G, G]], centro=5)
    jugar(g, C.ABUELO)
    assert g.centro == 0 and g.zona(0) == 5


def test_gaviota_intercambio():
    g = mesa([[C.GAVIOTA, G], [G, G]], centro=5, zonas=[2, 0])
    jugar(g, C.GAVIOTA)
    assert g.zona(0) == 5 and g.centro == 2


def test_gaviota_con_centro_vacio_pierdes_tus_migas():
    g = mesa([[C.GAVIOTA, G], [G, G]], centro=0, zonas=[3, 0])
    jugar(g, C.GAVIOTA)
    assert g.zona(0) == 0 and g.centro == 3


def test_cagada():
    g = mesa([[C.CAGADA, G], [G, G]], zonas=[0, 2])
    jugar(g, C.CAGADA, 1)
    assert g.zona(0) == 1 and g.zona(1) == 1


def test_cagada_objetivo_sin_migas():
    g = mesa([[C.CAGADA, G], [G, G]], zonas=[0, 0])
    jugar(g, C.CAGADA, 1)
    assert g.zona(0) == 0 and g.r.sin_efecto[C.CAGADA] == 1


def test_cagada_no_toca_el_nido():
    g = mesa([[C.CAGADA, G], [G, G]], zonas=[0, 0], nidos=[0, 9])
    jugar(g, C.CAGADA, 1)
    assert g.nido(1) == 9 and g.zona(0) == 0


def test_caca_quita_hasta_dos():
    g = mesa([[C.CACA, G], [G, G]], centro=5)
    jugar(g, C.CACA)
    assert g.centro == 3
    g = mesa([[C.CACA, G], [G, G]], centro=1)
    jugar(g, C.CACA)
    assert g.centro == 0


def test_mensajera():
    g = mesa([[C.MENSAJERA, G, C.ABUELO], [M, M, M, M]])
    jugar(g, C.MENSAJERA, 1)
    assert g.manos[0] == [M, M, M, M] and sorted(g.manos[1]) == sorted([G, C.ABUELO])
    assert g.vista(0).conocidos[1] == Counter([G, C.ABUELO])


def test_bandada():
    g = mesa([[C.BANDADA, C.ABUELO], [M]])
    jugar(g, C.BANDADA, 1)
    assert g.manos[0] == [M] and g.manos[1] == [C.ABUELO]


def test_mesa_hay_para_todos():
    g = mesa([[C.MESA, G], [G, G], [G, G]], centro=5)
    jugar(g, C.MESA)
    assert [g.zona(j) for j in range(3)] == [1, 1, 1] and g.centro == 2


def test_mesa_sorteo_reproducible_y_equitativo():
    cuenta = Counter()
    for s in range(3000):
        g = mesa([[C.MESA, G], [G, G], [G, G], [G, G]], centro=1, semilla=s)
        jugar(g, C.MESA)
        ganador = [j for j in range(4) if g.zona(j) == 1]
        assert len(ganador) == 1 and g.centro == 0
        cuenta[ganador[0]] += 1
        g2 = mesa([[C.MESA, G], [G, G], [G, G], [G, G]], centro=1, semilla=s)
        jugar(g2, C.MESA)
        assert g2.zona(ganador[0]) == 1        # misma semilla, mismo sorteo
    for j in range(4):
        assert abs(cuenta[j] / 3000 - 0.25) < 0.035   # sin ventaja por asiento ni por lanzar


def test_lluvia_todos_descartan_su_eleccion():
    ests = [Guion(lluvia=G), Guion(lluvia=C.ABUELO), Guion()]
    g = mesa([[C.LLUVIA, G, M], [C.ABUELO, G], [M, G]], ests=ests)
    jugar(g, C.LLUVIA)
    assert g.manos[0] == [M] and g.manos[1] == [G] and g.manos[2] == [G]


def test_perro():
    g = mesa([[C.PERRO, G], [C.ABUELO, M]])
    jugar(g, C.PERRO, 1)
    assert len(g.manos[1]) == 1


def test_coja():
    g = mesa([[C.COJA, G], [G]], mazo=[M])
    jugar(g, C.COJA, 1)
    assert sorted(g.manos[1]) == sorted([G, M]) and g.manos[0] == [G]


def test_ninos_orden_horario_desde_quien_juega():
    g = mesa([[C.NINOS, G], [G], [G]], mazo=[C.ABUELO, M], activo=0)  # se roba del final
    jugar(g, C.NINOS)
    assert g.manos[0] == [G, M] and g.manos[1] == [G, C.ABUELO] and g.manos[2] == [G]


def test_vueltas_solo_lo_ve_quien_juega():
    g = mesa([[C.VUELTAS, G], [C.ABUELO, M], [G]])
    jugar(g, C.VUELTAS, 1)
    assert g.vista(0).conocidos[1] == Counter([C.ABUELO, M])
    assert g.vista(2).conocidos[1] == Counter()
    g.manos[1].remove(C.ABUELO)  # simula que lo juega
    g._quitar_conocido(1, C.ABUELO)
    assert g.vista(0).conocidos[1] == Counter([M])


def test_vista_no_expone_manos_ajenas():
    g = mesa([[G], [C.ABUELO]])
    v = g.vista(0)
    assert v.mano == [G] and v.tamanos == [1, 1]
    assert not hasattr(v, "manos")


# ----------------------------------------------------------------- Estatua


def test_estatua_bloquea_abuelo_gaviota_mesa_y_a_quien_la_lanza():
    for carta in (C.ABUELO, C.GAVIOTA, C.MESA):
        g = mesa([[C.ESTATUA, carta, G], [G, G, G]], centro=4, zonas=[1, 0])
        jugar(g, C.ESTATUA)
        jugar(g, G)               # J2 puede jugar gris: hay migas
        assert C.ESTATUA in g.en_juego
        jugar(g, carta)           # J1 en su siguiente turno: la Estatua ya ha terminado
        assert C.ESTATUA not in g.en_juego
    # Lanzada por un rival, bloquea al que juega
    g = mesa([[C.ABUELO, G], [C.ESTATUA, G]], centro=4, activo=1)
    jugar(g, C.ESTATUA)
    jugar(g, C.ABUELO)
    assert g.zona(0) == 0 and g.centro == 4


def test_estatua_gaviota_sin_efecto_aunque_centro_vacio():
    g = mesa([[C.GAVIOTA, G], [C.ESTATUA, G]], centro=0, zonas=[3, 0], activo=1)
    jugar(g, C.ESTATUA)
    jugar(g, C.GAVIOTA)
    assert g.zona(0) == 3


def test_estatua_permite_anadir_y_quitar():
    g = mesa([[M, C.CACA, G], [C.ESTATUA, G, G]], centro=1, activo=1)
    jugar(g, C.ESTATUA)
    jugar(g, M)
    assert g.centro == 2
    g.activo = 0
    jugar(g, C.CACA)
    assert g.centro == 0


def test_estatua_dura_hasta_el_siguiente_turno_del_lanzador():
    g = mesa([[C.ESTATUA, G, G], [C.ABUELO, G, G], [C.ABUELO, G, G]], centro=3)
    jugar(g, C.ESTATUA)
    jugar(g, C.ABUELO)            # J2 bloqueado
    assert g.zona(1) == 0
    jugar(g, G)                   # J3
    jugar(g, G)                   # J1: termina la Estatua al empezar
    assert not g.estatua_activa()
    jugar(g, G)                   # J2
    jugar(g, C.ABUELO)            # J3 ya puede
    assert g.zona(2) == 3


# ----------------------------------------------------------- Paloma blanca


def test_blanca_protege_de_cagada():
    g = mesa([[C.BLANCA, G], [C.CAGADA, G]], zonas=[3, 0])
    jugar(g, C.BLANCA)
    jugar(g, C.CAGADA, 0)
    assert g.zona(0) == 3 and g.zona(1) == 0


def _activar_blanca(g, dueno):
    from amigas.motor import Activo
    g.activos.append(Activo(C.BLANCA, dueno))
    g.en_juego.append(C.BLANCA)
    g.descarte.remove(C.BLANCA)
    g._descarte_cnt[C.BLANCA] -= 1


def test_blanca_impide_tu_gaviota_si_tienes_migas():
    g = mesa([[C.GAVIOTA, G], [G, G]], centro=5, zonas=[2, 0])
    _activar_blanca(g, 0)
    g.jugar(0, Jugada(C.GAVIOTA))
    assert g.zona(0) == 2 and g.centro == 5


def test_blanca_permite_gaviota_si_no_tienes_migas():
    g = mesa([[C.GAVIOTA, C.ABUELO, G], [G, G]], centro=5, zonas=[0, 0])
    _activar_blanca(g, 0)
    g.jugar(0, Jugada(C.GAVIOTA))
    assert g.zona(0) == 5


def test_blanca_no_protege_cartas():
    g = mesa([[C.BLANCA, G], [C.PERRO, G]], zonas=[3, 0])
    jugar(g, C.BLANCA)
    jugar(g, C.PERRO, 0)
    assert g.r.causa == ["cierre"] and g.r.cerrador == [0]


def test_blanca_termina_al_empezar_tu_turno():
    g = mesa([[C.BLANCA, G, G], [C.CAGADA, C.CAGADA, G]], zonas=[3, 0], centro=1)
    jugar(g, C.BLANCA)
    jugar(g, C.CAGADA, 0)
    jugar(g, G)               # J1: la Blanca termina al empezar este turno
    jugar(g, C.CAGADA, 0)
    assert g.zona(0) == 2


# ---------------------------------------------------------------- Escondite


@pytest.mark.parametrize("carta,objetivo", [
    (C.CAGADA, 1), (C.CABLE, 1), (C.MENSAJERA, 1), (C.BANDADA, 1), (C.PERRO, 1),
    (C.COJA, 1), (C.VUELTAS, 1), (C.LLUVIA, None), (C.NINOS, None), (C.CONTENEDOR, None),
])
def test_escondite_protege_contra_lista(carta, objetivo):
    ests = [Guion(), Guion(escondite=True), Guion()]
    g = mesa([[carta, G], [C.ESCONDITE, M, M], [G, G]], mazo=[G, G, G, G], zonas=[0, 2, 0],
             ests=ests)
    jugar(g, carta, objetivo)
    assert ests[1].preguntas_escondite == [carta]
    assert sorted(g.manos[1]) == [M, M]           # se descartó el Escondite y nada más
    assert g.zona(1) + g.nido(1) == 2              # (Lluvia cierra el vuelo: pasa al nido)
    assert not g.cable_sobre(1)


def test_escondite_no_se_ofrece_fuera_de_la_lista():
    for carta in (C.ABUELO, C.MESA, C.HORDA, C.BODA, C.ESTATUA, C.CACA, C.GAVIOTA):
        ests = [Guion(), Guion(escondite=True)]
        g = mesa([[carta, G], [C.ESCONDITE, M]], centro=3, ests=ests)
        jugar(g, carta)
        assert ests[1].preguntas_escondite == []


def test_escondite_solo_protege_a_quien_lo_usa():
    ests = [Guion(), Guion(escondite=True), Guion()]
    g = mesa([[C.NINOS, G], [C.ESCONDITE, M], [G]], mazo=[M, M, M], ests=ests)
    jugar(g, C.NINOS)
    assert len(g.manos[1]) == 1 and len(g.manos[2]) == 2 and len(g.manos[0]) == 2


def test_escondite_en_tu_turno_sin_efecto():
    g = mesa([[C.ESCONDITE, G], [G, G]])
    assert Jugada(C.ESCONDITE) in g.legales(0)
    jugar(g, C.ESCONDITE)
    assert g.r.sin_efecto[C.ESCONDITE] == 1 and g.manos[0] == [G]


def test_escondite_no_vale_contra_tu_propia_carta():
    ests = [Guion(escondite=True), Guion()]
    g = mesa([[C.LLUVIA, C.ESCONDITE, G], [G, G]], ests=ests)
    jugar(g, C.LLUVIA)
    assert ests[0].preguntas_escondite == []


def test_escondite_contra_mensajera_no_hay_intercambio():
    ests = [Guion(), Guion(escondite=True)]
    g = mesa([[C.MENSAJERA, G, G], [C.ESCONDITE, M]], ests=ests)
    jugar(g, C.MENSAJERA, 1)
    assert g.manos[0] == [G, G] and g.manos[1] == [M]


def test_escondite_como_ultima_carta_cierra_el_vuelo():
    # (D2) J2 se esconde con su última carta: cierra antes que J1 aunque Lluvia vacíe a J1
    ests = [Guion(), Guion(escondite=True)]
    g = mesa([[C.LLUVIA, G], [C.ESCONDITE]], ests=ests)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [1]
    assert g.nido(1) == 2


# ---------------------------------------------------------------- Cable


def test_cable_bloquea_grises_solo_el_siguiente_turno():
    g = mesa([[C.CABLE, G, G], [G, M, G]], centro=1)
    jugar(g, C.CABLE, 1)
    assert g.legales(1) == [Jugada(M)]
    jugar(g, M)
    assert not g.cable_sobre(1)
    jugar(g, G)
    assert Jugada(G) in g.legales(1)


def test_cable_sin_otra_opcion_roba_y_termina():
    g = mesa([[C.CABLE, G, G], [G, G]], centro=1, mazo=[M])
    jugar(g, C.CABLE, 1)
    assert not g.turno()
    assert sorted(g.manos[1]) == sorted([G, G, M])
    assert C.CABLE in g.descarte


def test_cable_cuenta_como_util_solo_si_bloquea():
    g = mesa([[C.CABLE, G, G], [M, M]], centro=1)
    jugar(g, C.CABLE, 1)
    jugar(g, M)
    assert g.r.sin_efecto[C.CABLE] == 1


# ----------------------------------------------------- manos vacías por efecto


def test_ultima_carta_cierra_con_bonus():
    g = mesa([[M], [G, G]])
    assert jugar(g, M)
    assert g.r.cerrador == [0] and g.nido(0) == 2 and g.migas["centro"] == 0


def test_panadero_ultima_carta_rellena_la_mano_no_cierra():
    g = mesa([[C.PANADERO], [G, G]], mazo=[G])
    assert not jugar(g, C.PANADERO)


def test_panadero_ultima_carta_sin_mazo_cierra():
    g = mesa([[C.PANADERO], [G, G]])
    assert jugar(g, C.PANADERO)


def test_ninos_ultima_carta_no_cierra():
    g = mesa([[C.NINOS], [G], [G]], mazo=[M, M, M])
    assert not jugar(g, C.NINOS)


def test_mensajera_ultima_carta_cierra_el_rival():
    g = mesa([[C.MENSAJERA], [G, M], [G]])
    assert jugar(g, C.MENSAJERA, 1)
    assert g.r.cerrador == [1] and g.nido(1) == 2
    assert g.r.raros["mensajera_ultima_carta_cierra_rival"] == 1


def test_lluvia_vacia_a_varios_cierra_el_primero_horario_desde_quien_juega():
    g = mesa([[C.LLUVIA, G], [G], [G], [G]], activo=0)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [0]   # J1 descarta su gris a la vez que los demás: va primero
    g = mesa([[G], [G, G], [C.LLUVIA, G], [G]], activo=2)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [2]
    g = mesa([[G], [G, G], [C.LLUVIA, G, G], [G]], activo=2)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [3]   # J3 conserva carta; J4 y J1 a la vez: J4 va antes desde J3


def test_lluvia_quien_juega_su_ultima_carta_cierra_primero():
    g = mesa([[C.LLUVIA], [G], [G]], activo=0)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [0]


def test_perro_vacia_al_objetivo_y_cierra():
    g = mesa([[C.PERRO, G], [C.ABUELO]])
    assert jugar(g, C.PERRO, 1)
    assert g.r.cerrador == [1] and g.nido(1) == 2


def test_bandada_mano_vacia_no_intercambia():
    g = mesa([[C.BANDADA], [G, M]])
    assert jugar(g, C.BANDADA, 1)
    assert g.r.cerrador == [0] and sorted(g.manos[1]) == sorted([G, M])


def test_horda_vacia_manos_en_el_orden_elegido():
    ests = [Guion(orden=[2, 1, 0]), Guion(), Guion()]
    g = mesa([[C.HORDA, G], [M], [M]], ests=ests)
    assert jugar(g, C.HORDA)
    assert g.r.cerrador == [2]


# ---------------------------------------------------------- vuelos y final


def test_bloqueo_total_sin_bonus():
    g = mesa([[G, G], [G, G], [G]])
    terminado = False
    for _ in range(3):
        terminado = g.turno()
    assert terminado and g.r.causa == ["bloqueo"] and sum(g.nido(j) for j in range(3)) == 0


def test_fin_de_vuelo_centro_a_reserva_y_zonas_al_nido():
    g = mesa([[M], [G]], centro=4, zonas=[1, 3], nidos=[5, 0])
    jugar(g, M)
    assert g.centro == 0 and g.nido(0) == 5 + 1 + 2 and g.nido(1) == 3
    assert g.zona(0) == 0 and g.zona(1) == 0


def test_rotacion_de_quien_empieza_y_numero_de_vuelos():
    g = partida(CFG, [E.Azar] * 3, 11)
    ini = g.r.inicio
    assert len(ini) == 3
    assert ini[1] == (ini[0] + 1) % 3 and ini[2] == (ini[1] + 1) % 3
    g = partida(CFG, [E.Azar] * 2, 11)
    assert len(g.r.inicio) == 4


def test_desempate_menos_cartas_y_empate_compartido():
    g = mesa([[G], [G, G]])
    g.migas[("nido", 0)] = 5
    g.migas[("nido", 1)] = 5
    g.migas["reserva"] -= 10
    g._final()
    assert g.ganadores == [0]
    g.manos = [[G], [G]]
    g._final()
    assert g.ganadores == [0, 1]


# ------------------------------------------------------------- invariantes


def test_invariante_detecta_migas_sin_explicacion():
    g = mesa([[M, G], [G, G]])
    antes = dict(g.migas)
    g._delta = Counter()
    g.migas["centro"] += 1
    g.migas["reserva"] -= 1          # suma constante, pero sin pasar por mover()
    with pytest.raises(InvarianteRota):
        g.comprobar_invariantes(antes)


def test_invariante_detecta_carta_perdida():
    g = mesa([[M, G], [G, G]])
    g.manos[0].pop()
    with pytest.raises(InvarianteRota):
        g.comprobar_invariantes()


def test_partidas_completas_con_invariantes_en_cada_turno():
    rng = random.Random(5)
    for s in range(400):
        n = 2 + s % 5
        cl = [rng.choice(E.TODAS) for _ in range(n)]
        g = partida(CFG, cl, s)   # comprobar=True: invariantes en cada turno
        assert g.terminado
        assert sum(g.nido(j) for j in range(n)) + g.migas["reserva"] == g.total_fichas


def test_reproducible_con_la_misma_semilla():
    cl = [E.Equilibrada, E.Azar, E.Agresiva, E.Cerradora]
    a = partida(CFG, cl, 42, registro_texto=True)
    b = partida(CFG, cl, 42, registro_texto=True)
    assert a.texto == b.texto
    c = partida(CFG, cl, 43, registro_texto=True)
    assert a.texto != c.texto


# ------------------------------------------- variantes de reglas (apagadas en v4.2)

def _cfg(**reglas):
    import dataclasses
    return dataclasses.replace(CFG, reglas=reglas)


def _mesa_cfg(cfg, *a, **k):
    global CFG
    viejo = CFG
    CFG = cfg
    try:
        return mesa(*a, **k)
    finally:
        CFG = viejo


def test_variante_mano_por_jugadores():
    import dataclasses
    cfg = dataclasses.replace(CFG, cartas_por_mano={2: 6, 3: 6, 4: 5, 5: 5, 6: 4})
    g = partida(cfg, [E.Azar] * 2, 3)
    assert cfg.mano(2) == 6 and cfg.mano(6) == 4
    g = Juego(cfg, [E.Azar(random.Random(0)) for _ in range(6)], 1)
    g.preparar_vuelo()
    assert all(len(m) == 4 for m in g.manos)


def test_variante_cagada_centro():
    g = _mesa_cfg(_cfg(cagada_centro=True), [[C.CAGADA, G], [G, G]], zonas=[0, 0], centro=3)
    jugar(g, C.CAGADA, 1)
    assert g.zona(0) == 1 and g.centro == 2


def test_variante_mensajera_ultima_no_intercambia():
    g = _mesa_cfg(_cfg(mensajera_ultima=True), [[C.MENSAJERA], [G, M]])
    assert jugar(g, C.MENSAJERA, 1)
    assert g.r.cerrador == [0] and sorted(g.manos[1]) == sorted([G, M])


def test_variante_blanca_total_protege_sin_gastar_carta():
    from amigas.motor import Activo
    g = _mesa_cfg(_cfg(blanca_total=True), [[C.PERRO, G], [C.ABUELO, M]])
    g.activos.append(Activo(C.BLANCA, 1))
    g.en_juego.append(C.BLANCA)
    g.descarte.remove(C.BLANCA)
    g._descarte_cnt[C.BLANCA] -= 1
    jugar(g, C.PERRO, 1)
    assert sorted(g.manos[1]) == sorted([C.ABUELO, M])


def test_variante_estatua_grises():
    g = _mesa_cfg(_cfg(estatua_grises=True), [[C.ESTATUA, G, G], [G, C.ABUELO, G]], centro=3)
    jugar(g, C.ESTATUA)
    assert Jugada(G) not in g.legales(1)
    jugar(g, C.ABUELO)            # el centro ya no está bloqueado
    assert g.zona(1) == 3


def test_variante_cable_palomas():
    g = _mesa_cfg(_cfg(cable_palomas=True), [[C.CABLE, G, G], [G, M, C.ABUELO]], centro=1)
    jugar(g, C.CABLE, 1)
    assert g.legales(1) == [Jugada(C.ABUELO)]


def test_variante_ultima_no_gris():
    g = _mesa_cfg(_cfg(ultima_no_gris=True), [[G], [G, G]], centro=2, mazo=[M])
    assert g.legales(0) == []
    assert not g.turno()
    assert len(g.manos[0]) == 2


def test_variante_inicio_ultimo():
    import dataclasses
    cfg = dataclasses.replace(CFG, reglas={"inicio_ultimo": True})
    for s in range(30):
        g = partida(cfg, [E.Azar] * 4, s)
        for v in range(1, 4):
            nidos = g.r.nidos_tras_vuelo[v - 1]
            assert nidos[g.r.inicio[v]] == min(nidos)


def test_variante_centro_reparto():
    g = _mesa_cfg(_cfg(centro_reparto=True), [[M], [G], [G]], centro=6)
    assert jugar(g, M)                      # centro 7: 2 para cada uno y 1 a la reserva
    assert [g.nido(j) for j in range(3)] == [2 + 2, 2, 2]


def test_variante_blanca_miga():
    g = _mesa_cfg(_cfg(blanca_miga=True), [[C.BLANCA, G], [G, G]], centro=3)
    jugar(g, C.BLANCA)
    assert g.zona(0) == 1 and g.centro == 2


def test_ultima_carta_sin_efecto_cuenta_como_cierre():
    g = mesa([[C.ESCONDITE], [G, G]])
    assert jugar(g, C.ESCONDITE)
    assert g.r.sin_efecto[C.ESCONDITE] == 0


def test_variante_estatua_palomas():
    g = _mesa_cfg(_cfg(estatua_palomas=True), [[C.ESTATUA, G, G], [G, M, C.ABUELO]], centro=3)
    jugar(g, C.ESTATUA)
    assert g.legales(1) == [Jugada(C.ABUELO)]


def test_variante_miga_tope():
    g = _mesa_cfg(_cfg(miga_tope=2), [[M, G], [G, G]], centro=2)
    assert g.legales(0) == [Jugada(G)]
    g = _mesa_cfg(_cfg(miga_tope=2), [[M, G], [G, G]], centro=1)
    assert Jugada(M) in g.legales(0)


def test_variante_gris_minimo():
    g = _mesa_cfg(_cfg(gris_minimo=2), [[G, G], [G, G]], centro=1)
    assert g.legales(0) == []


def test_variante_cierre_penal_si_no_va_primero():
    g = _mesa_cfg(_cfg(cierre_penal=2), [[G], [G, G]], zonas=[1, 5], centro=1)
    assert jugar(g, G)
    assert g.r.ganancia[-1] == [0, 5]            # sin bonus y pierde lo que tenía (máx. 2)
    assert g.r.raros["cierre_penalizado"] == 1


def test_variante_cierre_penal_no_afecta_si_va_primero():
    g = _mesa_cfg(_cfg(cierre_penal=2), [[G], [G, G]], zonas=[4, 5], centro=1)
    assert jugar(g, G)
    assert g.r.ganancia[-1] == [4 + CFG.bonus(2), 5]


def test_variante_cierre_ajeno_sin_bonus():
    g = _mesa_cfg(_cfg(cierre_ajeno_sin_bonus=True, cierre_penal=2),
                  [[C.LLUVIA, G, G], [G]], zonas=[0, 1], centro=1)
    assert jugar(g, C.LLUVIA)
    assert g.r.cerrador == [1] and g.r.ganancia[-1][1] == 1   # ni bonus ni penalización


def test_ajuste_mazo_por_jugadores():
    import dataclasses
    cfg = dataclasses.replace(CFG, ajuste_mazo={6: {C.PERRO: -1, C.ABUELO: +1}})
    assert cfg.para(4) is cfg
    g = Juego(cfg, [E.Azar(random.Random(0)) for _ in range(6)], 1)
    assert g.cfg.mazo[C.PERRO] == 0 and g.cfg.mazo[C.ABUELO] == CFG.mazo[C.ABUELO] + 1
    partida(cfg, [E.Azar] * 6, 5)          # invariantes con el mazo ajustado


def test_variante_gaviota_contra_otro():
    g = _mesa_cfg(_cfg(gaviota_otro=True), [[C.GAVIOTA, G], [G, G]], centro=1, zonas=[0, 4])
    assert Jugada(C.GAVIOTA, 1) in g.legales(0) and Jugada(C.GAVIOTA) not in g.legales(0)
    jugar(g, C.GAVIOTA, 1)
    assert g.zona(1) == 1 and g.centro == 4 and g.zona(0) == 0


def test_variante_gaviota_contra_otro_escondite_y_blanca():
    g = _mesa_cfg(_cfg(gaviota_otro=True), [[C.GAVIOTA, G], [C.ESCONDITE, G, G]], centro=1, zonas=[0, 4],
                  ests=[Guion(), Guion(escondite=True)])
    jugar(g, C.GAVIOTA, 1)
    assert g.zona(1) == 4 and g.centro == 1
    g = _mesa_cfg(_cfg(gaviota_otro=True), [[C.GAVIOTA, G], [G, G]], centro=1, zonas=[0, 4])
    _activar_blanca(g, 1)
    jugar(g, C.GAVIOTA, 1)
    assert g.zona(1) == 4 and g.r.cobertura["gaviota:blanca"] == 1


def test_variante_banca_cada_y_centro_persiste():
    g = _mesa_cfg(_cfg(banca_cada=3, centro_persiste=True), [[C.ABUELO], [G, G]], centro=4, zonas=[1, 2])
    g.vuelo = 0
    assert jugar(g, C.ABUELO)            # cierra el vuelo 1 de 3: nada pasa al nido
    assert g.zona(0) == 5 + CFG.bonus(2) and g.nido(0) == 0 and g.zona(1) == 2
    g.preparar_vuelo()
    assert g.zona(0) == 5 + CFG.bonus(2)  # la zona sigue en el vuelo siguiente
    g.comprobar_invariantes()


def test_variante_mazo_ultima_vuelta():
    # J1 roba la última carta (no puede jugar): luego J2, J1 tienen un último turno y el vuelo acaba.
    g = _mesa_cfg(_cfg(mazo_ultima_vuelta=True), [[G, G], [M, G, G]], mazo=[G], centro=0)
    assert not g.turno()                 # J1 roba la última
    assert g._ultima_vuelta == 2
    assert not g.turno()                 # J2: último turno
    assert g.turno()                     # J1: último turno -> fin del vuelo
    assert g.r.cerrador == [None] and g.r.causa == ["mazo"]


def test_variante_pasar_limite_de_mano():
    cfg = _cfg(pasar=2, pasar_limite=8)
    g = _mesa_cfg(cfg, [[G] * 6, [G]], mazo=[G] * 5, centro=1)
    assert Jugada(C.PASAR) in g.legales(0)
    g = _mesa_cfg(cfg, [[G] * 7, [G]], mazo=[G] * 5, centro=1)
    assert Jugada(C.PASAR) not in g.legales(0)


def test_variante_pasar_no_seguido():
    g = _mesa_cfg(_cfg(pasar=2, pasar_no_seguido=True), [[G, G], [M, M, M]], mazo=[G] * 6, centro=1)
    assert jugar(g, C.PASAR) is False and len(g.manos[0]) == 4
    assert jugar(g, M) is False
    assert Jugada(C.PASAR) not in g.legales(0)      # acaba de pasar
    assert jugar(g, G) is False
    assert jugar(g, M) is False
    assert Jugada(C.PASAR) in g.legales(0)          # ya jugó entre medias


@pytest.mark.parametrize("modo,quita", [("exceso", 8 - CFG.mano(2)), ("todas", 5)])
def test_variante_mano_penal(modo, quita):
    g = _mesa_cfg(_cfg(mano_penal=modo), [[G], [G] * 8], zonas=[0, 5], centro=1)
    assert jugar(g, G)
    assert g.r.ganancia[-1][1] == 5 - min(quita, 5)   # la zona empezó en 5 (montada a mano)
    assert g.r.raros["mano_penalizada"] == 1
