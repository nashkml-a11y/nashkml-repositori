"""Genera INFORME.md a partir de los resultados. Separa lo medido de lo interpretado:
este módulo solo escribe cifras; la interpretación está en INTERPRETACION.md (a mano)."""
import math
from pathlib import Path

from . import cartas as C
from . import estrategias as E

NS = [2, 3, 4, 5, 6]

COBERTURA_ESPERADA = (
    ["gris", "turno:roba", "turno:nada", "cable:turno_bloqueado", "cierre:varias_manos",
     "vuelo:cierre", "vuelo:bloqueo", "final:desempate_cartas", "final:empate_compartido",
     "escondite:en_turno", "contenedor:escondido", "panadero:sin_mazo", "horda:acepta",
     "horda:rechaza", "abuelo:estatua", "gaviota:estatua", "gaviota:blanca",
     "gaviota:intercambio", "cagada:blanca", "cagada:sin_migas", "mensajera:ultima_carta",
     "bandada:mano_vacia", "mesa:estatua", "mesa:centro_vacio", "mesa:todos", "mesa:sorteo",
     "lluvia:descarta", "ninos:no_hay_para_todos", "pasar", "cierre:penalizado", "mano:penalizada"]
    + [f"escondite:{c}" for c in sorted(C.ESCONDIBLES)]
)


def num(x, d=1):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "—"
    return f"{x:.{d}f}".replace(".", ",")


def pct(t, d=1):
    """(media, ic, n) -> '12,3 % ± 0,4'"""
    m, ic = t[0], t[1]
    if m is None or math.isnan(m):
        return "—"
    s = f"{num(m * 100, d)} %"
    if ic is not None and not math.isnan(ic):
        s += f" ± {num(ic * 100, d)}"
    return s


def mic(t, d=1):
    m, ic = t[0], t[1]
    s = num(m, d)
    if ic is not None and not math.isnan(ic):
        s += f" ± {num(ic, d)}"
    return s


def combinar(ts):
    """Combina varias (media, ic, n) en una sola, ponderando por n."""
    N = sum(t[2] for t in ts)
    if N == 0:
        return (float("nan"), float("nan"), 0)
    m = sum(t[0] * t[2] for t in ts) / N
    ic = math.sqrt(sum((t[1] * t[2]) ** 2 for t in ts if not math.isnan(t[1]))) / N
    return (m, ic, N)


class Fila:
    def __init__(self, seccion, nombre, umbral, valores, marcas, nota=""):
        self.seccion, self.nombre, self.umbral = seccion, nombre, umbral
        self.valores, self.marcas, self.nota = valores, marcas, nota

    @property
    def problema(self):
        return any(self.marcas.values())


def filas(res, var="v4.2"):
    def R(n, tipo="mezcla", var=var):
        return res[f"{var}|{tipo}|{n}"]["resumen"]

    F = []

    def add(sec, nombre, umbral, fval, fmal, nota=""):
        vals, marcas = {}, {}
        for n in NS:
            v, mal = fval(n), fmal(n)
            vals[n], marcas[n] = v, mal
        F.append(Fila(sec, nombre, umbral, vals, marcas, nota))

    # 1 -----------------------------------------------------------------
    s1 = "1. ¿Se encalla o se eterniza?"
    add(s1, "Turnos por vuelo: media (P5–P95, máx.)", "P95 > 3 × media",
        lambda n: f"{num(R(n)['turnos_vuelo'][0])} ({num(R(n)['turnos_vuelo'][4], 0)}–"
                  f"{num(R(n)['turnos_vuelo'][5], 0)}, {R(n)['turnos_vuelo'][6]})",
        lambda n: R(n)["turnos_vuelo"][5] > 3 * R(n)["turnos_vuelo"][0])
    add(s1, "Turnos por partida: media (P5–P95, máx.)", "informar",
        lambda n: f"{num(R(n)['turnos_partida'][0])} ({num(R(n)['turnos_partida'][4], 0)}–"
                  f"{num(R(n)['turnos_partida'][5], 0)}, {R(n)['turnos_partida'][6]})",
        lambda n: False)
    add(s1, "Minutos estimados por partida: media (P5–P95)", "fuera de 15–30",
        lambda n: f"{num(R(n)['minutos'][0])} ({num(R(n)['minutos'][4])}–{num(R(n)['minutos'][5])})",
        lambda n: not 15 <= R(n)["minutos"][0] <= 30,
        "5 s por turno (dato del autor) y 60 s por preparar cada vuelo (supuesto).")
    add(s1, "Turnos muertos (solo robar o nada)", "> 20 %",
        lambda n: pct(R(n)["muertos"]), lambda n: R(n)["muertos"][0] > 0.20)
    add(s1, "Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador", "> 5 %",
        lambda n: pct(R(n)["racha4"], 2), lambda n: R(n)["racha4"][0] > 0.05)
    add(s1, "Vuelos acabados por bloqueo total", "> 1 %",
        lambda n: pct(R(n)["bloqueo"], 2), lambda n: R(n)["bloqueo"][0] > 0.01)
    ultima = var == "prop"   # en la propuesta, agotar el mazo es un final previsto (última vuelta)
    add(s1, "Vuelos en los que se agota el mazo", "informar" if ultima else "> 1 %",
        lambda n: pct(R(n)["mazo_agotado"], 2),
        lambda n: (not ultima) and R(n)["mazo_agotado"][0] > 0.01,
        "En la propuesta, al robar la última carta se juega una vuelta más y el vuelo acaba: "
        "agotar el mazo es un final previsto, no un atasco. El atasco lo mide «bloqueo total»."
        if ultima else "")

    # 2 -----------------------------------------------------------------
    s2 = "2. ¿Demasiado corto? ¿Se gana sin jugar?"
    add(s2, "Vuelos cerrados por quien no robó ninguna carta", "informar",
        lambda n: pct(R(n)["cierre_sin_robar"]), lambda n: False,
        "Ya no es umbral (decisión del autor): el cierre se controla con la penalización y con pasar.")

    def inicio_iguales(n):
        return combinar([R(n, f"iguales:{e.nombre}")["gana_inicio_partida"] for e in E.TODAS])

    def vinicio_iguales(n):
        return combinar([R(n, f"iguales:{e.nombre}")["gana_vuelo_inicio"] for e in E.TODAS])

    add(s2, "Victorias de quien empieza la partida (estrategias iguales)",
        "se aleja > 5 puntos de 1/N",
        lambda n: f"{pct(inicio_iguales(n))} (igualado {num(100 / n)} %)",
        lambda n: abs(inicio_iguales(n)[0] - 1 / n) > 0.05)
    add(s2, "Vuelos ganados por quien empieza ese vuelo (estrategias iguales)",
        "se aleja > 5 puntos de 1/N",
        lambda n: f"{pct(vinicio_iguales(n))} (igualado {num(100 / n)} %)",
        lambda n: abs(vinicio_iguales(n)[0] - 1 / n) > 0.05)
    add(s2, "Victorias de quien empieza la partida (mezcla)", "se aleja > 5 puntos de 1/N",
        lambda n: pct(R(n)["gana_inicio_partida"]),
        lambda n: abs(R(n)["gana_inicio_partida"][0] - 1 / n) > 0.05)
    add(s2, "Vuelos ganados por quien cierra", "> 60 %",
        lambda n: pct(R(n)["gana_vuelo_cerrador"]), lambda n: R(n)["gana_vuelo_cerrador"][0] > 0.60)
    add(s2, "Peso del bonus de cierre sobre las migas repartidas en el vuelo", "> 40 %",
        lambda n: pct(R(n)["peso_bonus"]), lambda n: R(n)["peso_bonus"][0] > 0.40)

    # 3 -----------------------------------------------------------------
    s3 = "3. ¿Hay decisiones?"
    add(s3, "Turnos con una sola jugada posible (carta + objetivo)", "> 40 %",
        lambda n: pct(R(n)["una_jugada"]), lambda n: R(n)["una_jugada"][0] > 0.40)
    add(s3, "Turnos con un solo tipo de carta jugable", "informar",
        lambda n: pct(R(n)["un_tipo"]), lambda n: False)
    add(s3, "Turnos en los que se juega una Paloma gris", "informar",
        lambda n: pct(R(n)["gris"]), lambda n: False)

    def eqaz(n):
        return R(n, "eq_vs_azar")["pareja"][("Equilibrada", "Azar")]

    add(s3, "Equilibrada contra Azar (enfrentamientos ganados)", "< 60 % o > 90 %",
        lambda n: pct(eqaz(n)), lambda n: not 0.60 <= eqaz(n)[0] <= 0.90)

    def prev(n):
        return R(n, "prev_vs_azar")["pareja"][("Previsora", "Azar")]

    if f"{var}|prev_vs_azar|2" in res:
      add(s3, "Techo de habilidad: Previsora contra Azar (diagnóstico)", "informar",
          lambda n: f"{pct(prev(n))} ({R(n, 'prev_vs_azar')['partidas']} part.)", lambda n: False,
          "Previsora simula el resto del vuelo antes de cada jugada (amigas/previsora.py). "
          "No es una de las cinco estrategias pedidas; sirve para saber si una estrategia "
          "mucho mejor gana mucho más.")

    # 4 -----------------------------------------------------------------
    s4 = "4. ¿Hay tensión hasta el final?"
    add(s4, "Partidas decididas antes del último vuelo", "> 25 %",
        lambda n: f"{pct(R(n)['decidida'])} (umbral ventaja > {num(R(n)['p99_ganancia_vuelo'], 0)})",
        lambda n: R(n)["decidida"][0] > 0.25,
        "Decidida = el líder tras el penúltimo vuelo aventaja al 2.º en más que el P99 de lo que "
        "un jugador gana en un vuelo.")
    add(s4, "El líder tras el penúltimo vuelo gana la partida", "informar",
        lambda n: pct(R(n)["lider_penultimo_gana"]), lambda n: False)
    add(s4, "Remontadas (gana quien iba último a mitad de partida)", "informar",
        lambda n: pct(R(n)["remontada"]), lambda n: False,
        "Ya no es umbral (decisión del autor): lo sustituye la remontada del buen jugador (sección 6).")
    add(s4, "Cambios de líder por partida (máx.)", "informar",
        lambda n: f"{mic(R(n)['cambios_lider'])} ({R(n)['cambios_lider'][3]})", lambda n: False)
    add(s4, "Diferencia final 1.º–2.º: media (mediana, P90)", "informar",
        lambda n: f"{mic(R(n)['margen'])} ({num(R(n)['margen'][3], 0)}, {num(R(n)['margen'][4], 0)})",
        lambda n: False)
    add(s4, "Vuelos en los que una carta da > 50 % de las migas del vuelo", "> 50 %",
        lambda n: pct(R(n)["una_carta"]), lambda n: R(n)["una_carta"][0] > 0.50)
    add(s4, "Partidas en las que nadie coge migas del centro", "> 5 %",
        lambda n: pct(R(n)["sin_centro"], 2), lambda n: R(n)["sin_centro"][0] > 0.05)

    # 5 -----------------------------------------------------------------
    s5 = "5. ¿Es repetitivo?"
    add(s5, "Patrón de vuelo más frecuente", "> 50 %",
        lambda n: f"{num(R(n)['patrones'][0][1] * 100)} % ({' · '.join(R(n)['patrones'][0][0])})",
        lambda n: R(n)["patrones"][0][1] > 0.50,
        "Patrón = cómo acaba el vuelo · carta que más migas dio de golpe · si gana el vuelo quien cierra.")

    # 6 -----------------------------------------------------------------
    if f"{var}|duplicado|2" in res:
        s6 = "6. ¿Cuánto decide saber jugar? (formato duplicado)"
        D = lambda n: res[f"{var}|duplicado|{n}"]["dup"]
        add(s6, "Índice de habilidad (0 % = todo cartas, 100 % = todo juego)", "fuera de 40–60 %",
            lambda n: pct(D(n)["indice"]), lambda n: not 0.40 <= D(n)["indice"][0] <= 0.60,
            "Cada reparto se juega N veces con las mismas cartas; Equilibrada (buena) se sienta cada vez "
            "en un asiento y el resto son Novatas. Índice = (victorias de la buena − 1/N) / (1 − 1/N).")
        add(s6, "Victorias de la buena jugadora (azar puro = 1/N)", "informar",
            lambda n: f"{pct(D(n)['victoria_fuerte'])} (1/N = {num(100 / n, 0)} %)", lambda n: False)
        add(s6, "Remontada: gana yendo última a mitad de partida, buena / novata",
            "buena < 2 × novata",
            lambda n: f"{pct(D(n)['remonta_fuerte'])} / {pct(D(n)['remonta_floja'])}",
            lambda n: D(n)["remonta_fuerte"][0] < 2 * D(n)["remonta_floja"][0])
    return F


def tabla_filas(F, seccion, G=None):
    """Tabla de una sección. Si se da G (filas de la v4.2), cada celda muestra
    "propuesta · v4.2"."""
    out = [f"| Medida | Revisar si | " + " | ".join(f"{n} jug." for n in NS) + " |",
           "|---|---|" + "---|" * len(NS)]
    notas = []
    otra = {g.nombre: g for g in (G or [])}
    for f in F:
        if f.seccion != seccion:
            continue
        g = otra.get(f.nombre)
        celdas = [("⚠ " if f.marcas[n] else "") + str(f.valores[n])
                  + (f" · <sub>v4.2: {'⚠ ' if g.marcas[n] else ''}{g.valores[n]}</sub>" if g else "")
                  for n in NS]
        out.append(f"| {f.nombre} | {f.umbral} | " + " | ".join(celdas) + " |")
        if f.nota:
            notas.append(f"- {f.nombre}: {f.nota}")
    return "\n".join(out + ([""] + notas if notas else []))


def seccion_estrategias(res, var="v4.2"):
    out = []
    for n in NS:
        R = res[f"{var}|mezcla|{n}"]["resumen"]
        nombres = [e.nombre for e in E.TODAS]
        out.append(f"\n**{n} jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) "
                   f"y enfrentamientos (fila gana a columna):\n")
        out.append("| Estrategia | Victorias × N | " + " | ".join(nombres) + " |")
        out.append("|---|---|" + "---|" * len(nombres))
        for a in nombres:
            ve = R["estrategias"].get(a)
            celdas = []
            for b in nombres:
                if a == b:
                    celdas.append("—")
                else:
                    t = R["pareja"].get((a, b))
                    celdas.append(pct(t, 0) if t else "—")
            out.append(f"| {a} | {num(ve[0] * n, 2)} ± {num(ve[1] * n, 2)} | " + " | ".join(celdas) + " |")
    return "\n".join(out)


def dominante(res, var="v4.2"):
    """¿Alguna estrategia gana (IC por encima del 50 %) a todas las demás en todas las mesas?"""
    nombres = [e.nombre for e in E.TODAS]
    salida = {}
    for a in nombres:
        todas = True
        for n in NS:
            R = res[f"{var}|mezcla|{n}"]["resumen"]["pareja"]
            for b in nombres:
                if b != a:
                    t = R.get((a, b))
                    if not t or t[0] - t[1] <= 0.5:
                        todas = False
        salida[a] = todas
    return salida


def seccion_cartas(res, var="v4.2"):
    out = []
    for n in (2, 4, 6):
        R = res[f"{var}|mezcla|{n}"]["resumen"]
        out.append(f"\n**{n} jugadores** (mezcla; victoria de base por jugador: {num(R['cuota_base'] * 100)} %)\n")
        out.append("| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |")
        out.append("|---|---|---|---|---|---|")
        filas_c = sorted(R["cartas"].items(), key=lambda kv: -kv[1]["dif_pp"])
        for c, d in filas_c:
            sin = d["sin_efecto"]
            marca_sin = "⚠ " if (c != C.GRIS and sin > 0.5) else ""
            marca_dif = "⚠ " if abs(d["dif_pp"]) > 15 else ""
            sin_txt = "por diseño" if c == C.GRIS else f"{marca_sin}{num(sin * 100)} %"
            todos = "—" if c == C.GRIS else f"{num(d['sin_efecto_todos'] * 100)} %"
            out.append(f"| {C.NOMBRE[c]} | {num(d['por_partida'], 2)} | {sin_txt} | {todos} | "
                       f"{pct(d['ganar'])} | {marca_dif}{num(d['dif_pp'], 1)} |")
    return "\n".join(out)


def problemas_cartas(res, var="v4.2"):
    sin, dif = set(), set()
    for n in NS:
        R = res[f"{var}|mezcla|{n}"]["resumen"]
        for c, d in R["cartas"].items():
            if c != C.GRIS and d["sin_efecto"] > 0.5:
                sin.add((c, n, d["sin_efecto"]))
            if abs(d["dif_pp"]) > 15:
                dif.add((c, n, d["dif_pp"]))
    return sin, dif


def seccion_variantes(res):
    out = ["\n### 2 Palomas grises → 2 Abuelos (mezcla)\n",
           "| Medida | " + " | ".join(f"{n} jug. v4.2 → variante" for n in NS) + " |",
           "|---|" + "---|" * len(NS)]
    medidas = [
        ("Turnos por vuelo", lambda R: num(R["turnos_vuelo"][0])),
        ("Minutos por partida", lambda R: num(R["minutos"][0])),
        ("Una carta da > 50 % del vuelo", lambda R: pct(R["una_carta"], 0)),
        ("Gana el vuelo quien cierra", lambda R: pct(R["gana_vuelo_cerrador"], 0)),
        ("Peso del bonus", lambda R: pct(R["peso_bonus"], 0)),
        ("Nadie coge del centro", lambda R: pct(R["sin_centro"], 1)),
        ("Remontadas", lambda R: pct(R["remontada"], 0)),
        ("Decididas antes del último vuelo", lambda R: pct(R["decidida"], 0)),
        ("Turnos con una sola jugada", lambda R: pct(R["una_jugada"], 0)),
        ("Turnos con Paloma gris", lambda R: pct(R["gris"], 0)),
        ("Abuelo: diferencia de victoria (puntos)",
         lambda R: num(R["cartas"].get(C.ABUELO, {}).get("dif_pp", float("nan")))),
    ]
    for nombre, f in medidas:
        celdas = []
        for n in NS:
            a = res[f"v4.2|mezcla|{n}"]["resumen"]
            b = res[f"abuelos|mezcla|{n}"]["resumen"]
            celdas.append(f"{f(a)} → {f(b)}")
        out.append(f"| {nombre} | " + " | ".join(celdas) + " |")

    out += ["\n### 2 jugadores: 4 vuelos frente a 6\n",
            "| Medida | 4 vuelos (v4.2) | 6 vuelos |", "|---|---|---|"]
    a = res["v4.2|mezcla|2"]["resumen"]
    b = res["6vuelos|mezcla|2"]["resumen"]
    ia = combinar([res[f"v4.2|iguales:{e.nombre}|2"]["resumen"]["gana_inicio_partida"] for e in E.TODAS])
    ib = combinar([res[f"6vuelos|iguales:{e.nombre}|2"]["resumen"]["gana_inicio_partida"] for e in E.TODAS])
    filas_v = [
        ("Minutos por partida", num(a["minutos"][0]), num(b["minutos"][0])),
        ("Turnos por partida", num(a["turnos_partida"][0]), num(b["turnos_partida"][0])),
        ("Gana quien empieza la partida (iguales)", pct(ia), pct(ib)),
        ("Remontadas", pct(a["remontada"]), pct(b["remontada"])),
        ("Decididas antes del último vuelo", pct(a["decidida"]), pct(b["decidida"])),
        ("El líder tras el penúltimo vuelo gana", pct(a["lider_penultimo_gana"]), pct(b["lider_penultimo_gana"])),
        ("Cambios de líder por partida", mic(a["cambios_lider"]), mic(b["cambios_lider"])),
        ("Diferencia final 1.º–2.º", mic(a["margen"]), mic(b["margen"])),
        ("Victorias de Azar × N", num(a["estrategias"]["Azar"][0] * 2, 2), num(b["estrategias"]["Azar"][0] * 2, 2)),
        ("Nadie coge del centro", pct(a["sin_centro"]), pct(b["sin_centro"])),
    ]
    for f in filas_v:
        out.append(f"| {f[0]} | {f[1]} | {f[2]} |")
    return "\n".join(out)


def lista_problemas(F, dom, sin, dif, no_usadas=(), total=0):
    L = []
    for f in F:
        if f.problema:
            ns = [n for n in NS if f.marcas[n]]
            vals = "; ".join(f"{n} jug.: {f.valores[n]}" for n in ns)
            L.append(f"**{f.nombre}** (revisar si {f.umbral}) — en {', '.join(map(str, ns))} jugadores. {vals}.")
    for a, d in dom.items():
        if d:
            L.append(f"**{a} gana a todas las demás estrategias en todas las mesas** "
                     "(enfrentamientos > 50 % con el margen de error incluido).")
    if sin:
        agrup = {}
        for c, n, v in sorted(sin):
            agrup.setdefault(c, []).append(f"{n} jug. {num(v * 100, 0)} %")
        L.append("**Cartas sin efecto en más del 50 % de sus usos**: "
                 + "; ".join(f"{C.NOMBRE[c]} ({', '.join(v)})" for c, v in agrup.items()) + ".")
    if dif:
        agrup = {}
        for c, n, d in sorted(dif):
            agrup.setdefault(c, []).append(f"{n} jug. {num(d, 0)}")
        L.append("**Cartas cuya relación con ganar se aleja > 15 puntos**: "
                 + "; ".join(f"{C.NOMBRE[c]} ({', '.join(v)})" for c, v in agrup.items())
                 + ". Es una correlación, no una causa.")
    if no_usadas:
        L.append(f"**Reglas que no se han activado nunca** en {total:,} partidas: ".replace(",", ".")
                 + ", ".join(f"`{x}`" for x in no_usadas) + ".")
    return L


def generar(res, meta, ruta, interpretacion=None, reglas=None):
    from . import config
    from .experimentos import RUTAS
    cfgp = config.cargar(RUTAS["prop"])
    cfgv = config.cargar(RUTAS["v4.2"])
    F = filas(res, "prop")
    G = filas(res, "v4.2")
    dom, domv = dominante(res, "prop"), dominante(res, "v4.2")
    sin, dif = problemas_cartas(res, "prop")
    sinv, difv = problemas_cartas(res, "v4.2")
    cob, raros = {}, {}
    for v in res.values():
        for k, c in v["resumen"]["cobertura"].items():
            cob[k] = cob.get(k, 0) + c
        if v.get("variante") == "prop":
            for k, c in v["resumen"]["raros"].items():
                raros[k] = raros.get(k, 0) + c
    no_usadas = [k for k in COBERTURA_ESPERADA if cob.get(k, 0) == 0]
    total = sum(v["partidas"] for v in res.values())

    L = []
    L.append("# ¿Jugamos A-migas? — Informe del simulador\n")
    mil = lambda x: f"{x:,}".replace(",", ".")
    L.append(f"Generado por `python3 -m amigas todo`: {mil(total)} partidas simuladas, semilla base "
             f"{meta['semilla']}, {mil(meta['partidas'])} partidas por caso y {mil(meta.get('repartos', 0))} "
             f"repartos por caso en formato duplicado ({meta['segundos'] / 60:.0f} min de cálculo).\n")
    L.append("**Qué se compara.** La **propuesta** (`config/propuesta.toml`, reglas en la sección 1) es "
             "el juego que se recomienda. El **manual v4.2** (`config/v42.toml`) aparece al lado como "
             "referencia, y las variantes que pedía el encargo están en la sección 7. Las reglas las decide "
             "el autor: la propuesta no cambia el manual por sí sola.\n")
    L.append("**Cómo leerlo.** Las cifras son MEDIDAS: proporción o media con intervalo de confianza al 95 % "
             "(± = margen de error). ⚠ = fuera del umbral de `METRICAS.md`. La interpretación va aparte "
             "(sección 9) y es OPINIÓN. El simulador no mide la diversión.\n")
    L.append("**Mesa de restaurante** depende de reflejos: se resuelve **al azar** (sorteo uniforme, "
             "DUDAS.md n.º 4). **Las estrategias son programas**, no personas: lo que depende de cómo se "
             "juega puede cambiar con jugadores reales.\n")

    # 0. Resumen -------------------------------------------------------------
    L.append("## 0. Resumen (medido)\n")
    L.append("| | " + " | ".join(f"{n} jug." for n in NS) + " |")
    L.append("|---|" + "---|" * len(NS))
    Rp = lambda n, t="mezcla": res[f"prop|{t}|{n}"]["resumen"]
    Rv = lambda n, t="mezcla": res[f"v4.2|{t}|{n}"]["resumen"]
    L.append("| Cartas en el mazo (propuesta · v4.2) | " + " | ".join(
        f"{cfgp.para(n).total_cartas} · {cfgv.para(n).total_cartas}" for n in NS) + " |")
    L.append("| Vuelos | " + " | ".join(f"{cfgp.num_vuelos(n)} · {cfgv.num_vuelos(n)}" for n in NS) + " |")
    L.append("| Minutos por partida | " + " | ".join(
        f"{num(Rp(n)['minutos'][0], 0)} · {num(Rv(n)['minutos'][0], 0)}" for n in NS) + " |")
    L.append("| **Índice de habilidad** (objetivo ~50 %) | " + " | ".join(
        f"**{num(res[f'prop|duplicado|{n}']['dup']['indice'][0] * 100, 0)} %** · {num(res[f'v4.2|duplicado|{n}']['dup']['indice'][0] * 100, 0)} %"
        for n in NS) + " |")
    L.append("| Gana el vuelo quien cierra | " + " | ".join(
        f"{num(Rp(n)['gana_vuelo_cerrador'][0] * 100, 0)} % · {num(Rv(n)['gana_vuelo_cerrador'][0] * 100, 0)} %" for n in NS) + " |")
    pp = lista_problemas(F, dom, sin, dif)
    pv = lista_problemas(G, domv, sinv, difv)
    L.append(f"\nMedidas fuera de umbral: **propuesta {len(pp)}**, manual v4.2 {len(pv)} "
             "(contadas con los mismos umbrales).\n")

    # 1. Reglas ---------------------------------------------------------------
    L.append("## 1. Reglas propuestas (cambios sobre el manual v4.2)\n")
    L.append(reglas or "_Ver PROPUESTA.md._")

    # 2. Problemas ------------------------------------------------------------
    L.append("\n## 2. Problemas detectados en la propuesta (medido)\n")
    pp_full = lista_problemas(F, dom, sin, dif, no_usadas, total)
    L += [f"{i}. {x}" for i, x in enumerate(pp_full, 1)] or ["Ninguna medida supera su umbral."]
    L.append("\n**En el manual v4.2**, con los mismos umbrales:\n")
    L += [f"- {x}" for x in pv] or ["- Ninguna."]
    L.append("\n### Casos raros contados en la propuesta (medido)\n")
    nombres_raros = {
        "cierre_penalizado": "Cierres penalizados (cerrar sin ir primero)",
        "pases": "Veces que alguien pasa robando 2",
        "mano_penalizada": "Jugadores que devuelven migas por acabar el vuelo con cartas de más",
        "escondite_ultima_carta": "Escondite usado como última carta: cierra quien se esconde",
        "perro_cierra_al_objetivo": "Perro deja sin cartas a su objetivo, que cierra",
        "varias_manos_vacias": "Varias manos vacías a la vez al resolver un efecto",
    }
    for k2, txt in nombres_raros.items():
        L.append(f"- {txt}: " + f"{raros.get(k2, 0):,}".replace(",", ".") + " veces.")

    # 3. Lo que funciona -----------------------------------------------------
    L.append("\n## 3. Lo que funciona en la propuesta (medido, dentro del umbral en todas las mesas)\n")
    for f in F:
        if not f.problema and f.umbral != "informar":
            L.append(f"- **{f.nombre}** (revisar si {f.umbral}): "
                     + "; ".join(f"{n} jug. {f.valores[n]}" for n in NS) + ".")
    L.append("- **Contradicciones**: ninguna partida ha llegado a un caso no cubierto por el manual, "
             "DUDAS.md o la propuesta, ni ha roto los invariantes (número exacto de cartas del mazo; migas "
             "constantes y cada movimiento con su motivo), comprobados en cada turno.")
    if not any(dom.values()):
        L.append("- **Ninguna estrategia gana a todas las demás en todas las mesas.**")

    # 4. Tablas -------------------------------------------------------------
    L.append("\n## 4. Tablas completas (medido; mezcla de estrategias salvo que se indique)\n")
    L.append("Cada celda: **propuesta** · <sub>v4.2</sub>.\n")
    for sec in dict.fromkeys(f.seccion for f in F):
        L.append(f"\n### {sec}\n")
        L.append(tabla_filas(F, sec, G))
    L.append("\n**Formato duplicado, 2 jugadores, propuesta** — "
             + " · ".join(f"{k}: {num(v * 100, 0)} %" for k, v in res["prop|duplicado|2"]["dup"]["tipos"].items()))
    L.append("\n### Patrones de vuelo más frecuentes (propuesta)\n")
    for n in NS:
        pats = Rp(n)["patrones"][:3]
        L.append(f"- {n} jug.: " + "; ".join(f"{' · '.join(p)} {num(s * 100)} %" for p, s in pats))

    # 5. Estrategias ---------------------------------------------------------
    L.append("\n## 5. Estrategias en la propuesta (medido)\n")
    L.append(seccion_estrategias(res, "prop"))
    L.append("\n**Equilibrada contra Azar** (asientos alternos): " + "; ".join(
        f"{n} jug. {pct(Rp(n, 'eq_vs_azar')['pareja'][('Equilibrada', 'Azar')])}" for n in NS) + ".")

    # 6. Cartas -------------------------------------------------------------
    L.append("\n## 6. Cartas en la propuesta (medido)\n")
    L.append("\"Sin efecto\" se mide sin contar a Azar; el umbral se aplica a esa columna. "
             "\"Gana quien la jugó\" es una **correlación**. Con 4–6 jugadores no aparecen las cartas "
             "retiradas del mazo.\n")
    L.append(seccion_cartas(res, "prop"))

    # 7. Variantes del encargo ----------------------------------------------
    L.append("\n## 7. Variantes pedidas en el encargo (medido, sobre el manual v4.2)\n")
    L.append(seccion_variantes(res))

    # 8. Cobertura -----------------------------------------------------------
    L.append("\n## 8. Cobertura de reglas (medido, todas las partidas)\n")
    L.append(", ".join(f"`{k}` {cob.get(k, 0)}" for k in COBERTURA_ESPERADA))

    L.append("\n## 9. Interpretación (OPINIÓN, no medido)\n")
    L.append(interpretacion or "_Pendiente._")

    L.append("\n## 10. Límites del simulador\n")
    L.append("- No mide diversión, humor ni ambiente de mesa; tampoco si quitar cartas resta variedad que se eche de menos.\n"
             "- Las estrategias son heurísticas; la habilidad se mide con dos de ellas (Equilibrada y Novata).\n"
             "- Los minutos usan 5 s por turno (dato del autor) y 60 s por vuelo para recoger y repartir (supuesto).\n"
             "- Mesa de restaurante va por sorteo, no por reflejos.\n"
             "- Las reglas que el manual no cierra siguen DUDAS.md.\n"
             "- Datos brutos de la búsqueda de la propuesta: carpeta `analisis/` (no es otro informe).")
    Path(ruta).write_text("\n".join(L) + "\n", encoding="utf-8")
