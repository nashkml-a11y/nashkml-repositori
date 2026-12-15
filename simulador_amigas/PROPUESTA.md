# Propuesta de cambios de reglas (sobre el manual v4.2)

**Esto no cambia las reglas base.** `config/v42.toml` sigue siendo el manual v4.2. La propuesta vive en `config/propuesta.toml` y la decide el autor.

Para reproducirla: `python3 -m amigas todo --config config/propuesta.toml` (o `partida --config config/propuesta.toml ...`).
Medido con 10.000 partidas por caso, de 2 a 6 jugadores (`amigas/buscar.py`).

## Los cambios, en lenguaje de reglamento

**Reparto y estructura**
1. **Cartas por mano:** 6 con 2, 3, 5 y 6 jugadores; 5 con 4 jugadores.
2. **Vuelos:** 6 con 2 y 3 jugadores, 4 con 4, y 3 con 5 y 6.
3. **Bonus de cierre:** 0 con 2 jugadores; +1 con 3 o más.
4. **Al cerrar, el centro se reparte** a partes iguales entre todos los jugadores. Lo que sobra vuelve a la reserva.
5. **Cada vuelo, a partir del 2.º, lo empieza quien tiene menos migas en el nido.** Si hay empate, el primero a la izquierda de quien empezó el vuelo anterior.
6. **No se puede cerrar con una Paloma gris:** no se puede jugar como última carta.
7. **2 Palomas grises → 2 Abuelos** (22 grises, 4 Abuelos; siguen siendo 71 cartas).

**Cartas que casi nunca tenían efecto**
8. **Paloma blanca:** coges 1 miga del centro y, hasta tu próximo turno, no puedes perder migas y ninguna carta de otro jugador te afecta (como un Escondite que no se gasta).
9. **Cagada en el hombro:** si el elegido no tiene migas, coges 1 del centro.
10. **Estatua llena de cacas:** hasta tu próximo turno, nadie puede jugar Palomas, ni grises ni con miga. Ya no bloquea el centro.
11. **En el cable de luz:** el elegido no puede jugar Palomas, ni grises ni con miga, en su próximo turno.
12. **Paloma mensajera:** si era tu última carta, no hay intercambio y cierras tú.

## Antes y después (medido; ⚠ = fuera de umbral)

| Medida | Revisar si | v4.2 (2 / 3 / 4 / 5 / 6 jug.) | Propuesta (2 / 3 / 4 / 5 / 6 jug.) |
|---|---|---|---|
| Turnos por vuelo: media (P5–P95, máx.) | P95 > 3 × media | 9,5 / 13,1 / 16,7 / 20,4 / 24,1 | 12,9 / 17,3 / 18,0 / 26,3 / 30,9 |
| Minutos estimados por partida: media (P5–P95) | fuera de 15–30 | ⚠10,3 / ⚠9,5 / 15,2 / 22,0 / ⚠30,1 | 18,9 / 23,3 / 16,0 / 16,1 / 18,5 |
| Turnos muertos (solo robar o nada) | > 20 % | 2,1 % / 1,3 % / 1,1 % / 0,9 % / 0,9 % | 6,5 % / 4,9 % / 5,4 % / 4,2 % / 4,3 % |
| Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador | > 5 % | 0,13 % / 0,01 % / 0,00 % / 0,00 % / 0,00 % | 0,14 % / 0,01 % / 0,01 % / 0,00 % / 0,00 % |
| Vuelos acabados por bloqueo total | > 1 % | 0,00 % / 0,00 % / 0,00 % / 0,00 % / 0,00 % | 0,00 % / 0,00 % / 0,00 % / 0,00 % / 0,00 % |
| Vuelos en los que se agota el mazo | > 1 % | 0,00 % / 0,00 % / 0,00 % / 0,00 % / 0,00 % | 0,00 % / 0,00 % / 0,00 % / 0,00 % / 0,00 % |
| Vuelos cerrados por quien no robó ninguna carta | > 30 % | ⚠71,5 % / ⚠74,7 % / ⚠71,2 % / ⚠64,5 % / ⚠58,0 % | ⚠53,5 % / ⚠58,3 % / ⚠63,1 % / ⚠53,2 % / ⚠45,5 % |
| Victorias de quien empieza la partida (estrategias iguales) | se aleja > 5 puntos de 1/N | 48,1 % / 33,0 % / 24,2 % / 20,5 % / 16,8 % | 49,2 % / 33,7 % / 24,3 % / 19,3 % / 16,7 % |
| Vuelos ganados por quien empieza ese vuelo (estrategias iguales) | se aleja > 5 puntos de 1/N | ⚠62,3 % / ⚠46,7 % / ⚠37,2 % / ⚠30,0 % / ⚠23,8 % | 48,5 % / 34,4 % / 25,9 % / 20,3 % / 17,1 % |
| Victorias de quien empieza la partida (mezcla) | se aleja > 5 puntos de 1/N | 49,0 % / 32,8 % / 25,6 % / 20,4 % / 16,7 % | 49,3 % / 32,8 % / 25,1 % / 20,0 % / 16,5 % |
| Vuelos ganados por quien cierra | > 60 % | ⚠90,0 % / ⚠77,5 % / ⚠65,1 % / 54,0 % / 44,9 % | 51,5 % / 51,2 % / 41,2 % / 29,5 % / 24,1 % |
| Peso del bonus (+2) sobre las migas repartidas en el vuelo | > 40 % | ⚠75,8 % / ⚠63,4 % / ⚠53,1 % / ⚠43,7 % / 36,4 % | 0,0 % / 15,5 % / 16,8 % / 10,8 % / 9,2 % |
| Turnos con una sola jugada posible (carta + objetivo) | > 40 % | 29,6 % / 24,1 % / 21,9 % / 20,2 % / 18,9 % | 25,2 % / 21,3 % / 22,4 % / 19,0 % / 18,3 % |
| Equilibrada contra Azar (enfrentamientos ganados) | < 60 % o > 90 % | 63,7 % / 62,8 % / 65,7 % / 68,4 % / 69,9 % | 73,4 % / 78,4 % / 71,9 % / 71,7 % / 71,5 % |
| Partidas decididas antes del último vuelo | > 25 % | 14,6 % / 3,2 % / 6,5 % / 7,5 % / 10,4 % | 13,4 % / 12,8 % / 6,6 % / 3,0 % / 3,4 % |
| Remontadas (gana quien iba último a mitad de partida) | < 10 % | 16,5 % / 29,0 % / 11,2 % / 12,0 % / ⚠5,4 % | 18,3 % / 12,4 % / 10,5 % / 18,3 % / 17,4 % |
| Vuelos en los que una carta da > 50 % de las migas del vuelo | > 50 % | 12,9 % / 21,1 % / 26,6 % / 31,4 % / 33,3 % | 23,0 % / 15,0 % / 21,0 % / 15,2 % / 13,6 % |
| Partidas en las que nadie coge migas del centro | > 5 % | ⚠7,27 % / 3,88 % / 0,28 % / 0,00 % / 0,00 % | 0,02 % / 0,00 % / 0,00 % / 0,00 % / 0,00 % |
| Patrón de vuelo más frecuente | > 50 % | ⚠51,6 % / 34,4 % / 22,7 % / 21,7 % / 24,7 % | 22,4 % / 25,9 % / 31,0 % / 40,8 % / 45,7 % |

Sin efecto (sin contar a Azar), propuesta, peor caso entre 2 y 6 jug.:
- Paloma blanca: 37 %
- Cagada en el hombro: 37 %
- Estatua llena de cacas: 17 %
- Escondite: 27 %
- En el cable de luz: 18 %
- Caca en el parabrisas: 44 %
- Mesa de restaurante: 45 %
- Horda de palomas: 16 %
- Abuelo del banco: 11 %
- Gaviota atracadora: 10 %

Equilibrada sube de 63–70 % a 72–78 % contra Azar: la habilidad pesa más.

## Lo que sigue fuera de umbral y por qué

1. **Vuelos cerrados por quien no robó ninguna carta: 46–63 % (umbral 30 %).** Ningún cambio lo ha bajado del 45 %. Este umbral lo propuse yo como señal de "vuelo demasiado corto / se gana sin jugar", y esas dos cosas ya se cumplen por otras medidas: quien cierra gana el vuelo un 24–52 % de las veces (antes 45–90 %) y los vuelos duran 13–31 turnos. Hay reglas que obligarían a robar antes de cerrar y cumplirían el número, pero sería maquillar la medida sin mejorar el juego. **Opinión:** sustituir esta medida por "quien cierra gana el vuelo" (que ya está) y quitarla.
2. **"Acaparadora domina a todas": gana el 52–66 % de sus enfrentamientos.** Contra Equilibrada solo el 52 % y contra Agresiva el 52–56 %. Con 10.000 partidas cualquier ventaja, por pequeña que sea, queda fuera del margen de error, y mi criterio ("por encima del 50 % con el margen incluido") la cuenta como dominio. "Domina claramente", lo que pedía la instrucción, no es eso. **Propuesta:** fijar el umbral en "gana más del 55 % a todas las demás"; con él, ninguna domina. Por cierto, que acumular migas gane a correr a cerrar es justo lo que dice el lema del manual.

## Cuidado

- **Son 12 cambios.** No sé cuáles son imprescindibles: no he probado a quitarlos de uno en uno. Es el siguiente paso si interesa un reglamento más corto.
- **Las estrategias son bots.** Una regla nueva puede tener trucos que los bots no ven; los cambios de cartas habría que probarlos en mesa.
- **Los minutos siguen dependiendo del supuesto de 10 s por turno.**
- **Durante la búsqueda corregí tres cosas de la medición; no son cambios de reglas:**
  - "Sin efecto" ya no cuenta las jugadas de Azar, que juega cartas al tuntún.
  - Jugar tu última carta y cerrar con ella cuenta como efecto.
  - Los bots ya no gastan el Escondite en su turno salvo para cerrar.

  Las cifras de v4.2 de la tabla son de la simulación anterior.

## Añadido: pasar y penalización por cerrar sin ir primero (diciembre 2026)

Ya están en `config/propuesta.toml`. La tabla "Antes y después" de arriba es **anterior** a estos dos cambios: hay que regenerarla.

- **Pasar**: en tu turno puedes no jugar y robar 2 cartas, si queda mazo. Sirve para no tener que cerrar sin ir ganando.
- **Cerrar sin ir primero** (como en Cabo o Skyjo): si vacías tu mano en tu turno y, contando el bonus, no eres quien más migas tiene (en el último vuelo cuenta el total), no cobras bonus y pierdes 2 migas de tu zona, que vuelven a la reserva.

Índice de habilidad medido en formato duplicado (Equilibrada contra Novata, 1.500 repartos, ±IC 95 %):

| | 2 jug. | 4 jug. | 6 jug. |
|---|---|---|---|
| v4.2 | 22,5 ± 2,6 | 19,4 ± 1,4 | 18,0 ± 1,0 |
| propuesta + pasar 2 | 48,9 ± 2,8 | 20,0 ± 1,4 | 16,8 ± 1,0 |
| + penalización 2 | **52,8 ± 2,7** | **22,5 ± 1,4** | **19,5 ± 1,0** |
| + penalización 4 | 53,2 | 22,7 | 19,6 |
| + sin bonus si te vacía otro | igual que sin ello | | |

Con 4–6 jugadores, la habilidad sube con más vuelos, pero también la duración (1.000 repartos, en `analisis/habilidad_vuelos.txt`):

| | vuelos | habilidad | min |
|---|---|---|---|
| 4 jug. | 4 / 6 / 8 | 23 / 28 / 33 % | 17 / 25 / 34 |
| 6 jug. | 3 / 5 / 6 | 19 / 25 / 28 % | 18 / 31 / 37 |

**Interpretación (no medido):** con 4–6 jugadores, ningún cambio probado acerca la habilidad al 50 %. El techo parece venir de que un jugador influye poco cuando hay otros 3–5 jugando contra la mesa. Si es así, hay que aceptar menos habilidad con muchos jugadores o cambiar cómo se interactúa. No lo he demostrado.

## Añadido: mazo según el número de jugadores (diciembre 2026)

**Con 3 o más jugadores** se retiran 2 Contenedores, la Lluvia, la Horda, el Perro y la Mensajera, y se añade 1 Abuelo, con lo que quedan 66 cartas. Con 2 jugadores se juega con las 71. Muchos juegos publicados hacen esto, como 7 Wonders o Sushi Go Party.

Para elegir las cartas, primero quité cada tipo, o añadí una copia, con 4 y 6 jugadores (`analisis/mazo_por_jugadores.txt`). Luego medí las combinaciones (`analisis/mazo_combinado.txt`) y las repetí con repartos nuevos (`analisis/mazo_validar.txt`, `analisis/mazo_3jug.txt`).

Índice de habilidad en formato duplicado, sobre la propuesta con pasar 2 y penalización 2 (1.500 repartos, IC 95 % de ±1–3 puntos):

| jugadores | mazo completo | mazo reducido | min (completo → reducido) |
|---|---|---|---|
| 2 | **51 %** | 65 % | 21 → 23 |
| 3 | 39 % | **55 %** | 25 → 27 |
| 4 | 25 % | **35 %** | 17 → 19 |
| 5 | 22 % | **36 %** | 17 → 19 |
| 6 | 19 % | **35 %** | 18 → 22 |

Con un vuelo más, 4–6 jugadores llegan al 40–42 %, pero la partida dura 23–29 min.

En los umbrales (`analisis/umbrales_mazo.txt`, 2.000 partidas por caso), ninguna medida empeora, excepto los vuelos en los que se agota el mazo con 6 jugadores: pasan del 2,9 % al 4,7 %, y ya estaban fuera de umbral.

**Interpretación (no medido):** las cartas retiradas reparten azar o dan migas a quien juega después. Con muchos jugadores, eso diluye las decisiones. El Abuelo premia elegir el momento. Solo se ha medido con bots, Equilibrada contra Novata.

### Ronda 2 (4–6 jugadores)

Sobre el mazo de 66 cartas probé, para cada tipo, quitar 1 copia o añadir 1 (`analisis/mazo_ronda2.txt`). Casi ningún cambio supera el ruido, así que ese mazo ya estaba cerca del óptimo. Volver a añadir cualquiera de las cartas retiradas baja la habilidad entre 1 y 6 puntos.

Las únicas candidatas eran quitar Mesa, Estatua y Bandada. Juntas, y con repartos nuevos (`analisis/mazo_ronda2_validar.txt`):

| jugadores | 66 cartas | 63 cartas (sin Mesa, Estatua ni Bandada) | min |
|---|---|---|---|
| 4 | 36,8 % | **40,3 %** | 18 |
| 5 | 37,0 % | **41,4 %** | 18 |
| 6 | 35,9 % | **39,5 %** | 21 |

En los umbrales (`analisis/umbrales_mazo2.txt`) ninguna medida empeora, excepto los vuelos en los que se agota el mazo con 6 jugadores, que pasan del 4,7 % al 5,2 %.

**Queda en la propuesta:**
- 2 jugadores: 71 cartas.
- 3 jugadores: 66 cartas.
- 4–6 jugadores: 63 cartas.

**Riesgo no medido:** con 4–6 jugadores quedan 12 tipos de carta especial de los 20 originales. El juego pierde variedad y sorpresa, y el simulador no puede decir si eso lo hace menos divertido. Hay que probarlo con personas.

### Vuelos y duración (con 5 s por turno, dato del autor)

El autor dio dos datos: un jugador tarda de media **5 s en tirar una carta**, y es normal que la partida dure más cuando hay más jugadores. Antes suponía 10 s por turno. El minuto por vuelo para preparar la mesa sigue siendo una suposición mía.

| jugadores | cartas | vuelos | habilidad | min |
|---|---|---|---|---|
| 2 | 71 | 6 | 49 % ± 2,8 | 14 |
| 3 | 66 | 6 | 54 % ± 1,9 | 17 |
| 4 | 63 | **7** | 50 % ± 1,5 | 19 |
| 5 | 63 | **5** | 50 % ± 1,3 | 18 |
| 6 | 63 | **5** | 48 % ± 1,1 | 20 |

Datos en `analisis/vuelos_63_5s.txt`.

Los umbrales están en `analisis/umbrales_final.txt`. Lo que cambia respecto a la tabla anterior:

- **Remontadas:** con 5 y 6 jugadores caen por debajo del 10 % (6–7 %). Es el precio de la habilidad: con más vuelos, ir último a mitad de partida pesa más.
- **Mazo agotado con 6 jugadores:** sigue fuera de umbral (5,4 %).
