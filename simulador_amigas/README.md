# Simulador de ¿Jugamos A-migas?

**El documento que hay que leer es `INFORME.md`.** Incluye las reglas propuestas (`PROPUESTA.md`), lo medido para la propuesta y para el manual v4.2, y la interpretación (`INTERPRETACION.md`).

Requisitos: Python 3.11 o posterior y `pytest`.

## Un solo comando

```bash
python3 -m amigas todo
```

Primero pasa las pruebas y, si fallan, no simula. Después simula la propuesta (`config/propuesta.toml`) y el manual v4.2 (`config/v42.toml`) con 2 a 6 jugadores: estrategias iguales y mezcladas, Equilibrada contra Azar y formato duplicado (Equilibrada contra Novata, para medir cuánto decide saber jugar). También simula las variantes del encargo. Al final escribe `INFORME.md` y `resultados/resultados.json`. Con 4 núcleos tarda alrededor de una hora.

Opciones: `--partidas 10000` (partidas por caso), `--repartos 2000` (formato duplicado), `--semilla 20261213`, `--procesos N`, `--config ruta.toml`.

## Ver una partida turno a turno

```bash
python3 -m amigas partida --semilla 7 --estrategias Equilibrada,Azar,Agresiva --variante prop
python3 -m amigas partida --semilla 7 --estrategias Azar,Azar --variante abuelos
python3 -m amigas repetir --experimento "prop|mezcla|4" --indice 17   # partida n.º 17 de un caso del informe
```

## Estructura

| Archivo | Qué es |
|---|---|
| `config/v42.toml` | Manual v4.2: mazo, cartas por mano, vuelos por número de jugadores, fichas y tiempos |
| `config/propuesta.toml` | Reglas propuestas, con el mazo ajustado al número de jugadores (`ajuste_mazo`) |
| `amigas/motor.py` | Motor de reglas: no decide nada, solo aplica el manual y DUDAS.md |
| `amigas/estrategias.py` | Azar, Acaparadora, Cerradora, Agresiva y Equilibrada, más Novata (para medir la habilidad) |
| `amigas/duplicado.py` | Formato duplicado: el mismo reparto, con la buena jugadora en cada asiento |
| `amigas/previsora.py` | Estrategia de diagnóstico que simula antes de jugar; mide hasta dónde llega la habilidad |
| `amigas/metricas.py`, `experimentos.py`, `informe.py` | Medidas, plan de simulaciones e informe |
| `tests/test_motor.py` | Pruebas: una por carta y por interacción, más invariantes |
| `DUDAS.md` | Reglas ambiguas y cómo se han resuelto |
| `METRICAS.md` | Medidas y umbrales |
| `PROPUESTA.md` | Texto de las reglas propuestas (el informe lo incluye) |
| `INTERPRETACION.md` | Opinión sobre los resultados, escrita a mano (el informe la incluye aparte) |
| `analisis/` | Scripts y datos brutos de la búsqueda de la propuesta; no es otro informe |

Las estrategias solo reciben una `Vista` con su mano, la información pública de la mesa y lo que hayan visto con Palomas dando vueltas, Mensajera o Bandada. Todo el azar sale de la semilla, así que cualquier partida se puede repetir.
