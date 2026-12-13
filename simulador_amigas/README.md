# Simulador de ¿Jugamos A-migas? (manual v4.2)

Requisitos: Python 3.11 o posterior y `pytest`.

## Un solo comando

```bash
python3 -m amigas todo
```

Primero pasa las pruebas y, si fallan, no simula. Después simula todos los casos (2 a 6 jugadores, estrategias iguales y mezcladas, Equilibrada contra Azar y variantes). Al final escribe `INFORME.md` y `resultados/resultados.json`. Tarda unos 20 minutos con 4 núcleos.

Opciones: `--partidas 10000` (partidas por caso), `--semilla 20261213`, `--procesos N`, `--config ruta.toml`.

## Ver una partida turno a turno

```bash
python3 -m amigas partida --semilla 7 --estrategias Equilibrada,Azar,Agresiva
python3 -m amigas partida --semilla 7 --estrategias Azar,Azar --variante abuelos
python3 -m amigas repetir --experimento "v4.2|mezcla|4" --indice 17   # partida n.º 17 de un caso del informe
```

## Estructura

| Archivo | Qué es |
|---|---|
| `config/v42.toml` | Mazo y cantidades, cartas por mano, vuelos por número de jugadores, fichas y supuestos de tiempo |
| `amigas/motor.py` | Motor de reglas: no decide nada, solo aplica el manual y DUDAS.md |
| `amigas/estrategias.py` | Azar, Acaparadora, Cerradora, Agresiva y Equilibrada |
| `amigas/previsora.py` | Estrategia de diagnóstico que simula antes de jugar; mide hasta dónde llega la habilidad |
| `amigas/metricas.py`, `experimentos.py`, `informe.py` | Medidas, plan de simulaciones e informe |
| `tests/test_motor.py` | Pruebas: una por carta y por interacción, más invariantes |
| `DUDAS.md` | Reglas ambiguas y cómo se han resuelto |
| `METRICAS.md` | Medidas y umbrales |
| `INTERPRETACION.md` | Opinión sobre los resultados, escrita a mano; el informe la incluye aparte |

Las estrategias solo reciben una `Vista` con su mano, la información pública de la mesa y lo que hayan visto con Palomas dando vueltas, Mensajera o Bandada. Todo el azar sale de la semilla, así que cualquier partida se puede repetir.
