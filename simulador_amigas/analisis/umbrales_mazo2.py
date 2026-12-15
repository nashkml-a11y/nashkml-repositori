"""Umbrales: mazo reducido (66) frente a mazo reducido sin Mesa, Estatua ni Bandada en 5-6 jugadores (63)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas.buscar import buscar
RUTA = str(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")
B = {"contenedor": -2, "lluvia": -1, "horda": -1, "perro": -1, "mensajera": -1, "abuelo": +1}
B2 = {**B, "mesa": -1, "estatua": -1, "bandada": -1}
buscar([{"nombre": "mazo reducido 3-6 (66)", "ruta": RUTA},
        {"nombre": "+ en 5-6 sin Mesa/Estatua/Bandada (63)", "ruta": RUTA, "ajuste_mazo": {3: B, 4: B, 5: B2, 6: B2}}],
       partidas=2000)
