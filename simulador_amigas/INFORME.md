# ¿Jugamos A-migas? — Informe del simulador

Generado por `python3 -m amigas todo`: 450.000 partidas simuladas, semilla base 20261213, 10.000 partidas por caso y 2.000 repartos por caso en formato duplicado (18 min de cálculo).

**Qué se compara.** La **propuesta** (`config/propuesta.toml`, reglas en la sección 1) es el juego que se recomienda. El **manual v4.2** (`config/v42.toml`) aparece al lado como referencia, y las variantes que pedía el encargo están en la sección 7. Las reglas las decide el autor: la propuesta no cambia el manual por sí sola.

**Cómo leerlo.** Las cifras son MEDIDAS: proporción o media con intervalo de confianza al 95 % (± = margen de error). ⚠ = fuera del umbral de `METRICAS.md`. La interpretación va aparte (sección 9) y es OPINIÓN. El simulador no mide la diversión.

**Mesa de restaurante** depende de reflejos: se resuelve **al azar** (sorteo uniforme, DUDAS.md n.º 4). **Las estrategias son programas**, no personas: lo que depende de cómo se juega puede cambiar con jugadores reales.

## 0. Resumen (medido)

| | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|
| Cartas en el mazo (propuesta · v4.2) | 71 · 71 | 63 · 71 | 63 · 71 | 63 · 71 | 63 · 71 |
| Vuelos | 6 · 4 | 6 · 3 | 7 · 4 | 5 · 5 | 5 · 6 |
| Minutos por partida | 15 · 7 | 18 · 6 | 21 · 10 | 19 · 13 | 21 · 18 |
| **Índice de habilidad** (objetivo ~50 %) | **56 %** · 21 % | **61 %** · 17 % | **50 %** · 19 % | **47 %** · 19 % | **46 %** · 19 % |
| Gana el vuelo quien cierra | 63 % · 90 % | 56 % · 78 % | 43 % · 65 % | 32 % · 55 % | 27 % · 45 % |

Medidas fuera de umbral: **propuesta 4**, manual v4.2 10 (contadas con los mismos umbrales).

## 1. Reglas propuestas (cambios sobre el manual v4.2)

El reglamento completo, maquetado, está en `reglamento/Jugamos_a-migas_Reglamento_v5.0.pdf`; su fuente es `reglamento/reglamento_v5.html`.

Son cambios sobre el manual v4.2 y viven en `config/propuesta.toml`. El manual (`config/v42.toml`) no se toca: la decisión es del autor.

**Mazo y reparto según el número de jugadores**

| | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|
| Cartas en el mazo | 71 | 63 | 63 | 63 | 63 |
| Cartas por mano | 6 | 6 | 5 | 6 | 6 |
| Vuelos | 6 | 6 | 7 | 5 | 5 |
| Bonus de cierre | 0 | +1 | +1 | +1 | +1 |
| Al nido tras los vuelos | 3.º y 6.º | 3.º y 6.º | 4.º y 7.º | 3.º y 5.º | 3.º y 5.º |

1. **Composición del mazo.** Mazo base de 63 cartas: 22 Palomas grises, 21 Palomas con miga, 5 Abuelos del banco, 2 Bodas, 2 Panaderos, 2 Gaviotas, 2 Cagadas y 1 de Escondite, Paloma blanca, Cable de luz, Caca en el parabrisas, Paloma coja, Niños corriendo y Palomas dando vueltas. Se usa con 3 a 6 jugadores.
   - Con **2 jugadores** se añaden las 9 **cartas de duelo** (2 Contenedores de basura, Horda de palomas, Estatua llena de cacas, Paloma mensajera, Bandada en la plaza, Mesa de restaurante, Lluvia y Perro al ataque) y se retira 1 Abuelo: 71 cartas, la misma composición que el manual v4.2 salvo 2 Palomas grises convertidas en Abuelos.
2. **Al cerrar el vuelo, las migas del centro se reparten** a partes iguales entre todos. Lo que sobra vuelve a la reserva.
3. **Cada vuelo, desde el 2.º, lo empieza quien tiene menos migas (nido + zona personal).** Si hay empate, empieza el primero a la izquierda de quien empezó el vuelo anterior.
4. **No se puede cerrar con una Paloma gris**: no se puede jugar como última carta.
5. **Pasar.** En tu turno, en vez de jugar una carta, puedes robar 2 si queda mazo.
6. **Cerrar sin ir primero se paga** (como en Cabo o Skyjo). Si vacías tu mano en tu turno y no eres quien más migas tiene, contando el bonus, no cobras el bonus y devuelves 2 migas de tu zona a la reserva. En el último vuelo cuenta el total, nido más zona. Si te vacía la mano el efecto de otro jugador, cierras sin penalización.

7. **Última carta del mazo** (como en Hanabi). Cuando alguien roba la última carta del mazo, cada jugador, también quien la robó, juega un último turno. Si nadie cierra en esa vuelta, el vuelo termina sin bonus.
8. **Al nido solo a mitad de partida y al final.** En los demás vuelos, las migas de la zona personal se quedan donde están y siguen expuestas a la Gaviota y a la Cagada. Para no perder la cuenta, una tira de vuelos con marcador. Hacen falta 100 fichas de valor 1 y 10 de valor 5.

**Cartas que casi nunca tenían efecto**

9. **Paloma blanca.** Coges 1 miga del centro y, hasta tu próximo turno, no puedes perder migas y ninguna carta de otro jugador te afecta, como un Escondite que no se gasta.
10. **Cagada en el hombro.** Si el elegido no tiene migas, coges 1 del centro.
11. **Estatua llena de cacas.** Hasta tu próximo turno nadie puede jugar Palomas, ni grises ni con miga. Ya no bloquea el centro. Solo se usa con 2 jugadores.
12. **En el cable de luz.** El elegido no puede jugar Palomas, ni grises ni con miga, en su próximo turno.
13. **Paloma mensajera.** Si era tu última carta, no hay intercambio y cierras tú. Solo se usa con 2 jugadores.

**Aclaración del manual** (confirmada por el autor): **Caca en el parabrisas** quita siempre 2 migas del centro, o las que haya si hay menos.


## 2. Problemas detectados en la propuesta (medido)

1. **Vuelos ganados por quien cierra** (revisar si > 60 %) — en 2 jugadores. 2 jug.: 62,5 % ± 0,3.
2. **Equilibrada contra Azar (enfrentamientos ganados)** (revisar si < 60 % o > 90 %) — en 2 jugadores. 2 jug.: 94,8 % ± 0,4.
3. **Índice de habilidad (0 % = todo cartas, 100 % = todo juego)** (revisar si fuera de 40–60 %) — en 3 jugadores. 3 jug.: 60,5 % ± 1,5.
4. **Acaparadora gana a todas las demás estrategias en todas las mesas** (enfrentamientos > 50 % con el margen de error incluido).
5. **Reglas que no se han activado nunca** en 450.000 partidas: `gaviota:blanca`.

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

- Cierres penalizados (cerrar sin ir primero): 297.802 veces.
- Veces que alguien pasa robando 2: 3.831.119 veces.
- Escondite usado como última carta: cierra quien se esconde: 15.431 veces.
- Perro deja sin cartas a su objetivo, que cierra: 4.742 veces.
- Varias manos vacías a la vez al resolver un efecto: 2.999 veces.

## 3. Lo que funciona en la propuesta (medido, dentro del umbral en todas las mesas)

- **Turnos por vuelo: media (P5–P95, máx.)** (revisar si P95 > 3 × media): 2 jug. 18,4 (9–46, 103); 3 jug. 23,5 (16–48, 95); 4 jug. 24,1 (17–45, 89); 5 jug. 33,1 (26–50, 83); 6 jug. 39,1 (31–57, 76).
- **Minutos estimados por partida: media (P5–P95)** (revisar si fuera de 15–30): 2 jug. 15,2 (11,8–22,9); 3 jug. 17,7 (14,7–24,4); 4 jug. 21,1 (18,0–27,4); 5 jug. 18,8 (16,8–21,8); 6 jug. 21,3 (19,1–24,1).
- **Turnos muertos (solo robar o nada)** (revisar si > 20 %): 2 jug. 5,9 % ± 0,1; 3 jug. 5,2 % ± 0,1; 4 jug. 5,7 % ± 0,1; 5 jug. 3,6 % ± 0,0; 6 jug. 3,2 % ± 0,0.
- **Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador** (revisar si > 5 %): 2 jug. 0,16 % ± 0,03; 3 jug. 0,05 % ± 0,02; 4 jug. 0,02 % ± 0,01; 5 jug. 0,00 % ± 0,00; 6 jug. 0,01 % ± 0,01.
- **Vuelos acabados por bloqueo total** (revisar si > 1 %): 2 jug. 0,00 % ± 0,00; 3 jug. 0,00 % ± 0,00; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Victorias de quien empieza la partida (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 49,8 % ± 1,0 (igualado 50,0 %); 3 jug. 33,2 % ± 0,9 (igualado 33,3 %); 4 jug. 25,6 % ± 0,9 (igualado 25,0 %); 5 jug. 20,5 % ± 0,8 (igualado 20,0 %); 6 jug. 16,4 % ± 0,7 (igualado 16,7 %).
- **Vuelos ganados por quien empieza ese vuelo (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 50,5 % ± 0,4 (igualado 50,0 %); 3 jug. 33,9 % ± 0,4 (igualado 33,3 %); 4 jug. 25,6 % ± 0,3 (igualado 25,0 %); 5 jug. 21,7 % ± 0,3 (igualado 20,0 %); 6 jug. 18,8 % ± 0,3 (igualado 16,7 %).
- **Victorias de quien empieza la partida (mezcla)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 49,1 % ± 1,0; 3 jug. 33,6 % ± 0,9; 4 jug. 25,4 % ± 0,9; 5 jug. 19,9 % ± 0,8; 6 jug. 16,9 % ± 0,7.
- **Peso del bonus de cierre sobre las migas repartidas en el vuelo** (revisar si > 40 %): 2 jug. 0,0 % ± 0,0; 3 jug. 17,2 % ± 0,1; 4 jug. 19,2 % ± 0,1; 5 jug. 12,8 % ± 0,1; 6 jug. 10,9 % ± 0,1.
- **Turnos con una sola jugada posible (carta + objetivo)** (revisar si > 40 %): 2 jug. 0,0 % ± 0,0; 3 jug. 0,0 % ± 0,0; 4 jug. 0,0 % ± 0,0; 5 jug. 0,0 % ± 0,0; 6 jug. 0,2 % ± 0,0.
- **Partidas decididas antes del último vuelo** (revisar si > 25 %): 2 jug. 8,9 % ± 0,6 (umbral ventaja > 16); 3 jug. 10,8 % ± 0,6 (umbral ventaja > 11); 4 jug. 15,8 % ± 0,7 (umbral ventaja > 8); 5 jug. 8,0 % ± 0,5 (umbral ventaja > 9); 6 jug. 8,2 % ± 0,5 (umbral ventaja > 9).
- **Vuelos en los que una carta da > 50 % de las migas del vuelo** (revisar si > 50 %): 2 jug. 30,2 % ± 0,4; 3 jug. 24,9 % ± 0,3; 4 jug. 31,3 % ± 0,3; 5 jug. 26,3 % ± 0,4; 6 jug. 22,1 % ± 0,4.
- **Partidas en las que nadie coge migas del centro** (revisar si > 5 %): 2 jug. 0,03 % ± 0,03; 3 jug. 0,00 % ± 0,00; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Patrón de vuelo más frecuente** (revisar si > 50 %): 2 jug. 32,8 % (cierre · abuelo · gana quien cierra); 3 jug. 38,3 % (cierre · abuelo · gana quien cierra); 4 jug. 33,7 % (cierre · abuelo · gana otro); 5 jug. 42,9 % (cierre · abuelo · gana otro); 6 jug. 46,0 % (cierre · abuelo · gana otro).
- **Remontada: gana yendo última a mitad de partida, buena / novata** (revisar si buena < 2 × novata): 2 jug. 41,2 % ± 3,2 / 7,4 % ± 1,0; 3 jug. 36,1 % ± 4,9 / 2,5 % ± 0,4; 4 jug. 24,4 % ± 4,8 / 2,4 % ± 0,4; 5 jug. 28,6 % ± 5,4 / 3,0 % ± 0,4; 6 jug. 34,5 % ± 5,9 / 2,6 % ± 0,4.
- **Contradicciones**: ninguna partida ha llegado a un caso no cubierto por el manual, DUDAS.md o la propuesta, ni ha roto los invariantes (número exacto de cartas del mazo; migas constantes y cada movimiento con su motivo), comprobados en cada turno.

## 4. Tablas completas (medido; mezcla de estrategias salvo que se indique)

Cada celda: **propuesta** · <sub>v4.2</sub>.


### 1. ¿Se encalla o se eterniza?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos por vuelo: media (P5–P95, máx.) | P95 > 3 × media | 18,4 (9–46, 103) · <sub>v4.2: 9,4 (7–13, 37)</sub> | 23,5 (16–48, 95) · <sub>v4.2: 12,9 (10–17, 34)</sub> | 24,1 (17–45, 89) · <sub>v4.2: 16,5 (12–22, 34)</sub> | 33,1 (26–50, 83) · <sub>v4.2: 20,2 (14–27, 39)</sub> | 39,1 (31–57, 76) · <sub>v4.2: 23,8 (16–32, 41)</sub> |
| Turnos por partida: media (P5–P95, máx.) | informar | 110,3 (69–203, 429) · <sub>v4.2: 37,7 (32–45, 73)</sub> | 140,8 (104–221, 424) · <sub>v4.2: 38,8 (32–46, 63)</sub> | 169,0 (132–245, 429) · <sub>v4.2: 66,1 (56–76, 89)</sub> | 165,6 (141–201, 280) · <sub>v4.2: 100,8 (87–115, 136)</sub> | 195,4 (169–229, 282) · <sub>v4.2: 142,7 (123–162, 180)</sub> |
| Minutos estimados por partida: media (P5–P95) | fuera de 15–30 | 15,2 (11,8–22,9) · <sub>v4.2: ⚠ 7,1 (6,7–7,8)</sub> | 17,7 (14,7–24,4) · <sub>v4.2: ⚠ 6,2 (5,7–6,8)</sub> | 21,1 (18,0–27,4) · <sub>v4.2: ⚠ 9,5 (8,7–10,3)</sub> | 18,8 (16,8–21,8) · <sub>v4.2: ⚠ 13,4 (12,2–14,6)</sub> | 21,3 (19,1–24,1) · <sub>v4.2: 17,9 (16,2–19,5)</sub> |
| Turnos muertos (solo robar o nada) | > 20 % | 5,9 % ± 0,1 · <sub>v4.2: 2,0 % ± 0,1</sub> | 5,2 % ± 0,1 · <sub>v4.2: 1,3 % ± 0,0</sub> | 5,7 % ± 0,1 · <sub>v4.2: 1,1 % ± 0,0</sub> | 3,6 % ± 0,0 · <sub>v4.2: 0,9 % ± 0,0</sub> | 3,2 % ± 0,0 · <sub>v4.2: 0,9 % ± 0,0</sub> |
| Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador | > 5 % | 0,16 % ± 0,03 · <sub>v4.2: 0,11 % ± 0,03</sub> | 0,05 % ± 0,02 · <sub>v4.2: 0,01 % ± 0,01</sub> | 0,02 % ± 0,01 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,01 % ± 0,01 · <sub>v4.2: 0,00 % ± 0,00</sub> |
| Vuelos acabados por bloqueo total | > 1 % | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> |
| Vuelos en los que se agota el mazo | informar | 1,30 % ± 0,09 · <sub>v4.2: 0,00 % ± 0,00</sub> | 2,21 % ± 0,12 · <sub>v4.2: 0,00 % ± 0,00</sub> | 1,40 % ± 0,09 · <sub>v4.2: 0,00 % ± 0,00</sub> | 1,45 % ± 0,10 · <sub>v4.2: 0,00 % ± 0,00</sub> | 5,54 % ± 0,20 · <sub>v4.2: 0,00 % ± 0,00</sub> |

- Minutos estimados por partida: media (P5–P95): 5 s por turno (dato del autor) y 60 s por preparar cada vuelo (supuesto).
- Vuelos en los que se agota el mazo: En la propuesta, al robar la última carta se juega una vuelta más y el vuelo acaba: agotar el mazo es un final previsto, no un atasco. El atasco lo mide «bloqueo total».

### 2. ¿Demasiado corto? ¿Se gana sin jugar?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Vuelos cerrados por quien no robó ninguna carta | informar | 37,5 % ± 0,4 · <sub>v4.2: 72,2 % ± 0,4</sub> | 44,6 % ± 0,4 · <sub>v4.2: 75,4 % ± 0,5</sub> | 48,7 % ± 0,4 · <sub>v4.2: 72,1 % ± 0,4</sub> | 41,3 % ± 0,4 · <sub>v4.2: 65,6 % ± 0,4</sub> | 37,2 % ± 0,4 · <sub>v4.2: 59,3 % ± 0,4</sub> |
| Victorias de quien empieza la partida (estrategias iguales) | se aleja > 5 puntos de 1/N | 49,8 % ± 1,0 (igualado 50,0 %) · <sub>v4.2: 48,7 % ± 1,0 (igualado 50,0 %)</sub> | 33,2 % ± 0,9 (igualado 33,3 %) · <sub>v4.2: 33,1 % ± 0,9 (igualado 33,3 %)</sub> | 25,6 % ± 0,9 (igualado 25,0 %) · <sub>v4.2: 24,6 % ± 0,8 (igualado 25,0 %)</sub> | 20,5 % ± 0,8 (igualado 20,0 %) · <sub>v4.2: 20,1 % ± 0,8 (igualado 20,0 %)</sub> | 16,4 % ± 0,7 (igualado 16,7 %) · <sub>v4.2: 16,8 % ± 0,7 (igualado 16,7 %)</sub> |
| Vuelos ganados por quien empieza ese vuelo (estrategias iguales) | se aleja > 5 puntos de 1/N | 50,5 % ± 0,4 (igualado 50,0 %) · <sub>v4.2: ⚠ 61,5 % ± 0,5 (igualado 50,0 %)</sub> | 33,9 % ± 0,4 (igualado 33,3 %) · <sub>v4.2: ⚠ 46,4 % ± 0,5 (igualado 33,3 %)</sub> | 25,6 % ± 0,3 (igualado 25,0 %) · <sub>v4.2: ⚠ 36,7 % ± 0,4 (igualado 25,0 %)</sub> | 21,7 % ± 0,3 (igualado 20,0 %) · <sub>v4.2: ⚠ 29,1 % ± 0,4 (igualado 20,0 %)</sub> | 18,8 % ± 0,3 (igualado 16,7 %) · <sub>v4.2: ⚠ 23,6 % ± 0,3 (igualado 16,7 %)</sub> |
| Victorias de quien empieza la partida (mezcla) | se aleja > 5 puntos de 1/N | 49,1 % ± 1,0 · <sub>v4.2: 48,6 % ± 1,0</sub> | 33,6 % ± 0,9 · <sub>v4.2: 32,3 % ± 0,9</sub> | 25,4 % ± 0,9 · <sub>v4.2: 25,2 % ± 0,8</sub> | 19,9 % ± 0,8 · <sub>v4.2: 20,5 % ± 0,8</sub> | 16,9 % ± 0,7 · <sub>v4.2: 17,2 % ± 0,7</sub> |
| Vuelos ganados por quien cierra | > 60 % | ⚠ 62,5 % ± 0,3 · <sub>v4.2: ⚠ 90,3 % ± 0,3</sub> | 56,1 % ± 0,4 · <sub>v4.2: ⚠ 77,6 % ± 0,4</sub> | 42,8 % ± 0,3 · <sub>v4.2: ⚠ 65,2 % ± 0,4</sub> | 32,2 % ± 0,4 · <sub>v4.2: 54,5 % ± 0,4</sub> | 26,9 % ± 0,4 · <sub>v4.2: 44,8 % ± 0,4</sub> |
| Peso del bonus de cierre sobre las migas repartidas en el vuelo | > 40 % | 0,0 % ± 0,0 · <sub>v4.2: ⚠ 76,4 % ± 0,3</sub> | 17,2 % ± 0,1 · <sub>v4.2: ⚠ 63,8 % ± 0,3</sub> | 19,2 % ± 0,1 · <sub>v4.2: ⚠ 52,8 % ± 0,3</sub> | 12,8 % ± 0,1 · <sub>v4.2: ⚠ 44,0 % ± 0,2</sub> | 10,9 % ± 0,1 · <sub>v4.2: 36,3 % ± 0,2</sub> |

- Vuelos cerrados por quien no robó ninguna carta: Ya no es umbral (decisión del autor): el cierre se controla con la penalización y con pasar.

### 3. ¿Hay decisiones?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos con una sola jugada posible (carta + objetivo) | > 40 % | 0,0 % ± 0,0 · <sub>v4.2: 29,3 % ± 0,2</sub> | 0,0 % ± 0,0 · <sub>v4.2: 23,9 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 21,5 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 19,8 % ± 0,1</sub> | 0,2 % ± 0,0 · <sub>v4.2: 18,6 % ± 0,1</sub> |
| Turnos con un solo tipo de carta jugable | informar | 0,0 % ± 0,0 · <sub>v4.2: 29,3 % ± 0,2</sub> | 0,0 % ± 0,0 · <sub>v4.2: 24,7 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 22,2 % ± 0,1</sub> | 0,0 % ± 0,0 · <sub>v4.2: 20,4 % ± 0,1</sub> | 0,2 % ± 0,0 · <sub>v4.2: 19,0 % ± 0,1</sub> |
| Turnos en los que se juega una Paloma gris | informar | 24,3 % ± 0,1 · <sub>v4.2: 31,8 % ± 0,1</sub> | 28,2 % ± 0,1 · <sub>v4.2: 31,6 % ± 0,2</sub> | 27,2 % ± 0,1 · <sub>v4.2: 31,5 % ± 0,1</sub> | 28,7 % ± 0,1 · <sub>v4.2: 31,5 % ± 0,1</sub> | 28,8 % ± 0,1 · <sub>v4.2: 31,2 % ± 0,1</sub> |
| Equilibrada contra Azar (enfrentamientos ganados) | < 60 % o > 90 % | ⚠ 94,8 % ± 0,4 · <sub>v4.2: 63,8 % ± 0,9</sub> | 88,7 % ± 0,4 · <sub>v4.2: 63,8 % ± 0,7</sub> | 84,8 % ± 0,4 · <sub>v4.2: 66,5 % ± 0,5</sub> | 79,2 % ± 0,3 · <sub>v4.2: 68,5 % ± 0,4</sub> | 77,6 % ± 0,3 · <sub>v4.2: 70,2 % ± 0,3</sub> |

### 4. ¿Hay tensión hasta el final?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Partidas decididas antes del último vuelo | > 25 % | 8,9 % ± 0,6 (umbral ventaja > 16) · <sub>v4.2: 15,2 % ± 0,7 (umbral ventaja > 6)</sub> | 10,8 % ± 0,6 (umbral ventaja > 11) · <sub>v4.2: 3,4 % ± 0,4 (umbral ventaja > 7)</sub> | 15,8 % ± 0,7 (umbral ventaja > 8) · <sub>v4.2: 6,8 % ± 0,5 (umbral ventaja > 7)</sub> | 8,0 % ± 0,5 (umbral ventaja > 9) · <sub>v4.2: 7,6 % ± 0,5 (umbral ventaja > 8)</sub> | 8,2 % ± 0,5 (umbral ventaja > 9) · <sub>v4.2: 11,2 % ± 0,6 (umbral ventaja > 8)</sub> |
| El líder tras el penúltimo vuelo gana la partida | informar | 90,5 % ± 0,6 · <sub>v4.2: 80,8 % ± 0,8</sub> | 83,4 % ± 0,8 · <sub>v4.2: 75,7 % ± 0,9</sub> | 83,2 % ± 0,8 · <sub>v4.2: 75,8 % ± 0,9</sub> | 77,0 % ± 0,9 · <sub>v4.2: 77,5 % ± 0,9</sub> | 73,6 % ± 0,9 · <sub>v4.2: 79,9 % ± 0,8</sub> |
| Remontadas (gana quien iba último a mitad de partida) | informar | 13,8 % ± 0,7 · <sub>v4.2: 16,7 % ± 0,7</sub> | 8,1 % ± 0,5 · <sub>v4.2: 28,5 % ± 0,9</sub> | 6,4 % ± 0,5 · <sub>v4.2: 11,0 % ± 0,6</sub> | 7,7 % ± 0,5 · <sub>v4.2: 11,9 % ± 0,6</sub> | 6,2 % ± 0,5 · <sub>v4.2: 5,4 % ± 0,4</sub> |
| Cambios de líder por partida (máx.) | informar | 1,1 ± 0,0 (11) · <sub>v4.2: 0,2 ± 0,0 (6)</sub> | 1,7 ± 0,0 (11) · <sub>v4.2: 0,3 ± 0,0 (5)</sub> | 2,1 ± 0,0 (10) · <sub>v4.2: 0,7 ± 0,0 (5)</sub> | 2,8 ± 0,0 (10) · <sub>v4.2: 1,1 ± 0,0 (6)</sub> | 3,4 ± 0,0 (12) · <sub>v4.2: 1,5 ± 0,0 (8)</sub> |
| Diferencia final 1.º–2.º: media (mediana, P90) | informar | 8,8 ± 0,2 (7, 18) · <sub>v4.2: 4,2 ± 0,1 (4, 9)</sub> | 6,5 ± 0,1 (5, 14) · <sub>v4.2: 3,0 ± 0,0 (2, 7)</sub> | 5,3 ± 0,1 (4, 11) · <sub>v4.2: 3,4 ± 0,1 (3, 7)</sub> | 4,4 ± 0,1 (4, 10) · <sub>v4.2: 3,8 ± 0,1 (3, 8)</sub> | 4,3 ± 0,1 (3, 10) · <sub>v4.2: 4,4 ± 0,1 (3, 10)</sub> |
| Vuelos en los que una carta da > 50 % de las migas del vuelo | > 50 % | 30,2 % ± 0,4 · <sub>v4.2: 12,7 % ± 0,3</sub> | 24,9 % ± 0,3 · <sub>v4.2: 20,6 % ± 0,5</sub> | 31,3 % ± 0,3 · <sub>v4.2: 26,9 % ± 0,4</sub> | 26,3 % ± 0,4 · <sub>v4.2: 30,8 % ± 0,4</sub> | 22,1 % ± 0,4 · <sub>v4.2: 33,3 % ± 0,4</sub> |
| Partidas en las que nadie coge migas del centro | > 5 % | 0,03 % ± 0,03 · <sub>v4.2: ⚠ 7,88 % ± 0,53</sub> | 0,00 % ± 0,00 · <sub>v4.2: 4,41 % ± 0,40</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,27 % ± 0,10</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> | 0,00 % ± 0,00 · <sub>v4.2: 0,00 % ± 0,00</sub> |

- Partidas decididas antes del último vuelo: Decidida = el líder tras el penúltimo vuelo aventaja al 2.º en más que el P99 de lo que un jugador gana en un vuelo.
- Remontadas (gana quien iba último a mitad de partida): Ya no es umbral (decisión del autor): lo sustituye la remontada del buen jugador (sección 6).

### 5. ¿Es repetitivo?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Patrón de vuelo más frecuente | > 50 % | 32,8 % (cierre · abuelo · gana quien cierra) · <sub>v4.2: ⚠ 52,7 % (cierre · ninguna · gana quien cierra)</sub> | 38,3 % (cierre · abuelo · gana quien cierra) · <sub>v4.2: 35,0 % (cierre · ninguna · gana quien cierra)</sub> | 33,7 % (cierre · abuelo · gana otro) · <sub>v4.2: 22,5 % (cierre · gaviota · gana quien cierra)</sub> | 42,9 % (cierre · abuelo · gana otro) · <sub>v4.2: 21,5 % (cierre · gaviota · gana quien cierra)</sub> | 46,0 % (cierre · abuelo · gana otro) · <sub>v4.2: 24,9 % (cierre · gaviota · gana otro)</sub> |

- Patrón de vuelo más frecuente: Patrón = cómo acaba el vuelo · carta que más migas dio de golpe · si gana el vuelo quien cierra.

### 6. ¿Cuánto decide saber jugar? (formato duplicado)

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Índice de habilidad (0 % = todo cartas, 100 % = todo juego) | fuera de 40–60 % | 56,0 % ± 2,4 · <sub>v4.2: ⚠ 21,4 % ± 2,3</sub> | ⚠ 60,5 % ± 1,5 · <sub>v4.2: ⚠ 16,9 % ± 1,6</sub> | 49,5 % ± 1,3 · <sub>v4.2: ⚠ 19,2 % ± 1,2</sub> | 46,6 % ± 1,1 · <sub>v4.2: ⚠ 19,1 % ± 1,0</sub> | 46,1 % ± 1,0 · <sub>v4.2: ⚠ 18,8 % ± 0,9</sub> |
| Victorias de la buena jugadora (azar puro = 1/N) | informar | 78,0 % ± 1,2 (1/N = 50 %) · <sub>v4.2: 60,7 % ± 1,1 (1/N = 50 %)</sub> | 73,7 % ± 1,0 (1/N = 33 %) · <sub>v4.2: 44,6 % ± 1,0 (1/N = 33 %)</sub> | 62,2 % ± 1,0 (1/N = 25 %) · <sub>v4.2: 39,4 % ± 0,9 (1/N = 25 %)</sub> | 57,3 % ± 0,9 (1/N = 20 %) · <sub>v4.2: 35,3 % ± 0,8 (1/N = 20 %)</sub> | 55,0 % ± 0,8 (1/N = 17 %) · <sub>v4.2: 32,3 % ± 0,7 (1/N = 17 %)</sub> |
| Remontada: gana yendo última a mitad de partida, buena / novata | buena < 2 × novata | 41,2 % ± 3,2 / 7,4 % ± 1,0 · <sub>v4.2: ⚠ 27,5 % ± 2,4 / 15,0 % ± 1,6</sub> | 36,1 % ± 4,9 / 2,5 % ± 0,4 · <sub>v4.2: ⚠ 21,8 % ± 2,8 / 11,7 % ± 1,5</sub> | 24,4 % ± 4,8 / 2,4 % ± 0,4 · <sub>v4.2: 13,1 % ± 2,1 / 6,0 % ± 0,8</sub> | 28,6 % ± 5,4 / 3,0 % ± 0,4 · <sub>v4.2: 11,6 % ± 2,4 / 5,1 % ± 0,7</sub> | 34,5 % ± 5,9 / 2,6 % ± 0,4 · <sub>v4.2: 9,4 % ± 1,9 / 3,1 % ± 0,5</sub> |

- Índice de habilidad (0 % = todo cartas, 100 % = todo juego): Cada reparto se juega N veces con las mismas cartas; Equilibrada (buena) se sienta cada vez en un asiento y el resto son Novatas. Índice = (victorias de la buena − 1/N) / (1 − 1/N).

**Formato duplicado, 2 jugadores, propuesta** — lo decide el juego (gana la fuerte en los 2 asientos): 58 % · lo deciden las cartas (gana el mismo asiento las 2 veces): 40 % · gana la floja en los 2 asientos: 2 %

### Patrones de vuelo más frecuentes (propuesta)

- 2 jug.: cierre · abuelo · gana quien cierra 32,8 %; cierre · ninguna · gana quien cierra 15,9 %; cierre · gaviota · gana quien cierra 14,5 %
- 3 jug.: cierre · abuelo · gana quien cierra 38,3 %; cierre · abuelo · gana otro 23,8 %; cierre · gaviota · gana quien cierra 14,8 %
- 4 jug.: cierre · abuelo · gana otro 33,7 %; cierre · abuelo · gana quien cierra 31,2 %; cierre · gaviota · gana quien cierra 12,0 %
- 5 jug.: cierre · abuelo · gana otro 42,9 %; cierre · abuelo · gana quien cierra 25,2 %; cierre · gaviota · gana otro 17,1 %
- 6 jug.: cierre · abuelo · gana otro 46,0 %; cierre · abuelo · gana quien cierra 20,6 %; cierre · gaviota · gana otro 19,1 %

## 5. Estrategias en la propuesta (medido)


**2 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,30 ± 0,02 | — | 3 % ± 1 | 45 % ± 3 | 6 % ± 1 | 5 % ± 1 |
| Acaparadora | 1,46 ± 0,03 | 97 % ± 1 | — | 83 % ± 2 | 56 % ± 3 | 56 % ± 3 |
| Cerradora | 0,58 ± 0,03 | 55 % ± 3 | 17 % ± 2 | — | 23 % ± 3 | 22 % ± 3 |
| Agresiva | 1,32 ± 0,03 | 94 % ± 1 | 44 % ± 3 | 77 % ± 3 | — | 49 % ± 3 |
| Equilibrada | 1,34 ± 0,03 | 95 % ± 1 | 44 % ± 3 | 78 % ± 3 | 51 % ± 3 | — |

**3 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,19 ± 0,02 | — | 11 % ± 1 | 51 % ± 2 | 14 % ± 1 | 13 % ± 1 |
| Acaparadora | 1,55 ± 0,04 | 89 % ± 1 | — | 81 % ± 1 | 55 % ± 2 | 54 % ± 2 |
| Cerradora | 0,47 ± 0,03 | 49 % ± 2 | 19 % ± 1 | — | 23 % ± 1 | 19 % ± 1 |
| Agresiva | 1,37 ± 0,04 | 86 % ± 1 | 45 % ± 2 | 77 % ± 1 | — | 48 % ± 2 |
| Equilibrada | 1,43 ± 0,04 | 87 % ± 1 | 46 % ± 2 | 81 % ± 1 | 52 % ± 2 | — |

**4 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,17 ± 0,02 | — | 14 % ± 1 | 57 % ± 1 | 18 % ± 1 | 17 % ± 1 |
| Acaparadora | 1,68 ± 0,04 | 86 % ± 1 | — | 85 % ± 1 | 55 % ± 1 | 55 % ± 1 |
| Cerradora | 0,33 ± 0,02 | 43 % ± 1 | 15 % ± 1 | — | 18 % ± 1 | 17 % ± 1 |
| Agresiva | 1,43 ± 0,04 | 82 % ± 1 | 45 % ± 1 | 82 % ± 1 | — | 49 % ± 1 |
| Equilibrada | 1,40 ± 0,04 | 83 % ± 1 | 45 % ± 1 | 83 % ± 1 | 51 % ± 1 | — |

**5 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,22 ± 0,02 | — | 20 % ± 1 | 60 % ± 1 | 22 % ± 1 | 20 % ± 1 |
| Acaparadora | 1,65 ± 0,05 | 80 % ± 1 | — | 83 % ± 1 | 54 % ± 1 | 52 % ± 1 |
| Cerradora | 0,32 ± 0,02 | 40 % ± 1 | 17 % ± 1 | — | 19 % ± 1 | 18 % ± 1 |
| Agresiva | 1,39 ± 0,04 | 78 % ± 1 | 46 % ± 1 | 81 % ± 1 | — | 48 % ± 1 |
| Equilibrada | 1,42 ± 0,04 | 80 % ± 1 | 48 % ± 1 | 82 % ± 1 | 52 % ± 1 | — |

**6 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,24 ± 0,02 | — | 20 % ± 1 | 59 % ± 1 | 24 % ± 1 | 21 % ± 1 |
| Acaparadora | 1,72 ± 0,05 | 80 % ± 1 | — | 83 % ± 1 | 55 % ± 1 | 53 % ± 1 |
| Cerradora | 0,30 ± 0,02 | 41 % ± 1 | 17 % ± 1 | — | 20 % ± 1 | 18 % ± 1 |
| Agresiva | 1,36 ± 0,04 | 76 % ± 1 | 45 % ± 1 | 80 % ± 1 | — | 48 % ± 1 |
| Equilibrada | 1,38 ± 0,04 | 79 % ± 1 | 47 % ± 1 | 82 % ± 1 | 52 % ± 1 | — |

**Equilibrada contra Azar** (asientos alternos): 2 jug. 94,8 % ± 0,4; 3 jug. 88,7 % ± 0,4; 4 jug. 84,8 % ± 0,4; 5 jug. 79,2 % ± 0,3; 6 jug. 77,6 % ± 0,3.

## 6. Cartas en la propuesta (medido)

"Sin efecto" se mide sin contar a Azar; el umbral se aplica a esa columna. "Gana quien la jugó" es una **correlación**. Con 4–6 jugadores no aparecen las cartas retiradas del mazo.


**2 jugadores** (mezcla; victoria de base por jugador: 50,0 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Cagada en el hombro | 2,97 | 15,9 % | 15,2 % | 52,2 % ± 0,8 | 2,2 |
| Abuelo del banco | 5,65 | 6,6 % | 11,4 % | 51,6 % ± 0,7 | 1,6 |
| Lluvia | 1,44 | 0,0 % | 0,0 % | 50,6 % ± 1,0 | 0,6 |
| Paloma coja | 1,46 | 5,2 % | 4,9 % | 50,5 % ± 0,9 | 0,5 |
| Paloma blanca | 1,49 | 34,5 % | 31,8 % | 50,4 % ± 0,9 | 0,4 |
| En el cable de luz | 1,46 | 17,6 % | 19,1 % | 50,4 % ± 0,9 | 0,4 |
| Estatua llena de cacas | 1,44 | 16,3 % | 17,4 % | 50,4 % ± 1,0 | 0,4 |
| Perro al ataque | 1,47 | 3,5 % | 3,5 % | 50,0 % ± 0,9 | 0,0 |
| Paloma con miga | 27,51 | 0,0 % | 0,0 % | 50,0 % ± 0,7 | 0,0 |
| Paloma gris | 25,99 | por diseño | — | 50,0 % ± 0,7 | 0,0 |
| Palomas dando vueltas | 1,50 | 3,2 % | 3,0 % | 50,0 % ± 0,9 | -0,0 |
| Caca en el parabrisas | 1,47 | 39,0 % | 37,1 % | 49,9 % ± 0,9 | -0,1 |
| Horda de palomas | 1,41 | 22,4 % | 25,4 % | 49,8 % ± 1,0 | -0,2 |
| Boda de palomas | 2,62 | 0,0 % | 0,0 % | 49,7 % ± 0,8 | -0,3 |
| Escondite | 1,24 | 12,9 % | 32,1 % | 49,6 % ± 1,0 | -0,4 |
| Niños corriendo | 1,39 | 0,1 % | 0,1 % | 49,5 % ± 1,0 | -0,5 |
| Mesa de restaurante | 1,44 | 40,3 % | 38,2 % | 49,4 % ± 1,0 | -0,6 |
| Bandada en la plaza | 1,48 | 3,7 % | 3,6 % | 49,0 % ± 0,9 | -1,0 |
| Contenedor de basura | 2,79 | 0,0 % | 0,0 % | 49,0 % ± 0,8 | -1,0 |
| Panadero descuidado | 2,61 | 0,0 % | 0,0 % | 48,2 % ± 0,8 | -1,8 |
| Paloma mensajera | 1,34 | 3,6 % | 3,9 % | 48,2 % ± 1,0 | -1,8 |
| Gaviota atracadora | 2,32 | 2,5 % | 4,4 % | 47,9 % ± 0,8 | -2,1 |

**4 jugadores** (mezcla; victoria de base por jugador: 25,0 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Paloma blanca | 2,78 | 31,4 % | 29,8 % | 26,8 % ± 0,6 | 1,8 |
| Cagada en el hombro | 5,90 | 10,6 % | 11,8 % | 26,4 % ± 0,5 | 1,4 |
| Abuelo del banco | 12,71 | 6,2 % | 10,2 % | 25,8 % ± 0,4 | 0,8 |
| Escondite | 1,70 | 9,8 % | 32,6 % | 25,4 % ± 0,7 | 0,4 |
| Caca en el parabrisas | 2,64 | 29,9 % | 29,3 % | 25,4 % ± 0,6 | 0,4 |
| Boda de palomas | 4,33 | 0,0 % | 0,0 % | 25,2 % ± 0,5 | 0,2 |
| Paloma gris | 45,58 | por diseño | — | 25,0 % ± 0,4 | 0,0 |
| Paloma con miga | 46,96 | 0,0 % | 0,0 % | 25,0 % ± 0,4 | 0,0 |
| Niños corriendo | 2,53 | 0,1 % | 0,1 % | 24,7 % ± 0,6 | -0,3 |
| Palomas dando vueltas | 2,89 | 3,1 % | 3,0 % | 24,2 % ± 0,6 | -0,8 |
| En el cable de luz | 2,90 | 13,9 % | 14,5 % | 23,9 % ± 0,6 | -1,1 |
| Gaviota atracadora | 3,87 | 3,8 % | 5,8 % | 23,8 % ± 0,5 | -1,2 |
| Paloma coja | 2,89 | 5,4 % | 5,2 % | 23,7 % ± 0,6 | -1,3 |
| Panadero descuidado | 4,66 | 0,0 % | 0,0 % | 23,3 % ± 0,5 | -1,7 |

**6 jugadores** (mezcla; victoria de base por jugador: 16,7 %)

| Carta | Jugadas por partida | Sin efecto (sin Azar) | Sin efecto (con Azar) | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|---|
| Paloma blanca | 3,43 | 27,0 % | 25,6 % | 18,1 % ± 0,5 | 1,4 |
| Abuelo del banco | 15,77 | 4,1 % | 7,7 % | 17,6 % ± 0,3 | 0,9 |
| Cagada en el hombro | 7,34 | 9,9 % | 11,9 % | 17,6 % ± 0,4 | 0,9 |
| Escondite | 1,95 | 6,0 % | 30,1 % | 17,1 % ± 0,6 | 0,5 |
| Boda de palomas | 5,03 | 0,0 % | 0,0 % | 16,9 % ± 0,4 | 0,2 |
| Gaviota atracadora | 5,16 | 3,3 % | 5,7 % | 16,8 % ± 0,4 | 0,1 |
| Paloma gris | 56,22 | por diseño | — | 16,7 % ± 0,3 | 0,0 |
| Paloma con miga | 54,73 | 0,0 % | 0,0 % | 16,7 % ± 0,3 | 0,0 |
| Caca en el parabrisas | 3,29 | 25,7 % | 25,4 % | 16,2 % ± 0,4 | -0,4 |
| Niños corriendo | 3,10 | 0,1 % | 0,2 % | 16,0 % ± 0,5 | -0,7 |
| En el cable de luz | 3,64 | 11,9 % | 12,2 % | 15,6 % ± 0,4 | -1,0 |
| Palomas dando vueltas | 3,63 | 3,3 % | 3,2 % | 15,5 % ± 0,4 | -1,2 |
| Panadero descuidado | 5,57 | 0,0 % | 0,0 % | 15,3 % ± 0,4 | -1,3 |
| Paloma coja | 3,59 | 6,3 % | 6,0 % | 15,1 % ± 0,4 | -1,6 |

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

`gris` 14661070, `turno:roba` 2037292, `turno:nada` 36840, `cable:turno_bloqueado` 880513, `cierre:varias_manos` 46440, `vuelo:cierre` 2192459, `vuelo:bloqueo` 91541, `final:desempate_cartas` 41644, `final:empate_compartido` 5562, `escondite:en_turno` 344253, `contenedor:escondido` 17351, `panadero:sin_mazo` 14242, `horda:acepta` 623290, `horda:rechaza` 516485, `abuelo:estatua` 19595, `gaviota:estatua` 17803, `gaviota:blanca` 0, `gaviota:intercambio` 1373462, `cagada:blanca` 8525, `cagada:sin_migas` 561909, `mensajera:ultima_carta` 30020, `bandada:mano_vacia` 7072, `mesa:estatua` 21989, `mesa:centro_vacio` 131875, `mesa:todos` 58434, `mesa:sorteo` 169524, `lluvia:descarta` 1474132, `ninos:no_hay_para_todos` 10748, `pasar` 3831119, `cierre:penalizado` 297802, `escondite:bandada` 5242, `escondite:cable` 11929, `escondite:cagada` 76066, `escondite:coja` 22503, `escondite:contenedor` 15299, `escondite:lluvia` 14815, `escondite:mensajera` 7393, `escondite:ninos` 62783, `escondite:perro` 6122, `escondite:vueltas` 7897

## 9. Interpretación (OPINIÓN, no medido)

_Esto es **opinión** sobre las cifras del informe. No es una medida. Las reglas las decide el autor._

### Lo que se buscaba y lo que se ha conseguido

1. **Mitad estrategia y mitad suerte: conseguido.** Con la propuesta, el índice de habilidad queda entre el 46 % y el 61 % de 2 a 6 jugadores. En el manual v4.2 estaba entre el 17 % y el 21 %. El índice compara el mismo reparto jugado con la buena jugadora en cada asiento, así que separa "me han tocado buenas cartas" de "he jugado bien".
2. **Dar la vuelta al marcador jugando bien: conseguido.** Cuando la buena jugadora va última a mitad de partida, gana el 24–41 % de las veces; la novata, el 2–7 %.
3. **Cerrar ya no es una carrera.** Quien cierra gana el vuelo el 27–63 % de las veces (en la v4.2, el 45–90 %), y el bonus casi no pesa. Correr a cerrar (Cerradora) es la peor estrategia después de Azar.
4. **Botines más grandes.** Las migas pasan al nido solo a mitad de partida y al final, así que lo que hay en juego se multiplica por 2 o 3 respecto a pasar al nido cada vuelo, sin perder habilidad. Esto responde a la sensación de partida "monótona" con 2 jugadores. Si se nota en la mesa, no lo puedo medir.
5. **Duración: 15–21 minutos**, más larga cuanta más gente juega. Se calcula con 5 s por turno (dato del autor) y con 1 minuto por vuelo para recoger y repartir (supuesto mío).
6. **No se encalla.** Al robar la última carta se juega una vuelta más y el vuelo acaba. Los bloqueos totales son casi inexistentes.

### Lo que sigue fuera de umbral

1. **Con 3 jugadores, el índice de habilidad es 60,5 % ± 1,5 (umbral 40–60 %).** Está en el borde: el margen de error cubre el 60 %. Con el mazo de 71 cartas bajaba al 42 % y con 66 quedaba en el 56 %. Se ha preferido 63 para tener solo dos versiones del mazo. La alternativa medida es el mazo de 66 cartas con 3 jugadores. No lo recomiendo: añade una tercera versión del mazo para bajar medio punto por encima del umbral.
2. **Con 2 jugadores, quien cierra gana el vuelo el 63 % de las veces (umbral 60 %).** No creo que sea un problema. Con 2 jugadores no hay bonus y cerrar sin ir primero se castiga, así que quien cierra suele ser quien ya iba ganando. Eso es lo que buscaba el autor: "no cerraré si no voy ganando". El umbral se pensó cuando cerrar era una carrera.
3. **Con 2 jugadores, Equilibrada gana a Azar el 95 % de las veces (umbral 90 %).** El umbral avisa de un juego "resuelto". Pero el índice de habilidad (56 %) dice que las cartas siguen decidiendo casi la mitad de las partidas entre jugadores que piensan. Que un buen jugador gane casi siempre a quien juega al azar es lo esperable cuando la habilidad pesa la mitad. Para mí, ese umbral está pensado para el juego anterior.
4. **"Acaparadora gana a todas".** Gana el 53–59 % de sus enfrentamientos. Con mi criterio (más del 50 % contando el margen de error), eso ya cuenta como dominar. Con el de más del 55 % contra todas, no domina. Qué cuenta como dominar lo decide el autor. Que acumular migas sea lo que mejor funciona encaja con el lema del manual.
5. **"Tu Paloma blanca te impide jugar Gaviota" no ocurre nunca, y no puede ocurrir.** La Blanca se retira al empezar tu turno y la Gaviota solo se juega en tu turno. En el reglamento v5 se ha quitado esa frase.

### Riesgos que el simulador no puede medir

- **Variedad.** Con 4–6 jugadores quedan 12 de los 20 tipos de carta especial. No sé si eso le quita gracia.
- **Pasar.** Se pasa en un 10 % de los turnos. No sé si en la mesa se sentirá lento.
- **Cierres castigados**, sobre todo cuando la regla de oro te obliga a jugar la última carta. Pasar lo suaviza, pero puede sentirse injusto.
- **Seguir en qué vuelo se está.** Pasar al nido a mitad de partida obliga a llevar la cuenta de los vuelos (tira de vuelos y marcador).
- **Los bots no son personas.** La habilidad se ha medido con una buena (Equilibrada) contra novatas (Novata). Entre personas, la diferencia puede ser mayor o menor.

### Lo que haría a continuación

1. Jugar partidas reales con el reglamento v5, con 2, 4 y 6 jugadores, cronometrarlas y apuntar en qué momentos la gente se aburre o duda.
2. Revisar los tres umbrales que se han quedado desfasados: quien cierra gana el vuelo, Equilibrada contra Azar y qué cuenta como dominar.


## 10. Límites del simulador

- No mide diversión, humor ni ambiente de mesa; tampoco si quitar cartas resta variedad que se eche de menos.
- Las estrategias son heurísticas; la habilidad se mide con dos de ellas (Equilibrada y Novata).
- Los minutos usan 5 s por turno (dato del autor) y 60 s por vuelo para recoger y repartir (supuesto).
- Mesa de restaurante va por sorteo, no por reflejos.
- Las reglas que el manual no cierra siguen DUDAS.md.
- Datos brutos de la búsqueda de la propuesta: carpeta `analisis/` (no es otro informe).
