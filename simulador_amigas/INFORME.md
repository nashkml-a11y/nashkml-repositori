# Informe del simulador de ¿Jugamos A-migas? (manual v4.2)

Generado por `python3 -m amigas todo`. 222.000 partidas simuladas. semilla base 20261213. 10.000 partidas por caso, 561 s de cálculo.

**Cómo leerlo.** Las cifras son MEDIDAS: proporción o media e intervalo de confianza al 95 % (± = margen de error). Lo marcado con ⚠ supera el umbral de `METRICAS.md`. La interpretación está aparte, al final, y es OPINIÓN. El simulador no mide la diversión.

**Mesa de restaurante** depende de reflejos: se ha resuelto **al azar** (sorteo uniforme, DUDAS.md n.º 4). Sus cifras no dicen nada de quién es más rápido.

**Las estrategias son programas sencillos**, no personas. Cuando una cifra depende de cómo juegan (quién gana, qué carta "funciona"), puede cambiar con jugadores reales.

## 1. Problemas detectados (medido)

1. **Minutos estimados por partida: media (P5–P95)** (revisar si fuera de 15–30) — en 2, 3, 6 jugadores. 2 jug.: 10,3 (9,5–11,5); 3 jug.: 9,5 (8,5–10,7); 6 jug.: 30,1 (26,8–33,3).
2. **Vuelos cerrados por quien no robó ninguna carta** (revisar si > 30 %) — en 2, 3, 4, 5, 6 jugadores. 2 jug.: 71,5 % ± 0,4; 3 jug.: 74,7 % ± 0,5; 4 jug.: 71,2 % ± 0,4; 5 jug.: 64,5 % ± 0,4; 6 jug.: 58,0 % ± 0,4.
3. **Vuelos ganados por quien empieza ese vuelo (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N) — en 2, 3, 4, 5, 6 jugadores. 2 jug.: 62,3 % ± 0,5 (igualado 50,0 %); 3 jug.: 46,7 % ± 0,5 (igualado 33,3 %); 4 jug.: 37,2 % ± 0,4 (igualado 25,0 %); 5 jug.: 30,0 % ± 0,4 (igualado 20,0 %); 6 jug.: 23,8 % ± 0,3 (igualado 16,7 %).
4. **Vuelos ganados por quien cierra** (revisar si > 60 %) — en 2, 3, 4 jugadores. 2 jug.: 90,0 % ± 0,3; 3 jug.: 77,5 % ± 0,4; 4 jug.: 65,1 % ± 0,4.
5. **Peso del bonus (+2) sobre las migas repartidas en el vuelo** (revisar si > 40 %) — en 2, 3, 4, 5 jugadores. 2 jug.: 75,8 % ± 0,3; 3 jug.: 63,4 % ± 0,3; 4 jug.: 53,1 % ± 0,3; 5 jug.: 43,7 % ± 0,2.
6. **Remontadas (gana quien iba último a mitad de partida)** (revisar si < 10 %) — en 6 jugadores. 6 jug.: 5,4 % ± 0,4.
7. **Partidas en las que nadie coge migas del centro** (revisar si > 5 %) — en 2 jugadores. 2 jug.: 7,27 % ± 0,51.
8. **Patrón de vuelo más frecuente** (revisar si > 50 %) — en 2 jugadores. 2 jug.: 51,6 % (cierre · ninguna · gana quien cierra).
9. **Cartas sin efecto en más del 50 % de sus usos**: Paloma blanca (2 jug. 100 %, 3 jug. 100 %, 4 jug. 100 %, 5 jug. 100 %, 6 jug. 100 %); En el cable de luz (2 jug. 71 %, 3 jug. 53 %); Cagada en el hombro (2 jug. 86 %, 3 jug. 79 %, 4 jug. 73 %, 5 jug. 66 %, 6 jug. 61 %); Escondite (2 jug. 83 %, 3 jug. 79 %, 4 jug. 76 %, 5 jug. 72 %, 6 jug. 69 %); Estatua llena de cacas (2 jug. 95 %, 3 jug. 92 %, 4 jug. 89 %, 5 jug. 85 %, 6 jug. 82 %).
10. **Cartas cuya relación con ganar se aleja > 15 puntos**: Abuelo del banco (3 jug. 15). Es una correlación, no una causa (ver sección 5).
11. **Reglas que no se han activado nunca** en 222000 partidas: `turno:nada`, `vuelo:bloqueo`, `panadero:sin_mazo`, `gaviota:blanca`, `ninos:no_hay_para_todos`.

### Casos raros contados (medido, todas las partidas)

- Mensajera como última carta: cierra (y cobra el bonus) el rival: 28762 veces.
- Escondite usado como última carta: cierra quien se esconde: 8634 veces.
- Perro deja sin cartas a su objetivo, que cierra y cobra el bonus: 9831 veces.
- Varias manos vacías a la vez al resolver un efecto: 40024 veces.

## 2. Lo que funciona (medido, dentro del umbral en todas las mesas)

- **Turnos por vuelo: media (P5–P95, máx.)** (revisar si P95 > 3 × media): 2 jug. 9,5 (7–13, 41); 3 jug. 13,1 (10–17, 35); 4 jug. 16,7 (12–22, 36); 5 jug. 20,4 (14–27, 37); 6 jug. 24,1 (16–32, 42).
- **Turnos muertos (solo robar o nada)** (revisar si > 20 %): 2 jug. 2,1 % ± 0,1; 3 jug. 1,3 % ± 0,0; 4 jug. 1,1 % ± 0,0; 5 jug. 0,9 % ± 0,0; 6 jug. 0,9 % ± 0,0.
- **Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador** (revisar si > 5 %): 2 jug. 0,13 % ± 0,04; 3 jug. 0,01 % ± 0,01; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Vuelos acabados por bloqueo total** (revisar si > 1 %): 2 jug. 0,00 % ± 0,00; 3 jug. 0,00 % ± 0,00; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Vuelos en los que se agota el mazo** (revisar si > 1 %): 2 jug. 0,00 % ± 0,00; 3 jug. 0,00 % ± 0,00; 4 jug. 0,00 % ± 0,00; 5 jug. 0,00 % ± 0,00; 6 jug. 0,00 % ± 0,00.
- **Victorias de quien empieza la partida (estrategias iguales)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 48,1 % ± 1,0 (igualado 50,0 %); 3 jug. 33,0 % ± 0,9 (igualado 33,3 %); 4 jug. 24,2 % ± 0,8 (igualado 25,0 %); 5 jug. 20,5 % ± 0,8 (igualado 20,0 %); 6 jug. 16,8 % ± 0,7 (igualado 16,7 %).
- **Victorias de quien empieza la partida (mezcla)** (revisar si se aleja > 5 puntos de 1/N): 2 jug. 49,0 % ± 1,0; 3 jug. 32,8 % ± 0,9; 4 jug. 25,6 % ± 0,9; 5 jug. 20,4 % ± 0,8; 6 jug. 16,7 % ± 0,7.
- **Turnos con una sola jugada posible (carta + objetivo)** (revisar si > 40 %): 2 jug. 29,6 % ± 0,2; 3 jug. 24,1 % ± 0,1; 4 jug. 21,9 % ± 0,1; 5 jug. 20,2 % ± 0,1; 6 jug. 18,9 % ± 0,1.
- **Equilibrada contra Azar (enfrentamientos ganados)** (revisar si < 60 % o > 90 %): 2 jug. 63,7 % ± 0,9; 3 jug. 62,8 % ± 0,7; 4 jug. 65,7 % ± 0,5; 5 jug. 68,4 % ± 0,4; 6 jug. 69,9 % ± 0,3.
- **Partidas decididas antes del último vuelo** (revisar si > 25 %): 2 jug. 14,6 % ± 0,7 (umbral ventaja > 6); 3 jug. 3,2 % ± 0,3 (umbral ventaja > 7); 4 jug. 6,5 % ± 0,5 (umbral ventaja > 7); 5 jug. 7,5 % ± 0,5 (umbral ventaja > 8); 6 jug. 10,4 % ± 0,6 (umbral ventaja > 8).
- **Vuelos en los que una carta da > 50 % de las migas del vuelo** (revisar si > 50 %): 2 jug. 12,9 % ± 0,3; 3 jug. 21,1 % ± 0,5; 4 jug. 26,6 % ± 0,4; 5 jug. 31,4 % ± 0,4; 6 jug. 33,3 % ± 0,4.
- **Contradicciones**: ninguna partida ha llegado a una situación no cubierta por el manual o por DUDAS.md, ni ha roto los invariantes (71 cartas; migas constantes y cada movimiento con su motivo), comprobados en cada turno de cada partida.
- **Ninguna estrategia gana a todas las demás en todas las mesas.**

## 3. Tablas completas (medido; mezcla de estrategias salvo que se indique)


### 1. ¿Se encalla o se eterniza?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos por vuelo: media (P5–P95, máx.) | P95 > 3 × media | 9,5 (7–13, 41) | 13,1 (10–17, 35) | 16,7 (12–22, 36) | 20,4 (14–27, 37) | 24,1 (16–32, 42) |
| Turnos por partida: media (P5–P95, máx.) | informar | 38,0 (33–45, 69) | 39,2 (33–46, 64) | 67,0 (57–77, 89) | 102,1 (88–116, 137) | 144,7 (125–164, 187) |
| Minutos estimados por partida: media (P5–P95) | fuera de 15–30 | ⚠ 10,3 (9,5–11,5) | ⚠ 9,5 (8,5–10,7) | 15,2 (13,5–16,8) | 22,0 (19,7–24,3) | ⚠ 30,1 (26,8–33,3) |
| Turnos muertos (solo robar o nada) | > 20 % | 2,1 % ± 0,1 | 1,3 % ± 0,0 | 1,1 % ± 0,0 | 0,9 % ± 0,0 | 0,9 % ± 0,0 |
| Vuelos con racha ≥ 4 turnos muertos seguidos de un jugador | > 5 % | 0,13 % ± 0,04 | 0,01 % ± 0,01 | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 |
| Vuelos acabados por bloqueo total | > 1 % | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 |
| Vuelos en los que se agota el mazo | > 1 % | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 | 0,00 % ± 0,00 |

- Minutos estimados por partida: media (P5–P95): Supuesto: 10 s por turno y 60 s por preparar cada vuelo (config/v42.toml).

### 2. ¿Demasiado corto? ¿Se gana sin jugar?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Vuelos cerrados por quien no robó ninguna carta | > 30 % | ⚠ 71,5 % ± 0,4 | ⚠ 74,7 % ± 0,5 | ⚠ 71,2 % ± 0,4 | ⚠ 64,5 % ± 0,4 | ⚠ 58,0 % ± 0,4 |
| Victorias de quien empieza la partida (estrategias iguales) | se aleja > 5 puntos de 1/N | 48,1 % ± 1,0 (igualado 50,0 %) | 33,0 % ± 0,9 (igualado 33,3 %) | 24,2 % ± 0,8 (igualado 25,0 %) | 20,5 % ± 0,8 (igualado 20,0 %) | 16,8 % ± 0,7 (igualado 16,7 %) |
| Vuelos ganados por quien empieza ese vuelo (estrategias iguales) | se aleja > 5 puntos de 1/N | ⚠ 62,3 % ± 0,5 (igualado 50,0 %) | ⚠ 46,7 % ± 0,5 (igualado 33,3 %) | ⚠ 37,2 % ± 0,4 (igualado 25,0 %) | ⚠ 30,0 % ± 0,4 (igualado 20,0 %) | ⚠ 23,8 % ± 0,3 (igualado 16,7 %) |
| Victorias de quien empieza la partida (mezcla) | se aleja > 5 puntos de 1/N | 49,0 % ± 1,0 | 32,8 % ± 0,9 | 25,6 % ± 0,9 | 20,4 % ± 0,8 | 16,7 % ± 0,7 |
| Vuelos ganados por quien cierra | > 60 % | ⚠ 90,0 % ± 0,3 | ⚠ 77,5 % ± 0,4 | ⚠ 65,1 % ± 0,4 | 54,0 % ± 0,4 | 44,9 % ± 0,4 |
| Peso del bonus (+2) sobre las migas repartidas en el vuelo | > 40 % | ⚠ 75,8 % ± 0,3 | ⚠ 63,4 % ± 0,3 | ⚠ 53,1 % ± 0,3 | ⚠ 43,7 % ± 0,2 | 36,4 % ± 0,2 |

### 3. ¿Hay decisiones?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Turnos con una sola jugada posible (carta + objetivo) | > 40 % | 29,6 % ± 0,2 | 24,1 % ± 0,1 | 21,9 % ± 0,1 | 20,2 % ± 0,1 | 18,9 % ± 0,1 |
| Turnos con un solo tipo de carta jugable | informar | 29,6 % ± 0,2 | 25,0 % ± 0,1 | 22,6 % ± 0,1 | 20,8 % ± 0,1 | 19,4 % ± 0,1 |
| Turnos en los que se juega una Paloma gris | informar | 31,7 % ± 0,1 | 31,7 % ± 0,1 | 32,1 % ± 0,1 | 31,8 % ± 0,1 | 32,0 % ± 0,1 |
| Equilibrada contra Azar (enfrentamientos ganados) | < 60 % o > 90 % | 63,7 % ± 0,9 | 62,8 % ± 0,7 | 65,7 % ± 0,5 | 68,4 % ± 0,4 | 69,9 % ± 0,3 |
| Techo de habilidad: Previsora contra Azar (diagnóstico) | informar | 67,5 % ± 4,6 (400 part.) | 63,1 % ± 3,3 (400 part.) | 66,5 % ± 2,3 (400 part.) | 69,2 % ± 1,8 (400 part.) | 69,7 % ± 1,5 (400 part.) |

- Techo de habilidad: Previsora contra Azar (diagnóstico): Previsora simula el resto del vuelo antes de cada jugada (amigas/previsora.py). No es una de las cinco estrategias pedidas; sirve para saber si una estrategia mucho mejor gana mucho más.

### 4. ¿Hay tensión hasta el final?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Partidas decididas antes del último vuelo | > 25 % | 14,6 % ± 0,7 (umbral ventaja > 6) | 3,2 % ± 0,3 (umbral ventaja > 7) | 6,5 % ± 0,5 (umbral ventaja > 7) | 7,5 % ± 0,5 (umbral ventaja > 8) | 10,4 % ± 0,6 (umbral ventaja > 8) |
| El líder tras el penúltimo vuelo gana la partida | informar | 81,2 % ± 0,8 | 75,5 % ± 0,9 | 77,0 % ± 0,9 | 79,2 % ± 0,8 | 80,2 % ± 0,8 |
| Remontadas (gana quien iba último a mitad de partida) | < 10 % | 16,5 % ± 0,7 | 29,0 % ± 0,9 | 11,2 % ± 0,6 | 12,0 % ± 0,6 | ⚠ 5,4 % ± 0,4 |
| Cambios de líder por partida (máx.) | informar | 0,2 ± 0,0 (4) | 0,3 ± 0,0 (4) | 0,7 ± 0,0 (7) | 1,1 ± 0,0 (8) | 1,5 ± 0,0 (7) |
| Diferencia final 1.º–2.º: media (mediana, P90) | informar | 4,1 ± 0,1 (4, 9) | 3,0 ± 0,0 (2, 6) | 3,4 ± 0,1 (3, 7) | 3,9 ± 0,1 (3, 8) | 4,3 ± 0,1 (3, 9) |
| Vuelos en los que una carta da > 50 % de las migas del vuelo | > 50 % | 12,9 % ± 0,3 | 21,1 % ± 0,5 | 26,6 % ± 0,4 | 31,4 % ± 0,4 | 33,3 % ± 0,4 |
| Partidas en las que nadie coge migas del centro | > 5 % | ⚠ 7,27 % ± 0,51 | 3,88 % ± 0,38 | 0,28 % ± 0,10 | 0,00 % ± 0,00 | 0,00 % ± 0,00 |

- Partidas decididas antes del último vuelo: Decidida = el líder tras el penúltimo vuelo aventaja al 2.º en más que el P99 de lo que un jugador gana en un vuelo.

### 5. ¿Es repetitivo?

| Medida | Revisar si | 2 jug. | 3 jug. | 4 jug. | 5 jug. | 6 jug. |
|---|---|---|---|---|---|---|
| Patrón de vuelo más frecuente | > 50 % | ⚠ 51,6 % (cierre · ninguna · gana quien cierra) | 34,4 % (cierre · ninguna · gana quien cierra) | 22,7 % (cierre · ninguna · gana quien cierra) | 21,7 % (cierre · gaviota · gana quien cierra) | 24,7 % (cierre · gaviota · gana otro) |

- Patrón de vuelo más frecuente: Patrón = cómo acaba el vuelo · carta que más migas dio de golpe · si gana el vuelo quien cierra.

### Patrones de vuelo más frecuentes

- 2 jug.: cierre · ninguna · gana quien cierra 51,6 %; cierre · gaviota · gana quien cierra 18,5 %; cierre · abuelo · gana quien cierra 18,0 %
- 3 jug.: cierre · ninguna · gana quien cierra 34,4 %; cierre · gaviota · gana quien cierra 21,9 %; cierre · abuelo · gana quien cierra 20,5 %
- 4 jug.: cierre · ninguna · gana quien cierra 22,7 %; cierre · gaviota · gana quien cierra 22,1 %; cierre · abuelo · gana quien cierra 20,9 %
- 5 jug.: cierre · gaviota · gana quien cierra 21,7 %; cierre · abuelo · gana quien cierra 20,6 %; cierre · gaviota · gana otro 19,7 %
- 6 jug.: cierre · gaviota · gana otro 24,7 %; cierre · abuelo · gana otro 23,3 %; cierre · gaviota · gana quien cierra 20,4 %

## 4. Estrategias (medido)


**2 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,78 ± 0,03 | — | 42 % ± 3 | 41 % ± 3 | 38 % ± 3 | 35 % ± 3 |
| Acaparadora | 0,96 ± 0,03 | 58 % ± 3 | — | 45 % ± 3 | 47 % ± 3 | 42 % ± 3 |
| Cerradora | 1,05 ± 0,03 | 59 % ± 3 | 55 % ± 3 | — | 49 % ± 3 | 47 % ± 3 |
| Agresiva | 1,06 ± 0,03 | 62 % ± 3 | 53 % ± 3 | 51 % ± 3 | — | 47 % ± 3 |
| Equilibrada | 1,14 ± 0,03 | 65 % ± 3 | 58 % ± 3 | 53 % ± 3 | 53 % ± 3 | — |

**3 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,64 ± 0,03 | — | 38 % ± 2 | 38 % ± 2 | 36 % ± 2 | 36 % ± 2 |
| Acaparadora | 1,13 ± 0,04 | 62 % ± 2 | — | 51 % ± 2 | 51 % ± 2 | 50 % ± 2 |
| Cerradora | 1,01 ± 0,04 | 62 % ± 2 | 49 % ± 2 | — | 50 % ± 2 | 48 % ± 2 |
| Agresiva | 1,10 ± 0,04 | 64 % ± 2 | 49 % ± 2 | 50 % ± 2 | — | 51 % ± 2 |
| Equilibrada | 1,14 ± 0,04 | 64 % ± 2 | 50 % ± 2 | 52 % ± 2 | 49 % ± 2 | — |

**4 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,51 ± 0,03 | — | 34 % ± 1 | 35 % ± 1 | 36 % ± 1 | 34 % ± 1 |
| Acaparadora | 1,24 ± 0,04 | 66 % ± 1 | — | 53 % ± 1 | 52 % ± 1 | 52 % ± 1 |
| Cerradora | 0,99 ± 0,04 | 65 % ± 1 | 47 % ± 1 | — | 49 % ± 1 | 48 % ± 1 |
| Agresiva | 1,12 ± 0,04 | 64 % ± 1 | 48 % ± 1 | 51 % ± 1 | — | 49 % ± 1 |
| Equilibrada | 1,14 ± 0,04 | 66 % ± 1 | 48 % ± 1 | 52 % ± 1 | 51 % ± 1 | — |

**5 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,40 ± 0,03 | — | 31 % ± 1 | 33 % ± 1 | 33 % ± 1 | 31 % ± 1 |
| Acaparadora | 1,30 ± 0,04 | 69 % ± 1 | — | 54 % ± 1 | 52 % ± 1 | 51 % ± 1 |
| Cerradora | 0,92 ± 0,04 | 67 % ± 1 | 46 % ± 1 | — | 49 % ± 1 | 47 % ± 1 |
| Agresiva | 1,14 ± 0,04 | 67 % ± 1 | 48 % ± 1 | 51 % ± 1 | — | 48 % ± 1 |
| Equilibrada | 1,24 ± 0,04 | 69 % ± 1 | 49 % ± 1 | 53 % ± 1 | 52 % ± 1 | — |

**6 jugadores** — cuota de victoria por asiento × N (1,00 = reparto igualado) y enfrentamientos (fila gana a columna):

| Estrategia | Victorias × N | Azar | Acaparadora | Cerradora | Agresiva | Equilibrada |
|---|---|---|---|---|---|---|
| Azar | 0,36 ± 0,03 | — | 29 % ± 1 | 30 % ± 1 | 31 % ± 1 | 30 % ± 1 |
| Acaparadora | 1,39 ± 0,05 | 71 % ± 1 | — | 54 % ± 1 | 53 % ± 1 | 52 % ± 1 |
| Cerradora | 0,93 ± 0,04 | 70 % ± 1 | 46 % ± 1 | — | 49 % ± 1 | 48 % ± 1 |
| Agresiva | 1,15 ± 0,04 | 69 % ± 1 | 47 % ± 1 | 51 % ± 1 | — | 49 % ± 1 |
| Equilibrada | 1,18 ± 0,04 | 70 % ± 1 | 48 % ± 1 | 52 % ± 1 | 51 % ± 1 | — |

**Contra Azar** (asientos alternos, rotando quién empieza):

- 2 jug.: Equilibrada gana el 63,7 % ± 0,9 de sus enfrentamientos con Azar; Previsora (diagnóstico), el 67,5 % ± 4,6.
- 3 jug.: Equilibrada gana el 62,8 % ± 0,7 de sus enfrentamientos con Azar; Previsora (diagnóstico), el 63,1 % ± 3,3.
- 4 jug.: Equilibrada gana el 65,7 % ± 0,5 de sus enfrentamientos con Azar; Previsora (diagnóstico), el 66,5 % ± 2,3.
- 5 jug.: Equilibrada gana el 68,4 % ± 0,4 de sus enfrentamientos con Azar; Previsora (diagnóstico), el 69,2 % ± 1,8.
- 6 jug.: Equilibrada gana el 69,9 % ± 0,3 de sus enfrentamientos con Azar; Previsora (diagnóstico), el 69,7 % ± 1,5.

## 5. Cartas (medido)

"Gana quien la jugó" = cuota de victoria de los jugadores que la jugaron al menos una vez. Es una **correlación**: quien juega más cartas (porque roba más o dura más) aparece más.


**2 jugadores** (mezcla; victoria de base por jugador: 50,0 %)

| Carta | Jugadas por partida | Sin efecto | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|
| Abuelo del banco | 1,20 | 17,2 % | 60,2 % ± 1,0 | 10,2 |
| Gaviota atracadora | 1,19 | 15,1 % | 59,4 % ± 1,0 | 9,4 |
| Paloma coja | 0,61 | 1,8 % | 55,9 % ± 1,3 | 5,9 |
| Contenedor de basura | 1,12 | 0,0 % | 55,5 % ± 1,0 | 5,5 |
| Escondite | 0,51 | ⚠ 83,5 % | 53,8 % ± 1,4 | 3,8 |
| Boda de palomas | 0,91 | 0,0 % | 53,4 % ± 1,1 | 3,4 |
| Horda de palomas | 0,55 | 31,0 % | 52,2 % ± 1,4 | 2,2 |
| Caca en el parabrisas | 0,62 | 46,9 % | 51,2 % ± 1,3 | 1,2 |
| Mesa de restaurante | 0,61 | 49,6 % | 51,1 % ± 1,3 | 1,1 |
| Estatua llena de cacas | 0,60 | ⚠ 95,0 % | 50,9 % ± 1,3 | 0,9 |
| Lluvia | 0,56 | 0,1 % | 50,8 % ± 1,4 | 0,8 |
| Cagada en el hombro | 1,21 | ⚠ 86,4 % | 50,7 % ± 1,0 | 0,7 |
| Niños corriendo | 0,55 | 0,0 % | 50,4 % ± 1,4 | 0,4 |
| En el cable de luz | 0,60 | ⚠ 70,7 % | 50,3 % ± 1,3 | 0,3 |
| Paloma con miga | 11,06 | 0,0 % | 50,0 % ± 0,7 | 0,0 |
| Paloma gris | 12,05 | por diseño | 50,0 % ± 0,7 | 0,0 |
| Paloma blanca | 0,60 | ⚠ 99,7 % | 49,7 % ± 1,3 | -0,3 |
| Palomas dando vueltas | 0,60 | 0,5 % | 49,3 % ± 1,3 | -0,7 |
| Bandada en la plaza | 0,60 | 4,8 % | 49,1 % ± 1,3 | -0,9 |
| Paloma mensajera | 0,59 | 1,4 % | 45,2 % ± 1,3 | -4,8 |
| Perro al ataque | 0,56 | 1,1 % | 43,9 % ± 1,4 | -6,1 |
| Panadero descuidado | 0,81 | 0,0 % | 41,4 % ± 1,2 | -8,6 |

**4 jugadores** (mezcla; victoria de base por jugador: 25,0 %)

| Carta | Jugadas por partida | Sin efecto | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|
| Abuelo del banco | 2,29 | 11,6 % | 37,9 % ± 0,7 | 12,9 |
| Gaviota atracadora | 2,27 | 11,3 % | 36,6 % ± 0,7 | 11,6 |
| Escondite | 0,84 | ⚠ 75,7 % | 28,3 % ± 1,0 | 3,3 |
| Boda de palomas | 1,40 | 0,0 % | 27,4 % ± 0,8 | 2,4 |
| Paloma coja | 1,23 | 1,5 % | 26,4 % ± 0,8 | 1,4 |
| Horda de palomas | 0,99 | 14,1 % | 26,1 % ± 0,9 | 1,1 |
| Lluvia | 0,94 | 0,0 % | 26,0 % ± 0,9 | 1,0 |
| Cagada en el hombro | 2,44 | ⚠ 72,6 % | 25,7 % ± 0,6 | 0,7 |
| Mesa de restaurante | 1,08 | 39,4 % | 25,1 % ± 0,9 | 0,1 |
| Paloma con miga | 19,29 | 0,0 % | 25,0 % ± 0,4 | 0,0 |
| Paloma gris | 21,53 | por diseño | 25,0 % ± 0,4 | -0,0 |
| Caca en el parabrisas | 1,20 | 28,8 % | 25,0 % ± 0,8 | -0,0 |
| Contenedor de basura | 2,02 | 0,0 % | 24,9 % ± 0,7 | -0,1 |
| Paloma blanca | 1,17 | ⚠ 99,8 % | 24,9 % ± 0,8 | -0,1 |
| Niños corriendo | 1,03 | 0,0 % | 24,8 % ± 0,9 | -0,2 |
| Estatua llena de cacas | 1,19 | ⚠ 89,1 % | 24,8 % ± 0,8 | -0,2 |
| Paloma mensajera | 1,20 | 1,2 % | 24,4 % ± 0,8 | -0,6 |
| Palomas dando vueltas | 1,22 | 0,4 % | 24,4 % ± 0,8 | -0,6 |
| Bandada en la plaza | 1,20 | 2,1 % | 24,2 % ± 0,8 | -0,8 |
| En el cable de luz | 1,21 | 47,6 % | 24,0 % ± 0,8 | -1,0 |
| Perro al ataque | 1,10 | 1,1 % | 22,5 % ± 0,8 | -2,5 |
| Panadero descuidado | 1,19 | 0,0 % | 18,8 % ± 0,7 | -6,2 |

**6 jugadores** (mezcla; victoria de base por jugador: 16,7 %)

| Carta | Jugadas por partida | Sin efecto | Gana quien la jugó | Diferencia (puntos) |
|---|---|---|---|---|
| Abuelo del banco | 5,22 | 11,0 % | 23,6 % ± 0,4 | 6,9 |
| Gaviota atracadora | 5,16 | 10,4 % | 23,4 % ± 0,4 | 6,7 |
| Escondite | 1,80 | ⚠ 68,6 % | 18,1 % ± 0,6 | 1,4 |
| Boda de palomas | 2,79 | 0,0 % | 17,7 % ± 0,5 | 1,0 |
| Cagada en el hombro | 5,64 | ⚠ 61,0 % | 17,5 % ± 0,4 | 0,8 |
| Horda de palomas | 2,19 | 6,3 % | 17,3 % ± 0,5 | 0,7 |
| Lluvia | 1,91 | 0,0 % | 17,2 % ± 0,6 | 0,5 |
| Paloma mensajera | 2,78 | 1,2 % | 16,9 % ± 0,5 | 0,2 |
| Mesa de restaurante | 2,34 | 41,6 % | 16,7 % ± 0,5 | 0,0 |
| Caca en el parabrisas | 2,68 | 23,9 % | 16,7 % ± 0,5 | 0,0 |
| Paloma con miga | 41,71 | 0,0 % | 16,7 % ± 0,3 | 0,0 |
| Paloma gris | 46,38 | por diseño | 16,7 % ± 0,3 | -0,0 |
| Contenedor de basura | 4,43 | 0,0 % | 16,5 % ± 0,4 | -0,1 |
| En el cable de luz | 2,82 | 42,5 % | 16,5 % ± 0,5 | -0,2 |
| Paloma blanca | 2,64 | ⚠ 99,9 % | 16,5 % ± 0,5 | -0,2 |
| Paloma coja | 2,81 | 1,2 % | 16,4 % ± 0,5 | -0,2 |
| Bandada en la plaza | 2,74 | 1,6 % | 16,4 % ± 0,5 | -0,2 |
| Niños corriendo | 2,46 | 0,0 % | 16,3 % ± 0,5 | -0,4 |
| Estatua llena de cacas | 2,71 | ⚠ 82,4 % | 16,3 % ± 0,5 | -0,4 |
| Palomas dando vueltas | 2,81 | 0,6 % | 16,1 % ± 0,5 | -0,6 |
| Perro al ataque | 2,51 | 1,1 % | 15,3 % ± 0,5 | -1,4 |
| Panadero descuidado | 2,33 | 0,0 % | 13,4 % ± 0,5 | -3,3 |

## 6. Variantes (medido)


### 2 Palomas grises → 2 Abuelos (mezcla)

| Medida | 2 jug. v4.2 → variante | 3 jug. v4.2 → variante | 4 jug. v4.2 → variante | 5 jug. v4.2 → variante | 6 jug. v4.2 → variante |
|---|---|---|---|---|---|
| Turnos por vuelo | 9,5 → 9,6 | 13,1 → 13,1 | 16,7 → 16,7 | 20,4 → 20,4 | 24,1 → 24,1 |
| Minutos por partida | 10,3 → 10,4 | 9,5 → 9,6 | 15,2 → 15,2 | 22,0 → 22,0 | 30,1 → 30,1 |
| Una carta da > 50 % del vuelo | 13 % ± 0 → 16 % ± 0 | 21 % ± 0 → 23 % ± 0 | 27 % ± 0 → 27 % ± 0 | 31 % ± 0 → 28 % ± 0 | 33 % ± 0 → 27 % ± 0 |
| Gana el vuelo quien cierra | 90 % ± 0 → 86 % ± 0 | 77 % ± 0 → 71 % ± 0 | 65 % ± 0 → 58 % ± 0 | 54 % ± 0 → 46 % ± 0 | 45 % ± 0 → 38 % ± 0 |
| Peso del bonus | 76 % ± 0 → 68 % ± 0 | 63 % ± 0 → 54 % ± 0 | 53 % ± 0 → 43 % ± 0 | 44 % ± 0 → 34 % ± 0 | 36 % ± 0 → 28 % ± 0 |
| Nadie coge del centro | 7,3 % ± 0,5 → 2,3 % ± 0,3 | 3,9 % ± 0,4 → 1,0 % ± 0,2 | 0,3 % ± 0,1 → 0,0 % ± 0,0 | 0,0 % ± 0,0 → 0,0 % ± 0,0 | 0,0 % ± 0,0 → 0,0 % ± 0,0 |
| Remontadas | 16 % ± 1 → 19 % ± 1 | 29 % ± 1 → 24 % ± 1 | 11 % ± 1 → 10 % ± 1 | 12 % ± 1 → 9 % ± 1 | 5 % ± 0 → 4 % ± 0 |
| Decididas antes del último vuelo | 15 % ± 1 → 12 % ± 1 | 3 % ± 0 → 4 % ± 0 | 6 % ± 0 → 6 % ± 0 | 8 % ± 1 → 9 % ± 1 | 10 % ± 1 → 10 % ± 1 |
| Turnos con una sola jugada | 30 % ± 0 → 29 % ± 0 | 24 % ± 0 → 23 % ± 0 | 22 % ± 0 → 21 % ± 0 | 20 % ± 0 → 20 % ± 0 | 19 % ± 0 → 18 % ± 0 |
| Turnos con Paloma gris | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 28 % ± 0 | 32 % ± 0 → 28 % ± 0 |
| Abuelo: diferencia de victoria (puntos) | 10,2 → 6,3 | 15,3 → 10,2 | 12,9 → 6,9 | 9,4 → 4,3 | 6,9 → 2,7 |

### 2 jugadores: 4 vuelos frente a 6

| Medida | 4 vuelos (v4.2) | 6 vuelos |
|---|---|---|
| Minutos por partida | 10,3 | 15,5 |
| Turnos por partida | 38,0 | 56,9 |
| Gana quien empieza la partida (iguales) | 48,1 % ± 1,0 | 48,5 % ± 1,0 |
| Remontadas | 16,5 % ± 0,7 | 21,6 % ± 0,8 |
| Decididas antes del último vuelo | 14,6 % ± 0,7 | 26,5 % ± 0,9 |
| El líder tras el penúltimo vuelo gana | 81,2 % ± 0,8 | 86,0 % ± 0,7 |
| Cambios de líder por partida | 0,2 ± 0,0 | 0,3 ± 0,0 |
| Diferencia final 1.º–2.º | 4,1 ± 0,1 | 5,2 ± 0,1 |
| Victorias de Azar × N | 0,78 | 0,73 |
| Nadie coge del centro | 7,3 % ± 0,5 | 2,1 % ± 0,3 |

## 7. Cobertura de reglas (medido)

Veces que se ha activado cada rama de regla, en todas las partidas:

`gris` 5201086, `turno:roba` 218933, `turno:nada` 0, `cable:turno_bloqueado` 302058, `cierre:varias_manos` 40024, `vuelo:cierre` 1008800, `vuelo:bloqueo` 0, `final:desempate_cartas` 21102, `final:empate_compartido` 3083, `escondite:en_turno` 162369, `contenedor:escondido` 7447, `panadero:sin_mazo` 0, `horda:acepta` 449546, `horda:rechaza` 345574, `abuelo:estatua` 15719, `gaviota:estatua` 13436, `gaviota:blanca` 0, `gaviota:intercambio` 495585, `cagada:blanca` 7184, `cagada:sin_migas` 417472, `mensajera:ultima_carta` 28762, `bandada:mano_vacia` 4352, `mesa:estatua` 17819, `mesa:centro_vacio` 96080, `mesa:todos` 28079, `mesa:sorteo` 129299, `lluvia:descarta` 1006460, `ninos:no_hay_para_todos` 0, `escondite:bandada` 3358, `escondite:cable` 2911, `escondite:cagada` 9939, `escondite:coja` 4918, `escondite:contenedor` 7447, `escondite:lluvia` 9956, `escondite:mensajera` 4264, `escondite:ninos` 12958, `escondite:perro` 3908, `escondite:vueltas` 2081

## 8. Interpretación (OPINIÓN, no medido)

_Esta sección es **opinión** sobre las cifras de arriba (simulación del 13/12/2026, semilla 20261213). No es una medida. Donde digo "propuesta", es algo para probar en el simulador, no un cambio de reglas: las reglas las decide el autor._

### Lo más importante, por orden

**1. Cada vuelo es una carrera de unos 5 turnos y el bonus de cierre decide casi todo.**
Las cifras encajan entre sí. Entre el 58 % y el 75 % de los cierres los hace alguien que no ha robado ni una carta: juega sus 5 cartas y se acaba. Con 2 a 4 jugadores, quien cierra gana el vuelo en el 65–90 % de los casos, y el +2 del bonus supone el 53–76 % de todas las migas que se reparten. El centro se acumula pero, al cerrar, vuelve a la reserva, así que la mayor parte de lo que se genera no lo cobra nadie.
Mi lectura: con pocos jugadores, el juego trata de vaciar la mano, no de recoger migas. Eso contradice el lema del manual ("las migas deciden quién gana").
*Propuestas para simular:* bonus de +1; manos iniciales de 6 o 7 cartas; repartir o puntuar el centro al cerrar.

**2. La habilidad pesa poco.**
Equilibrada gana a Azar el 63–70 % de los enfrentamientos. Previsora, que simula antes de cada jugada, también se queda en el 63–70 %. Cuando una estrategia mucho más cuidadosa no gana más, lo más probable es que el resultado dependa sobre todo del reparto y del turno.
Para un juego familiar de 8+ años puede estar bien. Pero si quieres que sea "adictivo" porque las decisiones importan, aquí está el límite.
Matiz: Previsora tiene límites (8 simulaciones por jugada y el resto de jugadores simulados como Equilibrada). Un jugador experto podría sacar algo más. No creo que llegue a dar la vuelta a la conclusión.

**3. Hay cartas que casi nunca hacen nada, y la causa es la misma para todas.**
- Paloma blanca no tiene efecto el ~100 % de las veces.
- Cagada en el hombro: 61–86 %.
- Estatua llena de cacas: 82–95 %.

Las migas personales solo entran en la zona con Abuelo, Gaviota, Mesa o Cagada, y al cerrar el vuelo pasan al nido, que ninguna carta toca. Durante el vuelo casi todo el mundo tiene la zona vacía. Por eso proteger la zona (Blanca) o robar de ella (Cagada) no sirve casi nunca. Estatua solo actúa si alguien intenta coger del centro justo en esa vuelta.
En los números de Escondite (69–83 % sin efecto) influyen mis bots, que lo usan para soltar cartas en su turno. Esa cifra no la tomaría como un fallo del juego.
*Propuesta:* rediseñar Blanca y Cagada para que actúen sobre algo que la gente sí tiene, como las cartas de la mano.

**4. Reglas que no se activan nunca: no hacen falta en el manual.**
En 222.000 partidas el mazo no se ha agotado ni una vez. Por eso no se dan nunca el bloqueo total, el Panadero sin mazo ni Niños corriendo sin cartas para todos. Se pueden quitar del reglamento, o dejar como nota, para simplificarlo.

**5. Duración: con 2 y 3 jugadores la partida se queda corta.**
Salen unos 10 minutos, suponiendo 10 s por turno, frente a los 15–30 de la caja. Con 6 jugadores la media está en el límite (30 min) y el 5 % más largo pasa de 33. Si ese supuesto de tiempo es correcto, la caja exagera para pocos jugadores. **Haría falta cronometrar una partida real.**

**6. Con 6 jugadores casi no hay remontadas (5 %).**
Con 6 jugadores el líder tras el penúltimo vuelo gana el 77 % de las veces, y una sola carta (Abuelo o Gaviota) da más de la mitad de las migas del vuelo en un tercio de los vuelos. Hay poca tensión al final de una partida que además es la más larga.

**7. Mensajera como última carta: el bonus se lo lleva un rival.**
Ocurre unas 0,13 veces por partida. En aproximadamente 1 de cada 5 de esos casos es **obligatorio**: si la Mensajera es tu última carta, la regla de oro te obliga a jugarla y a darle el cierre a otro. Es coherente con el manual, pero parece un efecto que el autor no ha buscado. Hay que decidir si se quiere así.

### Lo que funciona

- No se atasca: los turnos muertos rondan el 1–2 % y no hay bloqueos ni vuelos eternos (el más largo de 222.000 tuvo 42 turnos).
- Que empiece un jugador distinto en cada vuelo compensa del todo la ventaja de empezar el vuelo (+10–13 puntos dentro de cada vuelo). En el total de la partida, quien empieza gana lo que le toca.
- Ninguna estrategia domina a todas, y Azar pierde claramente. Hay algo de habilidad, aunque poca.
- No se ha encontrado ninguna contradicción en las reglas (manual v4.2 más DUDAS.md): ningún caso sin resolver y ningún invariante roto.

### Variantes

- **2 Palomas grises → 2 Abuelos:** mejora un poco casi todo lo que falla. Baja el peso del bonus (por ejemplo, del 76 % al 68 % con 2 jugadores) y las victorias de quien cierra, y las partidas sin coger del centro pasan del 7 % al 2 % con 2 jugadores. También se reduce la ventaja ligada a jugar Abuelo, porque hay más. Es una buena candidata, pero no arregla el problema 1 por sí sola.
- **2 jugadores con 6 vuelos en vez de 4:** la partida pasa a unos 15,5 min (dentro del rango) y hay más remontadas (22 % frente a 16 %). A cambio, hay más partidas decididas antes del último vuelo (27 % frente a 15 %). Mejora la duración, no la tensión.


## 9. Límites del simulador

- No mide diversión, humor ni ambiente de mesa.
- Las estrategias son heurísticas simples; las personas juegan peor y mejor.
- Los minutos son una estimación con un supuesto de segundos por turno.
- Mesa de restaurante va por sorteo, no por reflejos.
- Las reglas no cerradas por el manual siguen DUDAS.md.
