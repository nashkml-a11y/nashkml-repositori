"""¿Pasar muchas veces seguidas para llenar la mano compensa? Mide rachas de pases,
tamaño de mano y prueba una 'Acumuladora' que pasa hasta tener >= K cartas."""
import random, sys
from collections import Counter
from multiprocessing import Pool
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from amigas import config, estrategias as E
from amigas.motor import Juego, C

prop = config.cargar(Path(__file__).resolve().parent.parent / "config" / "propuesta.toml")

class Medido(Juego):
    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self.racha = [0] * self.n; self.rachas = Counter(); self.mano_max = Counter()
    def robar(self, j, k, motivo):
        r = super().robar(j, k, motivo)
        if motivo == "pasa":
            self.racha[j] += 1
        self.mano_max[len(self.manos[j])] += 0  # registro
        return r
    def jugar(self, p, jug):
        if self.racha[p]:
            self.rachas[self.racha[p]] += 1
        self.racha[p] = 0
        return super().jugar(p, jug)
    def turno(self):
        fin = super().turno()
        for j in range(self.n):
            self.tmax = max(getattr(self, "tmax", 0), len(self.manos[j]))
        if fin:
            for j in range(self.n):
                if self.racha[j]:
                    self.rachas[self.racha[j]] += 1
                self.racha[j] = 0
        return fin

def acumuladora(K):
    class A(E.Equilibrada):
        nombre = f"Acumuladora{K}"
        def elegir(self, v, legales):
            pasar = [j for j in legales if j.carta == C.PASAR]
            if pasar and len(v.mano) < K:
                return pasar[0]
            return super().elegir(v, legales)
    return A

def una(args):
    n, sem, K = args
    clases = [E.Equilibrada] * n
    if K:
        clases[sem % n] = acumuladora(K)
    ests = [c(random.Random(sem * 1_000_003 + i)) for i, c in enumerate(clases)]
    g = Medido(prop, ests, sem, comprobar=False); g.jugar_partida()
    gana = (sem % n) in g.ganadores and K
    return n, g.rachas, g.tmax, (1 / len(g.ganadores) if gana else 0.0)

if __name__ == "__main__":
    N = 3000
    with Pool() as pool:
        print("### Mesas de Equilibradas: rachas de pases seguidos (por jugador y vuelo)")
        for n in range(2, 7):
            rach = Counter(); tm = []
            for _, r, t, _ in pool.map(una, [(n, 5_000_000 + s, 0) for s in range(N)]):
                rach += r; tm.append(t)
            tot = sum(rach.values()); tm.sort()
            print(f"  {n} jug.: rachas {tot}: 1={rach[1]/tot:.1%} 2={rach[2]/tot:.1%} 3={rach[3]/tot:.1%} ≥4={sum(v for k,v in rach.items() if k>=4)/tot:.2%} máx={max(rach)} | mano máx por partida: mediana {tm[N//2]}, P95 {tm[int(N*.95)]}, máx {tm[-1]}", flush=True)
        print("\n### Una Acumuladora (pasa hasta tener K cartas, luego juega como Equilibrada) contra Equilibradas")
        for K in (8, 10, 12):
            for n in range(2, 7):
                res = pool.map(una, [(n, 6_000_000 + s, K) for s in range(N)])
                p = sum(x[3] for x in res) / N; ic = 1.96 * (p * (1 - p) / N) ** .5
                print(f"  K={K} {n} jug.: gana {p:.1%} ± {ic:.1%} (igualado {1/n:.1%})", flush=True)
