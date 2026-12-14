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
