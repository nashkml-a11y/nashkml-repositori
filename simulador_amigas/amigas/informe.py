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
     "lluvia:descarta", "ninos:no_hay_para_todos"]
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


def filas(res):
    def R(n, tipo="mezcla", var="v4.2"):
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
        "Supuesto: 10 s por turno y 60 s por preparar cada vuelo (config/v42.toml).")
    add(s1, "Turnos muertos (solo robar o nada)", "> 20 %",
        lambda n: pct(R(n)["muertos"]), lambda n: R(n)["muertos"][0] > 0.20)
    add(s1, "Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador", "> 5 %",
        lambda n: pct(R(n)["racha4"], 2), lambda n: R(n)["racha4"][0] > 0.05)
    add(s1, "Vuelos acabados por bloqueo total", "> 1 %",
        lambda n: pct(R(n)["bloqueo"], 2), lambda n: R(n)["bloqueo"][0] > 0.01)
    add(s1, "Vuelos en los que se agota el mazo", "> 1 %",
        lambda n: pct(R(n)["mazo_agotado"], 2), lambda n: R(n)["mazo_agotado"][0] > 0.01)

    # 2 -----------------------------------------------------------------
    s2 = "2. ¿Demasiado corto? ¿Se gana sin jugar?"
    add(s2, "Vuelos cerrados por quien no robó ninguna carta", "> 30 %",
        lambda n: pct(R(n)["cierre_sin_robar"]), lambda n: R(n)["cierre_sin_robar"][0] > 0.30)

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
    add(s2, "Peso del bonus (+2) sobre las migas repartidas en el vuelo", "> 40 %",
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

    if f"v4.2|prev_vs_azar|2" in res:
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
    add(s4, "Remontadas (gana quien iba último a mitad de partida)", "< 10 %",
        lambda n: pct(R(n)["remontada"]), lambda n: R(n)["remontada"][0] < 0.10)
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
    return F


def tabla_filas(F, seccion):
    out = [f"| Medida | Revisar si | " + " | ".join(f"{n} jug." for n in NS) + " |",
           "|---|---|" + "---|" * len(NS)]
    notas = []
    for f in F:
        if f.seccion != seccion:
            continue
        celdas = [("⚠ " if f.marcas[n] else "") + str(f.valores[n]) for n in NS]
        out.append(f"| {f.nombre} | {f.umbral} | " + " | ".join(celdas) + " |")
        if f.nota:
            notas.append(f"- {f.nombre}: {f.nota}")
    return "\n".join(out + ([""] + notas if notas else []))


def seccion_estrategias(res):
    out = []
    for n in NS:
        R = res[f"v4.2|mezcla|{n}"]["resumen"]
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


def dominante(res):
    """¿Alguna estrategia gana (IC por encima del 50 %) a todas las demás en todas las mesas?"""
    nombres = [e.nombre for e in E.TODAS]
    salida = {}
    for a in nombres:
        todas = True
        for n in NS:
            R = res[f"v4.2|mezcla|{n}"]["resumen"]["pareja"]
            for b in nombres:
                if b != a:
                    t = R.get((a, b))
                    if not t or t[0] - t[1] <= 0.5:
                        todas = False
        salida[a] = todas
    return salida


def seccion_cartas(res):
    out = []
    for n in (2, 4, 6):
        R = res[f"v4.2|mezcla|{n}"]["resumen"]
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


def problemas_cartas(res):
    sin, dif = set(), set()
    for n in NS:
        R = res[f"v4.2|mezcla|{n}"]["resumen"]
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


def generar(res, meta, ruta, interpretacion=None):
    F = filas(res)
    dom = dominante(res)
    sin, dif = problemas_cartas(res)
    cob = {}
    raros = {}
    for v in res.values():
        for k, c in v["resumen"]["cobertura"].items():
            cob[k] = cob.get(k, 0) + c
        for k, c in v["resumen"]["raros"].items():
            raros[k] = raros.get(k, 0) + c
    no_usadas = [k for k in COBERTURA_ESPERADA if cob.get(k, 0) == 0]
    total_partidas = sum(v["partidas"] for v in res.values())

    L = []
    L.append("# Informe del simulador de ¿Jugamos A-migas? (manual v4.2)\n")
    L.append(f"Generado por `python3 -m amigas todo`. {total_partidas:,} partidas simuladas".replace(",", ".")
             + f", semilla base {meta['semilla']}, {meta['partidas']:,} partidas por caso".replace(",", ".")
             + f", {meta['segundos']:.0f} s de cálculo.\n")
    L.append("**Cómo leerlo.** Las cifras son MEDIDAS: proporción o media e intervalo de confianza "
             "al 95 % (± = margen de error). Lo marcado con ⚠ supera el umbral de `METRICAS.md`. "
             "La interpretación está aparte, al final, y es OPINIÓN. El simulador no mide la diversión.\n")
    L.append("**Mesa de restaurante** depende de reflejos: se ha resuelto **al azar** (sorteo uniforme, "
             "DUDAS.md n.º 4). Sus cifras no dicen nada de quién es más rápido.\n")
    L.append("**Las estrategias son programas sencillos**, no personas. Cuando una cifra depende de cómo "
             "juegan (quién gana, qué carta \"funciona\"), puede cambiar con jugadores reales.\n")

    # Problemas ----------------------------------------------------------
    L.append("## 1. Problemas detectados (medido)\n")
    k = 0
    for f in F:
        if f.problema:
            k += 1
            ns = [n for n in NS if f.marcas[n]]
            vals = "; ".join(f"{n} jug.: {f.valores[n]}" for n in ns)
            L.append(f"{k}. **{f.nombre}** (revisar si {f.umbral}) — en {', '.join(map(str, ns))} jugadores. {vals}.")
    for a, d in dom.items():
        if d:
            k += 1
            L.append(f"{k}. **{a} gana a todas las demás estrategias en todas las mesas** "
                     "(enfrentamientos > 50 % con el margen de error incluido).")
    if sin:
        k += 1
        agrup = {}
        for c, n, s in sorted(sin):
            agrup.setdefault(c, []).append(f"{n} jug. {num(s * 100, 0)} %")
        L.append(f"{k}. **Cartas sin efecto en más del 50 % de sus usos**: "
                 + "; ".join(f"{C.NOMBRE[c]} ({', '.join(v)})" for c, v in agrup.items()) + ".")
    if dif:
        k += 1
        agrup = {}
        for c, n, d in sorted(dif):
            agrup.setdefault(c, []).append(f"{n} jug. {num(d, 0)}")
        L.append(f"{k}. **Cartas cuya relación con ganar se aleja > 15 puntos**: "
                 + "; ".join(f"{C.NOMBRE[c]} ({', '.join(v)})" for c, v in agrup.items())
                 + ". Es una correlación, no una causa (ver sección 5).")
    if no_usadas:
        k += 1
        L.append(f"{k}. **Reglas que no se han activado nunca** en {total_partidas} partidas: "
                 + ", ".join(f"`{x}`" for x in no_usadas) + ".")
    if k == 0:
        L.append("Ninguna medida supera su umbral.")

    L.append("\n### Casos raros contados (medido, todas las partidas)\n")
    nombres_raros = {
        "mensajera_ultima_carta_cierra_rival": "Mensajera como última carta: cierra (y cobra el bonus) el rival",
        "escondite_ultima_carta": "Escondite usado como última carta: cierra quien se esconde",
        "perro_cierra_al_objetivo": "Perro deja sin cartas a su objetivo, que cierra y cobra el bonus",
        "varias_manos_vacias": "Varias manos vacías a la vez al resolver un efecto",
    }
    for k2, txt in nombres_raros.items():
        L.append(f"- {txt}: {raros.get(k2, 0)} veces.")

    # Lo que funciona ---------------------------------------------------
    L.append("\n## 2. Lo que funciona (medido, dentro del umbral en todas las mesas)\n")
    for f in F:
        if not f.problema and f.umbral != "informar":
            L.append(f"- **{f.nombre}** (revisar si {f.umbral}): "
                     + "; ".join(f"{n} jug. {f.valores[n]}" for n in NS) + ".")
    L.append("- **Contradicciones**: ninguna partida ha llegado a una situación no cubierta por el manual "
             "o por DUDAS.md, ni ha roto los invariantes (71 cartas; migas constantes y cada movimiento "
             "con su motivo), comprobados en cada turno de cada partida.")
    if not any(dom.values()):
        L.append("- **Ninguna estrategia gana a todas las demás en todas las mesas.**")

    # Tablas -----------------------------------------------------------
    L.append("\n## 3. Tablas completas (medido; mezcla de estrategias salvo que se indique)\n")
    for sec in dict.fromkeys(f.seccion for f in F):
        L.append(f"\n### {sec}\n")
        L.append(tabla_filas(F, sec))
    L.append("\n### Patrones de vuelo más frecuentes\n")
    for n in NS:
        pats = res[f"v4.2|mezcla|{n}"]["resumen"]["patrones"][:3]
        L.append(f"- {n} jug.: " + "; ".join(f"{' · '.join(p)} {num(s * 100)} %" for p, s in pats))

    L.append("\n## 4. Estrategias (medido)\n")
    L.append(seccion_estrategias(res))
    L.append("\n**Contra Azar** (asientos alternos, rotando quién empieza):\n")
    for n in NS:
        R = res[f"v4.2|eq_vs_azar|{n}"]["resumen"]
        P = res[f"v4.2|prev_vs_azar|{n}"]["resumen"]
        L.append(f"- {n} jug.: Equilibrada gana el {pct(R['pareja'][('Equilibrada', 'Azar')])} "
                 f"de sus enfrentamientos con Azar; Previsora (diagnóstico), el "
                 f"{pct(P['pareja'][('Previsora', 'Azar')])}.")

    L.append("\n## 5. Cartas (medido)\n")
    L.append("\"Sin efecto\" se mide sin contar a Azar, que juega cartas al tuntún (p. ej. Escondite "
             "en su turno); el umbral se aplica a esa columna. ")
    L.append("\"Gana quien la jugó\" = cuota de victoria de los jugadores que la jugaron al menos una vez. "
             "Es una **correlación**: quien juega más cartas (porque roba más o dura más) aparece más.\n")
    L.append(seccion_cartas(res))

    L.append("\n## 6. Variantes (medido)\n")
    L.append(seccion_variantes(res))

    L.append("\n## 7. Cobertura de reglas (medido)\n")
    L.append("Veces que se ha activado cada rama de regla, en todas las partidas:\n")
    L.append(", ".join(f"`{k}` {cob.get(k, 0)}" for k in COBERTURA_ESPERADA))

    L.append("\n## 8. Interpretación (OPINIÓN, no medido)\n")
    if interpretacion:
        L.append(interpretacion)
    else:
        L.append("_Pendiente._")

    L.append("\n## 9. Límites del simulador\n")
    L.append("- No mide diversión, humor ni ambiente de mesa.\n"
             "- Las estrategias son heurísticas simples; las personas juegan peor y mejor.\n"
             "- Los minutos son una estimación con un supuesto de segundos por turno.\n"
             "- Mesa de restaurante va por sorteo, no por reflejos.\n"
             "- Las reglas no cerradas por el manual siguen DUDAS.md.")
    Path(ruta).write_text("\n".join(L) + "\n", encoding="utf-8")
