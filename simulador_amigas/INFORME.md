# ¿Jugamos A-migas? — Informe del simulador

Generado por `python3 -m amigas todo`: 450.000 partidas simuladas, semilla base 20261213, 10.000 partidas por caso y 2.000 repartos por caso en formato duplicado (18 min de cálculo).

**Qué se compara.** La **propuesta** (`config/propuesta.toml`, reglas en la sección 1) es el juego que se recomienda. El **manual v4.2** (`config/v42.toml`) aparece al lado como referencia, y las variantes que pedía el encargo están en la sección 7. Las reglas las decide el autor: la propuesta no cambia el manual por sí sola.

**Cómo leerlo.** Las cifras son MEDIDAS: proporción o media con intervalo de confianza al 95 % (± = margen de error). ⚠ = fuera del umbral de `METRICAS.md`. La interpretación va aparte (sección 9) y es OPINIÓN. El simulador no mide la diversión.

**Mesa de restaurante** depende de reflejos: se resuelve **al azar** (sorteo uniforme, DUDAS.md n.º 4). **Las estrategias son programas**, no personas: lo que depende de cómo se juega puede cambiar con jugadores reales.

## 0. Resumen (medido)

| | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|
| Cartas en el mazo (propuesta · v4.2) | 71 · 71 | 66 · 71 | 63 · 71 | 63 · 71 | 63 · 71 |
| Vuelos | 6 · 4 | 6 · 3 | 7 · 4 | 5 · 5 | 5 · 6 |
| Minutos por partida | 15 · 7 | 18 · 6 | 21 · 10 | 19 · 13 | 21 · 18 |
| **Índice de habilidad** (objetivo ~50 %) | **50 %** · 21 % | **56 %** · 17 % | **50 %** · 19 % | **51 %** · 19 % | **49 %** · 19 % |
| Gana el vuelo quien cierra | 69 % · 90 % | 68 % · 78 % | 57 % · 65 % | 41 % · 55 % | 34 % · 45 % |

Medidas fuera de umbral: **propuesta 3**, manual v4.2 10 (contadas con los mismos umbrales).

## 1. Reglas propuestas (cambios sobre el manual v4.2)

Son cambios sobre el manual v4.2 y viven en `config/propuesta.toml`. El manual (`config/v42.toml`) no se toca: la decisión es del autor.

**Mazo y reparto según el número de jugadores**

| | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|
| Cartas en el mazo | 71 | 66 | 63 | 63 | 63 |
| Cartas por mano | 6 | 6 | 5 | 6 | 6 |
| Vuelos | 6 | 6 | 7 | 5 | 5 |
| Bonus de cierre | 0 | +1 | +1 | +1 | +1 |

1. **Composición del mazo.** Respecto al manual, 2 Palomas grises pasan a ser Abuelos: quedan 22 grises y 4 Abuelos, y siguen siendo 71 cartas.
   - Con **3 o más jugadores**, se retiran 2 Contenedores de basura, Lluvia, Horda de palomas, Perro al ataque y Paloma mensajera, y se añade un 5.º Abuelo. Quedan 66 cartas.
   - Con **4, 5 o 6 jugadores**, se retiran además Mesa de restaurante, Estatua llena de cacas y Bandada. Quedan 63 cartas.
2. **Al cerrar el vuelo, las migas del centro se reparten** a partes iguales entre todos. Lo que sobra vuelve a la reserva.
3. **Cada vuelo, desde el 2.º, lo empieza quien tiene menos migas en el nido.** Si hay empate, empieza el primero a la izquierda de quien empezó el vuelo anterior.
4. **No se puede cerrar con una Paloma gris**: no se puede jugar como última carta.
5. **Pasar.** En tu turno, en vez de jugar una carta, puedes robar 2 si queda mazo.
6. **Cerrar sin ir primero se paga** (como en Cabo o Skyjo). Si vacías tu mano en tu turno y no eres quien más migas tiene, contando el bonus, no cobras el bonus y devuelves 2 migas de tu zona a la reserva. En el último vuelo cuenta el total, nido más zona. Si te vacía la mano el efecto de otro jugador, cierras sin penalización.

**Cartas que casi nunca tenían efecto**

7. **Paloma blanca.** Coges 1 miga del centro y, hasta tu próximo turno, no puedes perder migas y ninguna carta de otro jugador te afecta, como un Escondite que no se gasta.
8. **Cagada en el hombro.** Si el elegido no tiene migas, coges 1 del centro.
9. **Estatua llena de cacas.** Hasta tu próximo turno nadie puede jugar Palomas, ni grises ni con miga. Ya no bloquea el centro. Solo se usa con 2 o 3 jugadores.
10. **En el cable de luz.** El elegido no puede jugar Palomas, ni grises ni con miga, en su próximo turno.
11. **Paloma mensajera.** Si era tu última carta, no hay intercambio y cierras tú. Solo se usa con 2 jugadores.

**Aclaración del manual** (confirmada por el autor): **Caca en el parabrisas** quita siempre 2 migas del centro, o las que haya si hay menos.


## 2. Problemas detectados en la propuesta (medido)

1. **Vuelos en los que se agota el mazo** (revisar si > 1 %) — en 2, 5, 6 jugadores. 2 jug.: 1,32 % ± 0,09; 5 jug.: 1,41 % ± 0,10; 6 jug.: 5,60 % ± 0,20.
2. **Vuelos ganados por quien cierra** (revisar si > 60 %) — en 2, 3 jugadores. 2 jug.: 69,4 % ± 0,3; 3 jug.: 68,4 % ± 0,3.
3. **Acaparadora gana a todas las demás estrategias en todas las mesas** (enfrentamientos > 50 % con el margen de error incluido).
4. **Reglas que no se han activado nunca** en 450.000 partidas: `gaviota:blanca`.

**En el manual v4.2**, con los mismos umbrales:

- **Minutos estimados por partida: media (P5–P95)** (revisar si fuera de 15–30) — en 2, 3, 4, 5 jugadores. 2 jug.: 7,1 (6,7–7,8); 3 jug.: 6,2 (5,7–6,8); 4 jug.: 9,5 (8,7–10,3); 5 jug.: 13,4 (12,2–14,6).
- **Vuelos ganados por quien empieza ese vuelo (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N) — en 2, 3, 4, 5, 6 jugadores. 2 jug.: 61,5 % ± 0,5 (igualado 50,0 %); 3 jug.: 46,4 % ± 0,5 (igualado 33,3 %); 4 jug.: 36,7 % ± 0,4 (igualado 25,0 %); 5 jug.: 29,1 % ± 0,4 (igualado 20,0 %); 6 jug.: 23,6 % ± 0,3 (igualado 16,7 %).
- **Vuelos ganados por quien cierra** (revisar si > 60 %) — en 2, 3, 4 jugadores. 2 jug.: 90,3 % ± 0,3; 3 jug.: 77,6 % ± 0,4; 4 jug.: 65,2 % ± 0,4.
- **Peso del bonus de cierre sobre las migas repartidas en el vuelo** (revisar si > 40 %) — en 2, 3, 4, 5 jugadores. 2 jug.: 76,4 % ± 0,3; 3 jug.: 63,8 % ± 0,3; 4 jug.: 52,8 % ± 0,3; 5 jug.: 44,0 % ± 0,2.
- **Partidas en las que nadie coge migas del centro** (revisar si > 5 %) — en 2 jugadores. 2 jug.: 7,88 % ± 0,53.
- **Patrón de vuelo más frecuente** (revisar si > 50 %) — en 2 jugadores. 2 jug.: 52,7 % (cierre · ninguna · gana quien cierra).
- **Índice de habilidad (0 % = todo cartas, 100 % = todo juego)** (revisar si fuera de 40–60 %) — en 2, 3, 4, 5, 6 jugadores. 2 jug.: 21,4 % ± 2,3; 3 jug.: 16,9 % ± 1,6; 4 jug.: 19,2 % ± 1,2; 5 jug.: 19,1 % ± 1,0; 6 jug.: 18,8 % ± 0,9.
- **Remontada: gana yendo última a mitad de partida, buena / novata** (revisar si buena < 2 × novata) — en 2, 3 jugadores. 2 jug.: 27,5 % ± 2,4 / 15,0 % ± 1,6; 3 jug.: 21,8 % ± 2,8 / 11,7 % ± 1,5.
- **Cartas sin efecto en más del 50 % de sus usos**: Paloma blanca (2 jug. 100 %, 3 jug. 100 %, 4 jug. 100 %, 5 jug. 100 %, 6 jug. 100 %); En el cable de luz (2 jug. 72 %, 3 jug. 54 %); Cagada en el hombro (2 jug. 86 %, 3 jug. 76 %, 4 jug. 68 %, 5 jug. 60 %, 6 jug. 54 %); Estatua llena de cacas (2 jug. 95 %, 3 jug. 91 %, 4 jug. 88 %, 5 jug. 85 %, 6 jug. 82 %); Mesa de restaurante (2 jug. 51 %).
- **Cartas cuya relación con ganar se aleja > 15 puntos**: Abuelo del banco (3 jug. 16). Es una correlación, no una causa.

### Casos raros contados en la propuesta (medido)

- Cierres penalizados (cerrar sin ir primero): 304.146 veces.
- Veces que alguien pasa robando 2: 3.613.011 veces.
- Escondite usado como última carta: cierra quien se esconde: 17.314 veces.
- Perro deja sin cartas a su objetivo, que cierra: 4.850 veces.
- Varias manos vacías a la vez al resolver un efecto: 3.448 veces.

## 3. Lo que funciona en la propuesta (medido, dentro del umbral en todas las mesas)

- **Turnos por vuelo: media (P5–P95, máx.)** (revisar si P95 > 3 × media): 2 jug. 18,3 (9–44, 117); 3 jug. 23,3 (16–44, 132); 4 jug. 24,0 (17–44, 122); 5 jug. 33,3 (26–51, 137); 6 jug. 39,4 (31–58, 142).
- **Minutos estimados por partida: media (P5–P95)** (revisar si fuera de 15–30): 2 jug. 15,1 (11,8–23,2); 3 jug. 17,6 (14,8–23,2); 4 jug. 21,0 (18,1–26,4); 5 jug. 18,9 (16,8–21,9); 6 jug. 21,4 (19,2–24,7).
- **Turnos muertos (solo robar o nada)** (revisar si > 20 %): 2 jug. 6,8 % ± 0,1; 3 jug. 6,7 % ± 0,1; 4 jug. 6,2 % ± 0,1; 5 jug. 3,9 % ± 0,0; 6 jug. 3,6 % ± 0,0.
- **Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador** (revisar si > 5 %): 2 jug. 0,36 % ± 0,05; 3 jug. 0,28 % ± 0,04; 4 jug. 0,13 % ± 0,03; 5 jug. 0,10 % ± 0,03; 6 jug. 0,25 % ± 0,04.
- **Vuelos acabados por bloqueo total** (revisar si > 1 %): 2 jug. 0,18 % ± 0,03; 3 jug. 0,09 % ± 0,02; 4 jug. 0,04 % ± 0,02; 5 jug. 0,02 % ± 0,01; 6 jug. 0,03 % ± 0,01.
- **Victorias de quien empieza la partida (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 50,3 % ± 1,0 (igualado 50,0 %); 3 jug. 32,9 % ± 0,9 (igualado 33,3 %); 4 jug. 25,1 % ± 0,8 (igualado 25,0 %); 5 jug. 20,0 % ± 0,8 (igualado 20,0 %); 6 jug. 16,6 % ± 0,7 (igualado 16,7 %).
- **Vuelos ganados por quien empieza ese vuelo (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 49,3 % ± 0,3 (igualado 50,0 %); 3 jug. 34,1 % ± 0,3 (igualado 33,3 %); 4 jug. 26,3 % ± 0,3 (igualado 25,0 %); 5 jug. 21,5 % ± 0,3 (igualado 20,0 %); 6 jug. 18,8 % ± 0,3 (igualado 16,7 %).
- **Victorias de quien empieza la partida (mezcla)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 49,3 % ± 1,0; 3 jug. 33,7 % ± 0,9; 4 jug. 25,2 % ± 0,8; 5 jug. 19,9 % ± 0,8; 6 jug. 16,8 % ± 0,7.
- **Peso del bonus de cierre sobre las migas repartidas en el vuelo** (revisar si > 40 %): 2 jug. 0,0 % ± 0,0; 3 jug. 16,0 % ± 0,1; 4 jug. 16,6 % ± 0,1; 5 jug. 11,6 % ± 0,0; 6 jug. 10,0 % ± 0,0.
- **Turnos con una sola jugada posible (carta + objetivo)** (revisar si > 40 %): 2 jug. 0,1 % ± 0,0; 3 jug. 0,0 % ± 0,0; 4 jug. 0,0 % ± 0,0; 5 jug. 0,1 % ± 0,0; 6 jug. 0,3 % ± 0,0.
- **Equilibrada contra Azar (enfrentamientos ganados)** (revisar si < 60 % o > 90 %): 2 jug. 86,5 % ± 0,7; 3 jug. 85,8 % ± 0,5; 4 jug. 79,6 % ± 0,4; 5 jug. 74,0 % ± 0,4; 6 jug. 71,7 % ± 0,3.
- **Partidas decididas antes del último vuelo** (revisar si > 25 %): 2 jug. 6,0 % ± 0,5 (umbral ventaja > 15); 3 jug. 11,0 % ± 0,6 (umbral ventaja > 9); 4 jug. 13,1 % ± 0,7 (umbral ventaja > 8); 5 jug. 7,0 % ± 0,5 (umbral ventaja > 9); 6 jug. 7,3 % ± 0,5 (umbral ventaja > 9).
- **Vuelos en los que una carta da > 50 % de las migas del vuelo** (revisar si > 50 %): 2 jug. 21,7 % ± 0,3; 3 jug. 11,4 % ± 0,3; 4 jug. 17,2 % ± 0,3; 5 jug. 14,7 % ± 0,3; 6 jug. 11,4 % ± 0,3.
- **Partidas en las que nadie coge migas del centro** (revisar si > 5 %): 2 jug. 0,02 % ± 0,03; 3 jug. 0,00 % ± 0,00; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Patrón de vuelo más frecuente** (revisar si > 50 %): 2 jug. 34,8 % (cierre · abuelo · gana quien cierra); 3 jug. 44,2 % (cierre · abuelo · gana quien cierra); 4 jug. 40,5 % (cierre · abuelo · gana quien cierra); 5 jug. 33,1 % (cierre · abuelo · gana otro); 6 jug. 38,8 % (cierre · abuelo · gana otro).
- **Índice de habilidad (0 % = todo cartas, 100 % = todo juego)** (revisar si fuera de 40–60 %): 2 jug. 50,2 % ± 2,5; 3 jug. 56,3 % ± 1,6; 4 jug. 50,0 % ± 1,3; 5 jug. 50,6 % ± 1,1; 6 jug. 49,5 % ± 1,0.
- **Remontada: gana yendo última a mitad de partida, buena / novata** (revisar si buena < 2 × novata): 2 jug. 41,9 % ± 2,9 / 10,0 % ± 1,2; 3 jug. 33,7 % ± 3,9 / 3,8 % ± 0,6; 4 jug. 29,6 % ± 4,1 / 3,5 % ± 0,5; 5 jug. 32,3 % ± 5,1 / 3,1 % ± 0,5; 6 jug. 29,6 % ± 5,4 / 2,5 % ± 0,5.
- **Contradicciones**: ninguna partida ha llegado a un caso no cubierto por el manual, DUDAS.md o la propuesta, ni ha roto los invariantes (número exacto de cartas del mazo; migas constantes y cada movimiento con su motivo), comprobados en cada turno.

## 4. Tablas completas (medido; mezcla de estrategias salvo que se indique)

Cada celda: **propuesta** · <sub>v4.2</sub>.


### 1. ¿Se encalla o se eterniza?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos por vuelo: media (P5–P95, máx.) | P95 > 3 × media | 18,3 (9–44, 117) · <sub>v4.2: 9,4 (7–13, 37)</sub> | 23,3 (16–44, 132) · <sub>v4.2: 12,9 (10–17, 34)</sub> | 24,0 (17–44, 122) · <sub>v4.2: 16,5 (12–22, 34)</sub> | 33,3 (26–51, 137) · <sub>v4.2: 20,2 (14–27, 39)</sub> | 39,4 (31–58, 142) · <sub>v4.2: 23,8 (16–32, 41)</sub> |
| Turnos por partida: media (P5–P95, máx.) | informar | 109,8 (69–206, 427) · <sub>v4.2: 37,7 (32–45, 73)</sub> | 139,7 (106–207, 448) · <sub>v4.2: 38,8 (32–46, 63)</sub> | 168,2 (133–233, 395) · <sub>v4.2: 66,1 (56–76, 89)</sub> | 166,6 (142–203, 285) · <sub>v4.2: 100,8 (87–115, 136)</sub> | 197,1 (170–236, 334) · <sub>v4.2: 142,7 (123–162, 180)</sub> |
| Minutos estimados por partida: media (P5–P95) | fuera de 15–30 | 15,1 (11,8–23,2) · <sub>v4.2: ⚠ 7,1 (6,7–7,8)</sub> | 17,6 (14,8–23,2) · <sub>v4.2: ⚠ 6,2 (5,7–6,8)</sub> | 21,0 (18,1–26,4) · <sub>v4.2: ⚠ 9,5 (8,7–10,3)</sub> | 18,9 (16,8–21,9) · <sub>v4.2: ⚠ 13,4 (12,2–14,6)</sub> | 21,4 (19,2–24,7) · <sub>v4.2: 17,9 (16,2–19,5)</sub> |
| Turnos muertos (solo robar o nada) | > 20 % | 6,8 % ± 0,1 · <sub>v4.2: 2,0 % ± 0,1</sub> | 6,7 % ± 0,1 · <sub>v4.2: 1,3 % ± 0,0</sub> | 6,2 % ± 0,1 · <sub>v4.2: 1,1 % ± 0,0</sub> | 3,9 % ± 0,0 · <sub>v4.2: 0,9 % ± 0,0</sub> | 3,6 % ± 0,0 · <sub>v4.2: 0,9 % ± 0,0</sub> |
| Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador | > 5 % | 0,36 % ± 0,05 · <sub>v4.2: 0,11 % ± 0,03</sub> | 0,28 % ± 0,04 · <sub>v4.2: 0,01 % ± 0,01</sub> | 0,13 % ± 0,03 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,10 % ± 0,03 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,25 % ± 0,04 · <sub>v4.2: 0,00 % ± 0,00</sub> |
| Vuelos acabados por bloqueo total | > 1 % | 0,18 % ± 0,03 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,09 % ± 0,02 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,04 % ± 0,02 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,02 % ± 0,01 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,03 % ± 0,01 · <sub>v4.2: 0,00 % ± 0,00</sub> |
| Vuelos en los que se agota el mazo | > 1 % | ⚠ 1,32 % ± 0,09 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,85 % ± 0,07 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,79 % ± 0,07 · <sub>v4.2: 0,00 % ± 0,00</sub> | ⚠ 1,41 % ± 0,10 · <sub>v4.2: 0,00 % ± 0,00</sub> | ⚠ 5,60 % ± 0,20 · <sub>v4.2: 0,00 % ± 0,00</sub> |

- Minutos estimados por partida: media (P5–P95): 5 s por turno (dato del autor) y 60 s por preparar cada vuelo (supuesto).

### 2. ¿Demasiado corto? ¿Se gana sin jugar?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Vuelos cerrados por quien no robó ninguna carta | informar | 37,1 % ± 0,4 · <sub>v4.2: 72,2 % ± 0,4</sub> | 43,1 % ± 0,4 · <sub>v4.2: 75,4 % ± 0,5</sub> | 48,4 % ± 0,4 · <sub>v4.2: 72,1 % ± 0,4</sub> | 41,1 % ± 0,4 · <sub>v4.2: 65,6 % ± 0,4</sub> | 36,0 % ± 0,4 · <sub>v4.2: 59,3 % ± 0,4</sub> |
| Victorias de quien empieza la partida (estrategias iguales) | se aleja > 5 puntos de 1/N | 50,3 % ± 1,0 (igualado 50,0 %) · <sub>v4.2: 48,7 % ± 1,0 (igualado 50,0 %)</sub> | 32,9 % ± 0,9 (igualado 33,3 %) · <sub>v4.2: 33,1 % ± 0,9 (igualado 33,3 %)</sub> | 25,1 % ± 0,8 (igualado 25,0 %) · <sub>v4.2: 24,6 % ± 0,8 (igualado 25,0 %)</sub> | 20,0 % ± 0,8 (igualado 20,0 %) · <sub>v4.2: 20,1 % ± 0,8 (igualado 20,0 %)</sub> | 16,6 % ± 0,7 (igualado 16,7 %) · <sub>v4.2: 16,8 % ± 0,7 (igualado 16,7 %)</sub> |
| Vuelos ganados por quien empieza ese vuelo (estrategias iguales) | se aleja > 5 puntos de 1/N | 49,3 % ± 0,3 (igualado 50,0 %) · <sub>v4.2: ⚠ 61,5 % ± 0,5 (igualado 50,0 %)</sub> | 34,1 % ± 0,3 (igualado 33,3 %) · <sub>v4.2: ⚠ 46,4 % ± 0,5 (igualado 33,3 %)</sub> | 26,3 % ± 0,3 (igualado 25,0 %) · <sub>v4.2: ⚠ 36,7 % ± 0,4 (igualado 25,0 %)</sub> | 21,5 % ± 0,3 (igualado 20,0 %) · <sub>v4.2: ⚠ 29,1 % ± 0,4 (igualado 20,0 %)</sub> | 18,8 % ± 0,3 (igualado 16,7 %) · <sub>v4.2: ⚠ 23,6 % ± 0,3 (igualado 16,7 %)</sub> |
| Victorias de quien empieza la partida (mezcla) | se aleja > 5 puntos de 1/N | 49,3 % ± 1,0 · <sub>v4.2: 48,6 % ± 1,0</sub> | 33,7 % ± 0,9 · <sub>v4.2: 32,3 % ± 0,9</sub> | 25,2 % ± 0,8 · <sub>v4.2: 25,2 % ± 0,8</sub> | 19,9 % ± 0,8 · <sub>v4.2: 20,5 % ± 0,8</sub> | 16,8 % ± 0,7 · <sub>v4.2: 17,2 % ± 0,7</sub> |
| Vuelos ganados por quien cierra | > 60 % | ⚠ 69,4 % ± 0,3 · <sub>v4.2: ⚠ 90,3 % ± 0,3</sub> | ⚠ 68,4 % ± 0,3 · <sub>v4.2: ⚠ 77,6 % ± 0,4</sub> | 56,8 % ± 0,3 · <sub>v4.2: ⚠ 65,2 % ± 0,4</sub> | 41,2 % ± 0,4 · <sub>v4.2: 54,5 % ± 0,4</sub> | 34,4 % ± 0,4 · <sub>v4.2: 44,8 % ± 0,4</sub> |
| Peso del bonus de cierre sobre las migas repartidas en el vuelo | > 40 % | 0,0 % ± 0,0 · <sub>v4.2: ⚠ 76,4 % ± 0,3</sub> | 16,0 % ± 0,1 · <sub>v4.2: ⚠ 63,8 % ± 0,3</sub> | 16,6 % ± 0,1 · <sub>v4.2: ⚠ 52,8 % ± 0,3</sub> | 11,6 % ± 0,0 · <sub>v4.2: ⚠ 44,0 % ± 0,2</sub> | 10,0 % ± 0,0 · <sub>v4.2: 36,3 % ± 0,2</sub> |

- Vuelos cerrados por quien no robó ninguna carta: Ya no es umbral (decisión del autor): el cierre se controla con la penalización y con pasar.

### 3. ¿Hay decisiones?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos con una sola jugada posible (carta + objetivo) | > 40 % | 0,1 % ± 0,0 · <sub>v4.2: 29,3 % ± 0,2</sub> | 0,0 % ± 0,0 · <sub>v4.2: 23,9 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 21,5 % ± 0,1</sub> | 0,1 % ± 0,0 · <sub>v4.2: 19,8 % ± 0,1</sub> | 0,3 % ± 0,0 · <sub>v4.2: 18,6 % ± 0,1</sub> |
| Turnos con un solo tipo de carta jugable | informar | 0,1 % ± 0,0 · <sub>v4.2: 29,3 % ± 0,2</sub> | 0,0 % ± 0,0 · <sub>v4.2: 24,7 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 22,2 % ± 0,1</sub> | 0,1 % ± 0,0 · <sub>v4.2: 20,4 % ± 0,1</sub> | 0,3 % ± 0,0 · <sub>v4.2: 19,0 % ± 0,1</sub> |
| Turnos en los que se juega una Paloma gris | informar | 23,9 % ± 0,1 · <sub>v4.2: 31,8 % ± 0,1</sub> | 25,9 % ± 0,1 · <sub>v4.2: 31,6 % ± 0,2</sub> | 26,7 % ± 0,1 · <sub>v4.2: 31,5 % ± 0,1</sub> | 28,3 % ± 0,1 · <sub>v4.2: 31,5 % ± 0,1</sub> | 28,5 % ± 0,1 · <sub>v4.2: 31,2 % ± 0,1</sub> |
| Equilibrada contra Azar (enfrentamientos ganados) | < 60 % o > 90 % | 86,5 % ± 0,7 · <sub>v4.2: 63,8 % ± 0,9</sub> | 85,8 % ± 0,5 · <sub>v4.2: 63,8 % ± 0,7</sub> | 79,6 % ± 0,4 · <sub>v4.2: 66,5 % ± 0,5</sub> | 74,0 % ± 0,4 · <sub>v4.2: 68,5 % ± 0,4</sub> | 71,7 % ± 0,3 · <sub>v4.2: 70,2 % ± 0,3</sub> |

### 4. ¿Hay tensión hasta el final?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Partidas decididas antes del último vuelo | > 25 % | 6,0 % ± 0,5 (umbral ventaja > 15) · <sub>v4.2: 15,2 % ± 0,7 (umbral ventaja > 6)</sub> | 11,0 % ± 0,6 (umbral ventaja > 9) · <sub>v4.2: 3,4 % ± 0,4 (umbral ventaja > 7)</sub> | 13,1 % ± 0,7 (umbral ventaja > 8) · <sub>v4.2: 6,8 % ± 0,5 (umbral ventaja > 7)</sub> | 7,0 % ± 0,5 (umbral ventaja > 9) · <sub>v4.2: 7,6 % ± 0,5 (umbral ventaja > 8)</sub> | 7,3 % ± 0,5 (umbral ventaja > 9) · <sub>v4.2: 11,2 % ± 0,6 (umbral ventaja > 8)</sub> |
| El líder tras el penúltimo vuelo gana la partida | informar | 90,1 % ± 0,6 · <sub>v4.2: 80,8 % ± 0,8</sub> | 85,1 % ± 0,7 · <sub>v4.2: 75,7 % ± 0,9</sub> | 84,0 % ± 0,8 · <sub>v4.2: 75,8 % ± 0,9</sub> | 79,0 % ± 0,8 · <sub>v4.2: 77,5 % ± 0,9</sub> | 77,0 % ± 0,9 · <sub>v4.2: 79,9 % ± 0,8</sub> |
| Remontadas (gana quien iba último a mitad de partida) | informar | 17,7 % ± 0,7 · <sub>v4.2: 16,7 % ± 0,7</sub> | 11,1 % ± 0,6 · <sub>v4.2: 28,5 % ± 0,9</sub> | 8,2 % ± 0,5 · <sub>v4.2: 11,0 % ± 0,6</sub> | 7,8 % ± 0,5 · <sub>v4.2: 11,9 % ± 0,6</sub> | 5,7 % ± 0,5 · <sub>v4.2: 5,4 % ± 0,4</sub> |
| Cambios de líder por partida (máx.) | informar | 1,0 ± 0,0 (10) · <sub>v4.2: 0,2 ± 0,0 (6)</sub> | 1,6 ± 0,0 (10) · <sub>v4.2: 0,3 ± 0,0 (5)</sub> | 2,0 ± 0,0 (11) · <sub>v4.2: 0,7 ± 0,0 (5)</sub> | 2,6 ± 0,0 (11) · <sub>v4.2: 1,1 ± 0,0 (6)</sub> | 3,2 ± 0,0 (10) · <sub>v4.2: 1,5 ± 0,0 (8)</sub> |
| Diferencia final 1.º–2.º: media (mediana, P90) | informar | 6,9 ± 0,1 (5, 14) · <sub>v4.2: 4,2 ± 0,1 (4, 9)</sub> | 5,5 ± 0,1 (5, 11) · <sub>v4.2: 3,0 ± 0,0 (2, 7)</sub> | 4,9 ± 0,1 (4, 11) · <sub>v4.2: 3,4 ± 0,1 (3, 7)</sub> | 4,4 ± 0,1 (4, 10) · <sub>v4.2: 3,8 ± 0,1 (3, 8)</sub> | 4,4 ± 0,1 (3, 10) · <sub>v4.2: 4,4 ± 0,1 (3, 10)</sub> |
| Vuelos en los que una carta da > 50 % de las migas del vuelo | > 50 % | 21,7 % ± 0,3 · <sub>v4.2: 12,7 % ± 0,3</sub> | 11,4 % ± 0,3 · <sub>v4.2: 20,6 % ± 0,5</sub> | 17,2 % ± 0,3 · <sub>v4.2: 26,9 % ± 0,4</sub> | 14,7 % ± 0,3 · <sub>v4.2: 30,8 % ± 0,4</sub> | 11,4 % ± 0,3 · <sub>v4.2: 33,3 % ± 0,4</sub> |
| Partidas en las que nadie coge migas del centro | > 5 % | 0,02 % ± 0,03 · <sub>v4.2: ⚠ 7,88 % ± 0,53</sub> | 0,00 % ± 0,00 · <sub>v4.2: 4,41 % ± 0,40</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,27 % ± 0,10</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> |

- Partidas decididas antes del último vuelo: Decidida = el líder tras el penúltimo vuelo aventaja al 2.º en más que el P99 de lo que un jugador gana en un vuelo.
- Remontadas (gana quien iba último a mitad de partida): Ya no es umbral (decisión del autor): lo sustituye la remontada del buen jugador (sección 6).

### 5. ¿Es repetitivo?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Patrón de vuelo más frecuente | > 50 % | 34,8 % (cierre · abuelo · gana quien cierra) · <sub>v4.2: ⚠ 52,7 % (cierre · ninguna · gana quien cierra)</sub> | 44,2 % (cierre · abuelo · gana quien cierra) · <sub>v4.2: 35,0 % (cierre · ninguna · gana quien cierra)</sub> | 40,5 % (cierre · abuelo · gana quien cierra) · <sub>v4.2: 22,5 % (cierre · gaviota · gana quien cierra)</sub> | 33,1 % (cierre · abuelo · gana otro) · <sub>v4.2: 21,5 % (cierre · gaviota · gana quien cierra)</sub> | 38,8 % (cierre · abuelo · gana otro) · <sub>v4.2: 24,9 % (cierre · gaviota · gana otro)</sub> |

- Patrón de vuelo más frecuente: Patrón = cómo acaba el vuelo · carta que más migas dio de golpe · si gana el vuelo quien cierra.

### 6. ¿Cuánto decide saber jugar? (formato duplicado)

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Índice de habilidad (0 % = todo cartas, 100 % = todo juego) | fuera de 40–60 % | 50,2 % ± 2,5 · <sub>v4.2: ⚠ 21,4 % ± 2,3</sub> | 56,3 % ± 1,6 · <sub>v4.2: ⚠ 16,9 % ± 1,6</sub> | 50,0 % ± 1,3 · <sub>v4.2: ⚠ 19,2 % ± 1,2</sub> | 50,6 % ± 1,1 · <sub>v4.2: ⚠ 19,1 % ± 1,0</sub> | 49,5 % ± 1,0 · <sub>v4.2: ⚠ 18,8 % ± 0,9</sub> |
| Victorias de la buena jugadora (azar puro = 1/N) | informar | 75,1 % ± 1,2 (1/N = 50 %) · <sub>v4.2: 60,7 % ± 1,1 (1/N = 50 %)</sub> | 70,9 % ± 1,1 (1/N = 33 %) · <sub>v4.2: 44,6 % ± 1,0 (1/N = 33 %)</sub> | 62,5 % ± 1,0 (1/N = 25 %) · <sub>v4.2: 39,4 % ± 0,9 (1/N = 25 %)</sub> | 60,5 % ± 0,9 (1/N = 20 %) · <sub>v4.2: 35,3 % ± 0,8 (1/N = 20 %)</sub> | 57,9 % ± 0,8 (1/N = 17 %) · <sub>v4.2: 32,3 % ± 0,7 (1/N = 17 %)</sub> |
| Remontada: gana yendo última a mitad de partida, buena / novata | buena < 2 × novata | 41,9 % ± 2,9 / 10,0 % ± 1,2 · <sub>v4.2: ⚠ 27,5 % ± 2,4 / 15,0 % ± 1,6</sub> | 33,7 % ± 3,9 / 3,8 % ± 0,6 · <sub>v4.2: ⚠ 21,8 % ± 2,8 / 11,7 % ± 1,5</sub> | 29,6 % ± 4,1 / 3,5 % ± 0,5 · <sub>v4.2: 13,1 % ± 2,1 / 6,0 % ± 0,8</sub> | 32,3 % ± 5,1 / 3,1 % ± 0,5 · <sub>v4.2: 11,6 % ± 2,4 / 5,1 % ± 0,7</sub> | 29,6 % ± 5,4 / 2,5 % ± 0,5 · <sub>v4.2: 9,4 % ± 1,9 / 3,1 % ± 0,5</sub> |

- Índice de habilidad (0 % = todo cartas, 100 % = todo juego): Cada reparto se juega N veces con las mismas cartas; Equilibrada (buena) se sienta cada vez en un asiento y el resto son Novatas. Índice = (victorias de la buena − 1/N) / (1 − 1/N).

**Formato duplicado, 2 jugadores, propuesta** — lo decide el juego (gana la fuerte en los 2 asientos): 54 % · lo deciden las cartas (gana el mismo asiento las 2 veces): 43 % · gana la floja en los 2 asientos: 3 %

### Patrones de vuelo más frecuentes (propuesta)

- 2 jug.: cierre · abuelo · gana quien cierra 34,8 %; cierre · ninguna · gana quien cierra 20,3 %; cierre · gaviota · gana quien cierra 20,2 %
- 3 jug.: cierre · abuelo · gana quien cierra 44,2 %; cierre · gaviota · gana quien cierra 21,5 %; cierre · abuelo · gana otro 13,8 %
- 4 jug.: cierre · abuelo · gana quien cierra 40,5 %; cierre · abuelo · gana otro 20,9 %; cierre · gaviota · gana quien cierra 18,8 %
- 5 jug.: cierre · abuelo · gana otro 33,1 %; cierre · abuelo · gana quien cierra 31,9 %; cierre · gaviota · gana otro 16,7 %
- 6 jug.: cierre · abuelo · gana otro 38,8 %; cierre · abuelo · gana quien cierra 27,1 %; cierre · gaviota · gana otro 19,2 %

## 5. Estrategias en la propuesta (medido)


**2 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,37 ± 0,02 | — | 7 % ± 2 | 41 % ± 3 | 13 % ± 2 | 12 % ± 2 |
| Acaparadora | 1,40 ± 0,03 | 93 % ± 2 | — | 74 % ± 3 | 59 % ± 3 | 55 % ± 3 |
| Cerradora | 0,77 ± 0,03 | 59 % ± 3 | 26 % ± 3 | — | 35 % ± 3 | 34 % ± 3 |
| Agresiva | 1,20 ± 0,03 | 87 % ± 2 | 41 % ± 3 | 65 % ± 3 | — | 47 % ± 3 |
| Equilibrada | 1,25 ± 0,03 | 88 % ± 2 | 45 % ± 3 | 66 % ± 3 | 53 % ± 3 | — |

**3 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,19 ± 0,02 | — | 13 % ± 1 | 34 % ± 2 | 16 % ± 1 | 15 % ± 1 |
| Acaparadora | 1,49 ± 0,04 | 87 % ± 1 | — | 70 % ± 2 | 55 % ± 2 | 53 % ± 2 |
| Cerradora | 0,75 ± 0,03 | 66 % ± 2 | 30 % ± 2 | — | 37 % ± 2 | 35 % ± 2 |
| Agresiva | 1,27 ± 0,04 | 84 % ± 1 | 45 % ± 2 | 63 % ± 2 | — | 49 % ± 2 |
| Equilibrada | 1,29 ± 0,04 | 85 % ± 1 | 47 % ± 2 | 65 % ± 2 | 51 % ± 2 | — |

**4 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,18 ± 0,02 | — | 16 % ± 1 | 37 % ± 1 | 20 % ± 1 | 19 % ± 1 |
| Acaparadora | 1,68 ± 0,04 | 84 % ± 1 | — | 72 % ± 1 | 56 % ± 1 | 56 % ± 1 |
| Cerradora | 0,57 ± 0,03 | 63 % ± 1 | 28 % ± 1 | — | 32 % ± 1 | 32 % ± 1 |
| Agresiva | 1,31 ± 0,04 | 80 % ± 1 | 44 % ± 1 | 68 % ± 1 | — | 49 % ± 1 |
| Equilibrada | 1,26 ± 0,04 | 81 % ± 1 | 44 % ± 1 | 68 % ± 1 | 51 % ± 1 | — |

**5 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,24 ± 0,02 | — | 21 % ± 1 | 50 % ± 1 | 25 % ± 1 | 23 % ± 1 |
| Acaparadora | 1,69 ± 0,05 | 79 % ± 1 | — | 77 % ± 1 | 55 % ± 1 | 54 % ± 1 |
| Cerradora | 0,37 ± 0,03 | 50 % ± 1 | 23 % ± 1 | — | 27 % ± 1 | 25 % ± 1 |
| Agresiva | 1,37 ± 0,04 | 75 % ± 1 | 45 % ± 1 | 73 % ± 1 | — | 48 % ± 1 |
| Equilibrada | 1,33 ± 0,04 | 77 % ± 1 | 46 % ± 1 | 75 % ± 1 | 52 % ± 1 | — |

**6 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,28 ± 0,02 | — | 22 % ± 1 | 52 % ± 1 | 27 % ± 1 | 23 % ± 1 |
| Acaparadora | 1,71 ± 0,05 | 78 % ± 1 | — | 78 % ± 1 | 55 % ± 1 | 53 % ± 1 |
| Cerradora | 0,32 ± 0,02 | 48 % ± 1 | 22 % ± 1 | — | 26 % ± 1 | 23 % ± 1 |
| Agresiva | 1,35 ± 0,04 | 73 % ± 1 | 45 % ± 1 | 74 % ± 1 | — | 48 % ± 1 |
| Equilibrada | 1,34 ± 0,04 | 77 % ± 1 | 47 % ± 1 | 77 % ± 1 | 52 % ± 1 | — |

**Equilibrada contra Azar** (asientos alternos): 2 jug. 86,5 % ± 0,7; 3 jug. 85,8 % ± 0,5; 4 jug. 79,6 % ± 0,4; 5 jug. 74,0 % ± 0,4; 6 jug. 71,7 % ± 0,3.

## 6. Cartas en la propuesta (medido)

"Sin efecto" se mide sin contar a Azar; el umbral se aplica a esa columna. "Gana quien la jugó" es una **correlación**. Con 4–6 jugadores no aparecen las cartas retiradas del mazo.


**2 jugadores** (mezcla; victoria de base por jugador: 50,0 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Gaviota atracadora | 2,77 | 5,1 % | 9,7 % | 53,1 % ± 0,8 | 3,1 |
| Abuelo del banco | 5,60 | 7,9 % | 13,2 % | 51,9 % ± 0,7 | 1,9 |
| Cagada en el hombro | 2,93 | 34,3 % | 31,6 % | 51,6 % ± 0,8 | 1,6 |
| Paloma blanca | 1,47 | 35,7 % | 33,0 % | 51,3 % ± 0,9 | 1,3 |
| Paloma coja | 1,45 | 5,3 % | 5,2 % | 50,4 % ± 0,9 | 0,4 |
| Lluvia | 1,44 | 0,0 % | 0,0 % | 50,1 % ± 1,0 | 0,1 |
| Estatua llena de cacas | 1,44 | 15,7 % | 16,9 % | 50,1 % ± 1,0 | 0,1 |
| Perro al ataque | 1,46 | 3,8 % | 3,7 % | 50,0 % ± 0,9 | 0,0 |
| Paloma con miga | 27,29 | 0,0 % | 0,0 % | 50,0 % ± 0,7 | 0,0 |
| Paloma gris | 25,44 | por diseño | — | 50,0 % ± 0,7 | 0,0 |
| Escondite | 1,22 | 12,4 % | 33,1 % | 49,9 % ± 1,0 | -0,1 |
| Palomas dando vueltas | 1,48 | 3,0 % | 2,8 % | 49,9 % ± 0,9 | -0,1 |
| Boda de palomas | 2,57 | 0,0 % | 0,0 % | 49,9 % ± 0,8 | -0,1 |
| En el cable de luz | 1,45 | 17,6 % | 18,7 % | 49,9 % ± 0,9 | -0,1 |
| Mesa de restaurante | 1,44 | 43,8 % | 41,4 % | 49,7 % ± 1,0 | -0,3 |
| Caca en el parabrisas | 1,47 | 41,5 % | 39,5 % | 49,7 % ± 0,9 | -0,3 |
| Horda de palomas | 1,40 | 22,0 % | 25,7 % | 49,5 % ± 1,0 | -0,5 |
| Bandada en la plaza | 1,47 | 3,6 % | 3,4 % | 49,4 % ± 0,9 | -0,6 |
| Paloma mensajera | 1,33 | 3,7 % | 3,8 % | 48,6 % ± 1,0 | -1,4 |
| Panadero descuidado | 2,58 | 0,0 % | 0,0 % | 48,4 % ± 0,8 | -1,6 |
| Niños corriendo | 1,38 | 0,1 % | 0,3 % | 48,2 % ± 1,0 | -1,8 |
| Contenedor de basura | 2,76 | 0,0 % | 0,0 % | 48,2 % ± 0,8 | -1,8 |

**4 jugadores** (mezcla; victoria de base por jugador: 25,0 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Gaviota atracadora | 5,00 | 6,7 % | 11,0 % | 28,0 % ± 0,5 | 3,0 |
| Paloma blanca | 2,75 | 32,1 % | 31,2 % | 26,5 % ± 0,6 | 1,5 |
| Cagada en el hombro | 5,84 | 21,3 % | 23,3 % | 26,0 % ± 0,5 | 1,0 |
| Abuelo del banco | 12,49 | 6,9 % | 11,5 % | 25,8 % ± 0,4 | 0,8 |
| Escondite | 1,64 | 10,0 % | 34,2 % | 25,6 % ± 0,7 | 0,6 |
| Boda de palomas | 4,26 | 0,0 % | 0,0 % | 25,2 % ± 0,5 | 0,2 |
| Paloma gris | 44,60 | por diseño | — | 25,0 % ± 0,4 | 0,0 |
| Paloma con miga | 46,73 | 0,0 % | 0,0 % | 25,0 % ± 0,4 | 0,0 |
| Caca en el parabrisas | 2,67 | 30,6 % | 30,7 % | 24,5 % ± 0,6 | -0,5 |
| Niños corriendo | 2,50 | 0,1 % | 0,1 % | 24,3 % ± 0,6 | -0,7 |
| Paloma coja | 2,88 | 5,3 % | 5,1 % | 24,2 % ± 0,6 | -0,8 |
| En el cable de luz | 2,89 | 13,9 % | 14,5 % | 23,9 % ± 0,6 | -1,1 |
| Panadero descuidado | 4,55 | 0,0 % | 0,0 % | 23,8 % ± 0,5 | -1,2 |
| Palomas dando vueltas | 2,88 | 3,3 % | 3,1 % | 23,6 % ± 0,6 | -1,4 |

**6 jugadores** (mezcla; victoria de base por jugador: 16,7 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Gaviota atracadora | 6,17 | 4,5 % | 8,2 % | 19,5 % ± 0,4 | 2,9 |
| Paloma blanca | 3,42 | 27,7 % | 26,5 % | 17,9 % ± 0,5 | 1,2 |
| Abuelo del banco | 15,56 | 4,4 % | 8,4 % | 17,5 % ± 0,3 | 0,9 |
| Cagada en el hombro | 7,34 | 14,2 % | 17,4 % | 17,5 % ± 0,4 | 0,8 |
| Boda de palomas | 5,03 | 0,0 % | 0,0 % | 16,8 % ± 0,4 | 0,1 |
| Paloma gris | 56,02 | por diseño | — | 16,7 % ± 0,3 | 0,0 |
| Paloma con miga | 55,09 | 0,0 % | 0,0 % | 16,7 % ± 0,3 | 0,0 |
| Escondite | 1,90 | 6,5 % | 31,5 % | 16,4 % ± 0,6 | -0,2 |
| Niños corriendo | 3,10 | 0,1 % | 0,2 % | 16,3 % ± 0,5 | -0,4 |
| Caca en el parabrisas | 3,32 | 26,6 % | 26,4 % | 16,1 % ± 0,4 | -0,5 |
| Palomas dando vueltas | 3,63 | 3,3 % | 3,1 % | 15,6 % ± 0,4 | -1,1 |
| Panadero descuidado | 5,55 | 0,0 % | 0,0 % | 15,4 % ± 0,4 | -1,3 |
| Paloma coja | 3,60 | 6,2 % | 5,9 % | 15,4 % ± 0,4 | -1,3 |
| En el cable de luz | 3,64 | 11,3 % | 11,7 % | 15,3 % ± 0,4 | -1,3 |

## 7. Variantes pedidas en el encargo (medido, sobre el manual v4.2)


### 2 Palomas grises → 2 Abuelos (mezcla)

| Medida | 2 jug. v4.2 → variante | 3 jug. v4.2 → variante | 4 jug. v4.2 → variante | 5 jug. v4.2 → variante | 6 jug. v4.2 → variante |
|---|---|---|---|---|---|
| Turnos por vuelo | 9,4 → 9,5 | 12,9 → 13,0 | 16,5 → 16,6 | 20,2 → 20,2 | 23,8 → 23,8 |
| Minutos por partida | 7,1 → 7,2 | 6,2 → 6,3 | 9,5 → 9,5 | 13,4 → 13,4 | 17,9 → 17,9 |
| Una carta da > 50 % del vuelo | 13 % ± 0 → 16 % ± 0 | 21 % ± 0 → 24 % ± 0 | 27 % ± 0 → 27 % ± 0 | 31 % ± 0 → 28 % ± 0 | 33 % ± 0 → 27 % ± 0 |
| Gana el vuelo quien cierra | 90 % ± 0 → 86 % ± 0 | 78 % ± 0 → 71 % ± 0 | 65 % ± 0 → 58 % ± 0 | 55 % ± 0 → 47 % ± 0 | 45 % ± 0 → 38 % ± 0 |
| Peso del bonus | 76 % ± 0 → 68 % ± 0 | 64 % ± 0 → 54 % ± 0 | 53 % ± 0 → 43 % ± 0 | 44 % ± 0 → 35 % ± 0 | 36 % ± 0 → 28 % ± 0 |
| Nadie coge del centro | 7,9 % ± 0,5 → 2,4 % ± 0,3 | 4,4 % ± 0,4 → 1,0 % ± 0,2 | 0,3 % ± 0,1 → 0,0 % ± 0,0 | 0,0 % ± 0,0 → 0,0 % ± 0,0 | 0,0 % ± 0,0 → 0,0 % ± 0,0 |
| Remontadas | 17 % ± 1 → 19 % ± 1 | 28 % ± 1 → 25 % ± 1 | 11 % ± 1 → 10 % ± 1 | 12 % ± 1 → 10 % ± 1 | 5 % ± 0 → 4 % ± 0 |
| Decididas antes del último vuelo | 15 % ± 1 → 12 % ± 1 | 3 % ± 0 → 5 % ± 0 | 7 % ± 0 → 5 % ± 0 | 8 % ± 1 → 10 % ± 1 | 11 % ± 1 → 10 % ± 1 |
| Turnos con una sola jugada | 29 % ± 0 → 28 % ± 0 | 24 % ± 0 → 23 % ± 0 | 22 % ± 0 → 21 % ± 0 | 20 % ± 0 → 19 % ± 0 | 19 % ± 0 → 18 % ± 0 |
| Turnos con Paloma gris | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 27 % ± 0 | 32 % ± 0 → 27 % ± 0 | 31 % ± 0 → 27 % ± 0 |
| Abuelo: diferencia de victoria (puntos) | 10,5 → 6,6 | 15,8 → 10,3 | 12,3 → 6,8 | 9,4 → 4,5 | 6,9 → 2,8 |

### 2 jugadores: 4 vuelos frente a 6

| Medida | 4 vuelos (v4.2) | 6 vuelos |
|---|---|---|
| Minutos por partida | 7,1 | 10,7 |
| Turnos por partida | 37,7 | 56,6 |
| Gana quien empieza la partida (iguales) | 48,7 % ± 1,0 | 49,1 % ± 1,0 |
| Remontadas | 16,7 % ± 0,7 | 21,9 % ± 0,8 |
| Decididas antes del último vuelo | 15,2 % ± 0,7 | 26,6 % ± 0,9 |
| El líder tras el penúltimo vuelo gana | 80,8 % ± 0,8 | 85,4 % ± 0,7 |
| Cambios de líder por partida | 0,2 ± 0,0 | 0,3 ± 0,0 |
| Diferencia final 1.º–2.º | 4,2 ± 0,1 | 5,2 ± 0,1 |
| Victorias de Azar × N | 0,73 | 0,72 |
| Nadie coge del centro | 7,9 % ± 0,5 | 2,0 % ± 0,3 |

## 8. Cobertura de reglas (medido, todas las partidas)

`gris` 14669373, `turno:roba` 2250980, `turno:nada` 404468, `cable:turno_bloqueado` 879481, `cierre:varias_manos` 46889, `vuelo:cierre` 2276759, `vuelo:bloqueo` 7241, `final:desempate_cartas` 42316, `final:empate_compartido` 5490, `escondite:en_turno` 364391, `contenedor:escondido` 17459, `panadero:sin_mazo` 29231, `horda:acepta` 622427, `horda:rechaza` 517816, `abuelo:estatua` 19595, `gaviota:estatua` 17803, `gaviota:blanca` 0, `gaviota:intercambio` 1468276, `cagada:blanca` 8525, `cagada:sin_migas` 687111, `mensajera:ultima_carta` 30020, `bandada:mano_vacia` 8996, `mesa:estatua` 21989, `mesa:centro_vacio` 164407, `mesa:todos` 68740, `mesa:sorteo` 210224, `lluvia:descarta` 1475694, `ninos:no_hay_para_todos` 15697, `pasar` 3613011, `cierre:penalizado` 304146, `escondite:bandada` 7198, `escondite:cable` 12220, `escondite:cagada` 55508, `escondite:coja` 22897, `escondite:contenedor` 15457, `escondite:lluvia` 14737, `escondite:mensajera` 7417, `escondite:ninos` 64444, `escondite:perro` 6096, `escondite:vueltas` 7920

## 9. Interpretación (OPINIÓN, no medido)

_Esto es **opinión** sobre las cifras del informe. No es una medida. Las reglas las decide el autor._

### Lo que se buscaba y lo que se ha conseguido

1. **Mitad estrategia, mitad suerte: conseguido.** Con la propuesta, el índice de habilidad queda entre el 49 % y el 56 % de 2 a 6 jugadores. En el manual v4.2 estaba entre el 17 % y el 21 %.
   El índice compara el mismo reparto de cartas jugado con la jugadora buena en cada asiento. Así separa "me han tocado buenas cartas" de "he jugado bien", que es la distinción que pedía el autor.
2. **Dar la vuelta al marcador jugando bien: conseguido.** Cuando la buena va última a mitad de partida, gana el 30–42 % de las veces. La novata, en la misma situación, gana el 3–10 %.
   Las remontadas en general (cualquier estrategia) bajan al 6–8 % con 4–6 jugadores. Es la otra cara de lo mismo: si pesa más jugar bien, quien va último suele ir último por algo.
3. **Cerrar ya no es una carrera.** El bonus pasa de pesar el 44–76 % de las migas de cada vuelo a pesar el 0–17 %.
   Correr a cerrar (Cerradora) es ahora la peor estrategia después de Azar. Acumular migas (Acaparadora) es la mejor, y eso es justo lo que dice el lema del manual.
4. **Duración: 15–21 minutos**, más larga cuanta más gente juega. Los cálculos usan 5 s por turno. El minuto por vuelo para recoger y repartir lo he supuesto yo.

### Lo que sigue fuera de umbral, y qué haría

1. **Con 2 y 3 jugadores, quien cierra gana el vuelo el 68–69 % de las veces (umbral 60 %).** No creo que sea un problema.
   Con 2 jugadores el bonus es 0, y cerrar sin ir primero se castiga. Así que quien cierra suele ser quien ya iba ganando el vuelo. Es lo que el autor quería: "no cerraré si no voy ganando".
   El umbral se puso cuando cerrar era una carrera. Ahora mide otra cosa. **Propuesta:** quitarlo, o medir solo los cierres forzados por la regla de oro.
2. **El mazo se agota en el 5,6 % de los vuelos con 6 jugadores (1,3–1,4 % con 2 y 5).** La causa más probable es pasar robando 2.
   Se pasa unas 12–17 veces por partida, alrededor del 10 % de los turnos. Cuando el mazo se acaba, ya no se puede pasar y la regla de oro sigue funcionando: los bloqueos totales se quedan en el 0,02–0,18 %. No se encalla.
   **Pendiente de simular:** pasar robando 1 con 6 jugadores, o reciclar el descarte cuando se acaba el mazo.
3. **"Acaparadora gana a todas".** Gana entre el 53 % y el 59 % de sus enfrentamientos con Equilibrada y Agresiva. Con mi criterio (más del 50 % contando el margen de error), eso ya cuenta como dominar.
   Con el criterio que propuse antes (más del 55 % contra todas en todas las mesas), no domina: con 3 jugadores gana a Equilibrada solo el 53 %. **Decisión del autor:** qué cuenta como "dominar".
4. **"Tu Paloma blanca te impide jugar Gaviota" no ha ocurrido nunca** en 450.000 partidas, y no puede ocurrir. Según la duda 1 de DUDAS.md, que confirmó el autor, la Blanca termina al empezar el siguiente turno de quien la jugó. Y la Gaviota solo se juega en el propio turno. Así que nunca coinciden. No es un fallo del juego. Si el manual menciona esa interacción en algún sitio, se puede quitar.

### Riesgos que el simulador no puede medir

- **Variedad.** Con 4–6 jugadores quedan 12 de los 20 tipos de carta especial. Las medidas mejoran, pero no sé si el juego pierde sorpresa o gracia. Hay que probarlo con personas.
- **Pasar.** Pasar en el 10 % de los turnos puede sentirse lento o pasivo en la mesa, o no notarse. No lo sé.
- **Cierres castigados.** Hay entre 0,8 y 2,7 por partida, sobre todo cuando la regla de oro obliga a jugar la última carta. Puede verse como "me ha tocado el castigo sin poder evitarlo". La opción de pasar lo suaviza, pero no lo elimina.
- **Los bots no son personas.** La habilidad se ha medido con una buena (Equilibrada) contra novatas (Novata). Entre personas, la diferencia entre jugar bien y jugar mal puede ser mayor o menor.

### Lo que haría a continuación

1. Jugar unas cuantas partidas reales de 2, 4 y 6 jugadores con la propuesta y cronometrarlas.
2. Simular "pasar robando 1" con 5–6 jugadores para que el mazo no se agote.
3. Decidir los dos umbrales que han quedado desfasados: quien cierra gana el vuelo, y qué cuenta como "dominar".


## 10. Límites del simulador

- No mide diversión, humor ni ambiente de mesa; tampoco si quitar cartas resta variedad que se eche de menos.
- Las estrategias son heurísticas; la habilidad se mide con dos de ellas (Equilibrada y Novata).
- Los minutos usan 5 s por turno (dato del autor) y 60 s por vuelo para recoger y repartir (supuesto).
- Mesa de restaurante va por sorteo, no por reflejos.
- Las reglas que el manual no cierra siguen DUDAS.md.
- Datos brutos de la búsqueda de la propuesta: carpeta `analisis/` (no es otro informe).
