"""Umbrales de METRICAS.md: propuesta con y sin ajuste de mazo para 4-6 jugadores."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas.buscar import buscar

RUTA = str(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
B6 = {"contenedor": -2, "lluvia": -1, "horda": -1, "perro": -1, "mensajera": -1, "abuelo": +1}
buscar([{"nombre": "propuesta (pasar 2, penal 2)", "ruta": RUTA, "ajuste_mazo": {}},
        {"nombre": "propuesta + mazo reducido en 4-6", "ruta": RUTA, "ajuste_mazo": {4: B6, 5: B6, 6: B6}},
        {"nombre": "propuesta + mazo reducido en 3-6", "ruta": RUTA, "ajuste_mazo": {3: B6, 4: B6, 5: B6, 6: B6}}],
       partidas=2000)
