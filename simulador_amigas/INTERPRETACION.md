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
