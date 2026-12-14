import sys, dataclasses; sys.path.insert(0,'.')
from collections import Counter
from multiprocessing import Pool
from amigas import config, motor, experimentos as X, estrategias as E
base=config.cargar()
def V(nombre, mazo=None, **reglas):
    c=base.variante(nombre, mazo=mazo)
    return dataclasses.replace(c, reglas=reglas, nombre=nombre)
VARS=[V("A v4.2"),
      V("P1 con miga solo si el centro está vacío", miga_tope=1),
      V("P2 con miga solo si el centro tiene menos de 2", miga_tope=2),
      V("P3 con miga solo si el centro tiene menos de 3", miga_tope=3),
      V("P4 P2 + no cerrar con gris", miga_tope=2, ultima_no_gris=True),
      V("P5 P2 + Abuelo x4", {"gris":-2,"abuelo":2}, miga_tope=2)]
def run(a):
    vi,n,tipo,i0,i1=a; cfg=VARS[vi]
    st=Counter(); orig_m=motor.Juego.mover; orig_t=motor.Juego.turno
    def mover(self,o,d,k,mot):
        if k>0:
            if o=="reserva" and d=="centro": st["puestas"]+=k
            elif o=="centro" and isinstance(d,tuple): st["cobradas"]+=k
            elif o=="centro" and d=="reserva": st["perdidas_cierre" if "fin del vuelo" in mot else "quitadas"]+=k
        return orig_m(self,o,d,k,mot)
    def turno(self):
        st["turnos"]+=1
        if self.centro==0: st["centro0"]+=1
        return orig_t(self)
    motor.Juego.mover=mover; motor.Juego.turno=turno
    from amigas.metricas import Colector
    col=Colector(); pares=[]
    for i in range(i0,i1):
        s=3_000_000+n*100000+i
        seats=X.asientos(tipo,n,s,i)
        g=motor.partida(cfg,seats,s,comprobar=False)
        if tipo=="mezcla": col.anadir(g,cfg)
        else:
            nid=[g.nido(j) for j in range(n)]; ca=g.cartas_final
            for x in range(n):
                for y in range(n):
                    if seats[x] is E.Equilibrada and seats[y] is E.Azar:
                        kx=(nid[x],-ca[x]); ky=(nid[y],-ca[y]); pares.append(1 if kx>ky else 0 if kx<ky else .5)
    motor.Juego.mover=orig_m; motor.Juego.turno=orig_t
    return col,st,pares
N=2000
with Pool() as p:
  for vi,cfg in enumerate(VARS):
    out=[cfg.nombre]
    for n in (2,4,6):
      from amigas.metricas import Colector
      col=Colector(); st=Counter(); pares=[]
      for c,s_,pp in p.map(run,[(vi,n,t,a,a+250) for t in ("mezcla","eq_vs_azar") for a in range(0,N,250)]):
        col.unir(c); st.update(s_); pares+=pp
      R=col.resumen()
      out.append(f"{n}j muertos {R['muertos'][0]*100:4.1f} racha4 {R['racha4'][0]*100:4.1f} c0 {st['centro0']/st['turnos']*100:4.1f} "
        f"sinrobar {R['cierre_sin_robar'][0]*100:3.0f} cierra-gana {R['gana_vuelo_cerrador'][0]*100:3.0f} bonus {R['peso_bonus'][0]*100:3.0f} "
        f"cobradas {st['cobradas']/st['puestas']*100:3.0f}% quitadas {st['quitadas']/st['puestas']*100:3.0f}% perdidas {st['perdidas_cierre']/st['puestas']*100:3.0f}% "
        f"EqAz {sum(pares)/len(pares)*100:3.0f} min {R['minutos'][0]:4.1f} turnos/v {R['turnos_vuelo'][0]:4.1f}")
    print("\n  ".join(out), flush=True)
