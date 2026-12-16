# Interpretación

_Esto es **opinión** sobre las cifras del informe. No es una medida. Las reglas las decide el autor._

### Lo que se buscaba y lo que se ha conseguido

1. **Mitad estrategia y mitad suerte: conseguido.** Con la propuesta, el índice de habilidad queda entre el 44 % y el 58 % de 2 a 6 jugadores. En el manual v4.2 estaba entre el 17 % y el 21 %. El índice compara el mismo reparto jugado con la buena jugadora en cada asiento, así que separa "me han tocado buenas cartas" de "he jugado bien".
2. **Dar la vuelta al marcador jugando bien: conseguido.** Cuando la buena jugadora va última a mitad de partida, gana el 22–37 % de las veces; la novata, el 2–8 %.
3. **Cerrar ya no es una carrera.** Quien cierra gana el vuelo el 28–64 % de las veces (en la v4.2, el 45–90 %), y el bonus casi no pesa. Correr a cerrar (Cerradora) es la peor estrategia después de Azar.
4. **Botines más grandes.** Las migas pasan al nido solo a mitad de partida y al final, así que lo que hay en juego se multiplica por 2 o 3 respecto a pasar al nido cada vuelo, sin perder habilidad. Esto responde a la sensación de partida "monótona" con 2 jugadores. Si se nota en la mesa, no lo puedo medir.
5. **Duración: 15–21 minutos**, más larga cuanta más gente juega. Se calcula con 5 s por turno (dato del autor) y con 1 minuto por vuelo para recoger y repartir (supuesto mío).
6. **No se encalla.** Al robar la última carta se juega una vuelta más y el vuelo acaba. Los bloqueos totales son casi inexistentes.
7. **Pasar ya no sirve para acumular cartas.** Sin la regla de cartas de más, una jugadora que pasaba hasta tener 10–12 cartas ganaba casi el triple de lo que le tocaba con 6 jugadores (`analisis/pasar_seguidas.txt`). Con la regla, acumular pierde en todas las mesas y la habilidad apenas cambia (`analisis/pasar_soluciones.txt`). Las estrategias programadas no habían descubierto este abuso: lo detectó el autor.

### Lo que sigue fuera de umbral

1. **Con 2 jugadores, quien cierra gana el vuelo el 64 % de las veces (umbral 60 %).** No creo que sea un problema. Con 2 jugadores no hay bonus y cerrar sin ir primero se castiga, así que quien cierra suele ser quien ya iba ganando. Eso es lo que buscaba el autor: "no cerraré si no voy ganando". El umbral se pensó cuando cerrar era una carrera.
2. **Con 2 a 4 jugadores, Equilibrada gana a Azar el 91–96 % de las veces (umbral 90 %).** El umbral avisa de un juego "resuelto". Pero el índice de habilidad (47–58 %) dice que las cartas siguen decidiendo casi la mitad de las partidas entre jugadores que piensan. Que un buen jugador gane casi siempre a quien juega al azar es lo esperable cuando la habilidad pesa la mitad. Para mí, ese umbral está pensado para el juego anterior.
3. **"Acaparadora gana a todas".** Contra las estrategias que piensan (Agresiva y Equilibrada) gana el 53–56 % de sus enfrentamientos. Con mi criterio (más del 50 % contando el margen de error), eso ya cuenta como dominar. Con el de más del 55 % contra todas, no domina. Qué cuenta como dominar lo decide el autor. Que acumular migas sea lo que mejor funciona encaja con el lema del manual.
4. **"Tu Paloma blanca te impide jugar Gaviota" no ocurre nunca, y no puede ocurrir.** La Blanca se retira al empezar tu turno y la Gaviota solo se juega en tu turno. En el reglamento v5 se ha quitado esa frase.

### Riesgos que el simulador no puede medir

- **Variedad.** Con 4–6 jugadores quedan 12 de los 20 tipos de carta especial. No sé si eso le quita gracia.
- **Pasar.** Se pasa en un 10 % de los turnos. No sé si en la mesa se sentirá lento.
- **Cierres castigados**, sobre todo cuando la regla de oro te obliga a jugar la última carta. Pasar lo suaviza, pero puede sentirse injusto.
- **Cartas de más.** Las cartas que te obligan a robar (Paloma coja; Contenedor con 2 jugadores) también cuentan. No sé si en la mesa se sentirá injusto.
- **Seguir en qué vuelo se está.** Pasar al nido a mitad de partida obliga a llevar la cuenta de los vuelos (tira de vuelos y marcador).
- **Los bots no son personas.** La habilidad se ha medido con una buena (Equilibrada) contra novatas (Novata). Entre personas, la diferencia puede ser mayor o menor.

### Lo que haría a continuación

1. Jugar partidas reales con el reglamento v5, con 2, 4 y 6 jugadores, cronometrarlas y apuntar en qué momentos la gente se aburre o duda.
2. Revisar los tres umbrales que se han quedado desfasados: quien cierra gana el vuelo, Equilibrada contra Azar y qué cuenta como dominar.
