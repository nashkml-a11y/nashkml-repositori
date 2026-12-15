# Interpretación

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
