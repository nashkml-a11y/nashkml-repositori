"""Identificadores de cartas y propiedades que dicta el manual v4.2."""

GRIS = "gris"
MIGA = "miga"
BODA = "boda"
CONTENEDOR = "contenedor"
PANADERO = "panadero"
HORDA = "horda"
ABUELO = "abuelo"
GAVIOTA = "gaviota"
CAGADA = "cagada"
ESTATUA = "estatua"
ESCONDITE = "escondite"
BLANCA = "blanca"
CABLE = "cable"
CACA = "caca"
MENSAJERA = "mensajera"
BANDADA = "bandada"
MESA = "mesa"
LLUVIA = "lluvia"
PERRO = "perro"
COJA = "coja"
NINOS = "ninos"
VUELTAS = "vueltas"

NOMBRE = {
    GRIS: "Paloma gris",
    MIGA: "Paloma con miga",
    BODA: "Boda de palomas",
    CONTENEDOR: "Contenedor de basura",
    PANADERO: "Panadero descuidado",
    HORDA: "Horda de palomas",
    ABUELO: "Abuelo del banco",
    GAVIOTA: "Gaviota atracadora",
    CAGADA: "Cagada en el hombro",
    ESTATUA: "Estatua llena de cacas",
    ESCONDITE: "Escondite",
    BLANCA: "Paloma blanca",
    CABLE: "En el cable de luz",
    CACA: "Caca en el parabrisas",
    MENSAJERA: "Paloma mensajera",
    BANDADA: "Bandada en la plaza",
    MESA: "Mesa de restaurante",
    LLUVIA: "Lluvia",
    PERRO: "Perro al ataque",
    COJA: "Paloma coja",
    NINOS: "Niños corriendo",
    VUELTAS: "Palomas dando vueltas",
}

TODAS = list(NOMBRE)

# Cartas que dicen "otro jugador" / "elige otro jugador" (v4.2: nunca tú).
CON_OBJETIVO = frozenset({CAGADA, CABLE, MENSAJERA, BANDADA, PERRO, COJA, VUELTAS})

# Lista cerrada del manual: "Escondite sirve contra ..."
ESCONDIBLES = frozenset({CONTENEDOR, CAGADA, CABLE, MENSAJERA, BANDADA,
                         LLUVIA, PERRO, COJA, NINOS, VUELTAS})

# Efectos que duran: la carta queda visible ("en juego") hasta que terminan.
DURADERAS = frozenset({ESTATUA, BLANCA, CABLE})

# Pseudo-jugada de la variante "pasar" (no es una carta)
PASAR = "pasar"
