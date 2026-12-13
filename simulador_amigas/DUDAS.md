# DUDAS sobre el manual v4.2

Estado: 1, 2, 3 y 5 confirmadas tal cual; 4 confirmada con el sorteo definido abajo. Cada duda lleva una propuesta; no se aplica nada sin confirmación.

## Reglas sin resolver

1. **Duración de Estatua y Paloma blanca.** "Hasta tu próximo turno" no aclara si terminan al empezar o al acabar ese turno.
   Propuesta: terminan al empezar el siguiente turno de quien las jugó.
2. **Escondite como última carta.** Quien lo usa fuera de turno se queda sin cartas antes de que se resuelva el efecto.
   Propuesta: cierra el vuelo y cuenta como el primero en quedarse sin cartas.
3. **Lluvia.** No se dice si se elige a la vez o por turnos.
   Propuesta: todos eligen a la vez, sin ver lo que eligen los demás. Si varios se quedan sin cartas, cierra el primero en sentido horario empezando por quien la jugó.
4. **Mesa de restaurante (por azar).** No está claro qué pasa si hay migas para todos. **Confirmada.**
   Sean M las migas del centro y N los jugadores, incluido quien la juega.
   - Con Estatua activa no hay efecto.
   - Si M ≥ N, cada jugador coge 1 miga.
   - Si M < N, se baraja la lista de jugadores con el generador de la partida (semilla fija, Fisher-Yates) y las M primeras personas de la lista cogen 1 miga cada una.
   - Cada jugador tiene la misma probabilidad (M/N), sin ventaja por posición ni por haber jugado la carta.
   - En el registro se anota el orden resultante.
5. **Qué sabe cada jugador.** Las instrucciones no incluyen el número de cartas de los demás ni el tamaño del mazo, pero en la mesa se ven.
   Propuesta: son públicos el número de cartas en cada mano, el tamaño del mazo, las migas del centro, las zonas personales y los nidos, los efectos activos y el descarte.

## Decisiones tomadas durante la programación (provisionales, pendientes de confirmar)

12. **Caca en el parabrisas, "quita hasta 2".** No queda claro si se puede elegir quitar solo 1 cuando hay 2 o más.
    Aplicado: se quitan siempre min(2, migas del centro). El manual v3.1 usaba "hasta" solo por si había menos de 2.
13. **Horda: quien no tiene Paloma con miga.** Se registra como "no acepta" y no revela su mano.

## Decisiones del simulador (no son reglas)

6. **Fichas.** El total es 35 × número de vuelos, así que nunca faltan. Las migas se conservan físicamente: reserva + centro + zonas personales + nidos = constante.
7. **Cartas en juego.** Estatua, Paloma blanca y En el cable de luz quedan visibles mientras dura su efecto y después van al descarte.
8. **Bloqueo total.** Se detecta cuando pasan tantos turnos seguidos como jugadores sin jugar ni robar.
9. **Empate compartido.** En las estadísticas, cada uno de los k empatados cuenta 1/k de victoria.
10. **Jugada posible.** Una combinación distinta de carta y objetivo. Escondite como reacción no cuenta.
11. **Memoria.** Las estrategias recuerdan lo que vieron con Palomas dando vueltas y con Bandada, y lo van corrigiendo con el descarte.
