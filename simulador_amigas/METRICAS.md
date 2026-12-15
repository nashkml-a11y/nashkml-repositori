# Métricas y umbrales

Los umbrales son ajustables. "Revisar" significa que el informe lo marca como problema.

## 1. ¿Se encalla o se eterniza?
| Medida | Revisar si |
|---|---|
| Turnos por vuelo y por partida (media, P5, P95) | P95 de turnos por vuelo > 3 × media |
| Minutos estimados (5 s por turno, dato del autor; 60 s por vuelo, supuesto) | fuera de 15–30 min |
| Turnos en los que solo se roba o no se hace nada | > 20 % |
| Racha máxima de turnos muertos de un jugador | ≥ 4 seguidos en > 5 % de los vuelos |
| Vuelos acabados por bloqueo total | > 1 % |
| Vuelos en los que se agota el mazo | > 1 % en la v4.2; informar en la propuesta, donde al agotarse se juega una última vuelta |

## 2. ¿Es demasiado corto o se gana sin jugar?
| Medida | Revisar si |
|---|---|
| Vuelos cerrados por alguien que no robó ninguna carta en el vuelo | informar (el autor quitó el umbral de 30 %) |
| Victorias de quien empieza el vuelo / la partida | se aleja > 5 puntos del reparto igualado |
| Vuelos ganados (más migas en ese vuelo) por quien cierra | > 60 % |
| Peso del bonus de cierre sobre las migas repartidas en el vuelo | > 40 % |

## 3. ¿Hay decisiones?
| Medida | Revisar si |
|---|---|
| Turnos con una sola jugada posible (carta + objetivo) | > 40 % |
| Turnos en los que se juega una Paloma gris | informar |
| Equilibrada contra Azar (proporción de enfrentamientos ganados) | < 60 % (azar) o > 90 % (resuelto) |
| Una estrategia gana a todas las demás en todas las mesas | sí |

## 4. ¿Hay tensión hasta el final?
| Medida | Revisar si |
|---|---|
| Partidas decididas antes del último vuelo (ventaja > P99 de lo que gana un jugador en un vuelo) | > 25 % |
| Remontadas (gana quien iba último a mitad de partida) | informar (el autor lo sustituyó por la remontada del buen jugador, sección 6) |
| Cambios de líder, diferencia final entre 1.º y 2.º | informar |
| Vuelos en los que una sola carta da > 50 % de las migas del vuelo | > 50 % |
| Partidas en las que nadie coge migas del centro | > 5 % |

## 5. ¿Es repetitivo?
| Medida | Revisar si |
|---|---|
| Cartas jugadas sin efecto | > 50 % de sus usos |
| Relación carta–victoria | se aleja > 15 puntos de la media |
| Patrón de vuelo más frecuente | > 50 % de los vuelos |

## 6. ¿Cuánto decide saber jugar? (formato duplicado)
Cada reparto se juega N veces con las mismas cartas: Equilibrada (buena) cambia de asiento cada vez y el resto son Novatas.
| Medida | Revisar si |
|---|---|
| Índice de habilidad = (victorias de la buena − 1/N) / (1 − 1/N) | fuera de 40–60 % (objetivo del autor: ~50 %) |
| Remontada: gana yendo última a mitad de partida, buena frente a novata | buena < 2 × novata |

## 7. Contradicciones
- Invariantes en cada turno: número exacto de cartas del mazo, migas constantes, cada movimiento de miga con motivo.
- Situación no prevista: el motor se detiene con la semilla para reproducirla.
- Cobertura: cada rama de regla cuenta sus usos; las que no se usan nunca se marcan.
- Efectos raros: se cuentan (p. ej. Mensajera que da el cierre al rival).
