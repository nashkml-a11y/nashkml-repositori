# Genera normas_a-migas.pdf (A4, 2 caras). Los textos y copias de las cartas salen de ../cartas.csv.
# Uso: python hoja_normas.py   (necesita Pillow y Chrome o Edge; las letras salen de app/node_modules)
import base64, csv, html, io, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image
AQUI = Path(__file__).resolve().parent; SRC = AQUI.parent; FONTS = SRC.parent/'app'/'node_modules'/'@fontsource'

def b64(p): return base64.b64encode(p.read_bytes()).decode()
def img(p, w, crop=None):
    i = Image.open(p).convert('RGBA')
    if crop: i = i.crop(tuple(round(v * (i.width if k % 2 == 0 else i.height)) for k, v in enumerate(crop)))
    i.thumbnail((w, w * 3), Image.LANCZOS); b = io.BytesIO(); i.save(b, 'WEBP', quality=90)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def font(fam, peso, f): return f"@font-face{{font-family:{fam};font-weight:{peso};src:url(data:font/woff2;base64,{b64(FONTS/f)})}}"

# El SVG trae restos casi transparentes del calcado (rayitas alrededor del logo): se quitan al incrustarlo
LOGO = base64.b64encode(re.sub(r'<path[^>]*\sopacity="0\.\d+"[^>]*/>', '', (SRC/'LOGO.svg').read_text(encoding='utf-8')).encode()).decode()
# Grupos de la cara 2 (mismos colores que la cinta de las cartas) y cartas de las que protegen Escondite y Paloma blanca
GRUPOS = [('Te ayudan', '#1f8f45', [1, 6, 24, 7, 21, 22]), ('Van contra un rival', '#cf322c', [4, 8, 13, 14, 15, 18]),
          ('Te protegen', '#7a44c2', [11, 12]), ('Para la mesa o para todos', '#1273c9', [2, 3, 5, 9, 10, 16, 17, 19, 20, 23])]
AFECTAN = {4, 8, 13, 15, 16, 17, 18, 19, 20, 21}
with open(SRC/'cartas.csv', encoding='utf-8-sig', newline='') as f: C = {int(r['numero']): r for r in csv.DictReader(f)}
assert sorted(C) == sorted(i for g in GRUPOS for i in g[2]), 'Hay cartas sin grupo'
TOTAL = sum(int(r['copias']) for r in C.values())
ESC = '<svg class="esc" viewBox="0 0 20 22"><path d="M10 1l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V4z" fill="#7a44c2"/></svg>'

def carta(i, col):
    r = C[i]; n = int(r['copias'])
    return (f'<div class="carta" style="--c:{col}"><img src="{img(SRC/"cartas"/r["archivo"], 170)}"><div><h4>{html.escape(r["nombre"])}'
            f'{ESC if i in AFECTAN else ""}<b>×{n}</b></h4><p>{html.escape(r["efecto"])}</p></div></div>')
def grupo(g): return f'<section class="grupo"><h3 style="background:{g[1]}">{g[0]}</h3>{"".join(carta(i, g[1]) for i in g[2])}</section>'

CSS = font('Lilita', 400, 'lilita-one/files/lilita-one-latin-400-normal.woff2') + ''.join(font('Nunito', p, f'nunito/files/nunito-latin-{p}-normal.woff2') for p in (400, 700, 800)) + '''
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font:400 10.3pt/1.4 Nunito;color:#14222f;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cara{width:210mm;height:297mm;padding:9mm 11mm;overflow:hidden;break-after:page;display:flex;flex-direction:column;gap:3.6mm}
.cara:last-child{break-after:auto}h1,h2,h3,h4{font-family:Lilita;font-weight:400;line-height:1.1}
header{display:flex;height:40mm;margin:-9mm -11mm 0;background:#1d8ff0;color:#fff;align-items:center;gap:7mm;padding:0 11mm;overflow:hidden}
header .logo{height:37mm}header p{font:400 17pt/1.15 Lilita}header small{display:block;font:700 10pt/1.4 Nunito;margin-top:1.5mm}
h2{font-size:14.5pt;color:#0d62ad;margin-bottom:1.2mm}
.dos{display:grid;grid-template-columns:1fr 1fr;gap:4mm 7mm}
ol,ul{padding-left:4.6mm}li{margin-bottom:.7mm}li::marker{color:#0d62ad;font-weight:800}b,strong{font-weight:800}
.turno{background:#fff3c9;border-radius:3mm;padding:3.200mm 5mm}.turno h2{color:#14222f}.turno .dos{gap:7mm}
.turno strong{font:400 11.5pt/1.2 Lilita;display:block;margin-bottom:.6mm}
.nota{margin-top:1.4mm}.acl{border-top:.6mm solid #1d8ff0;padding-top:3mm;font-size:9.6pt;line-height:1.36}
.acl .cols{columns:2;column-gap:7mm}.acl div div{break-inside:avoid;margin-bottom:2mm}.acl h4{font-size:11.3pt;margin-bottom:.4mm}
.cab{display:flex;justify-content:space-between;align-items:center;gap:8mm}.cab h2{font-size:20pt;margin:0}.cab p{font-size:9pt;max-width:105mm}
.mazo{display:grid;grid-template-columns:1fr 1fr;gap:0 6mm;flex:1}.mazo>div{display:flex;flex-direction:column;gap:4mm}
.grupo h3{color:#fff;font-size:11.5pt;padding:1mm 3mm;border-radius:1.5mm;margin-bottom:1mm}
.carta{display:flex;gap:2.500mm;padding:.9mm 0;align-items:center;border-bottom:.2mm solid #d3dce5}.carta:last-child{border:0}
.carta img{width:13.500mm;height:17.600mm;object-fit:cover;border-radius:1.2mm;border:.5mm solid var(--c);flex:none}.carta>div{flex:1}
.carta h4{font-size:10.8pt;display:flex;align-items:center;gap:1.200mm}.carta h4 b{margin-left:auto;font:400 10.8pt Lilita;color:var(--c)}
.carta p{font-size:9.2pt;line-height:1.24;margin-top:.4mm}.esc{width:3mm;height:3.300mm;flex:none}p .esc{vertical-align:-.5mm}
'''
CARA1 = f'''<div class="cara"><header><img class="logo" src="data:image/svg+xml;base64,{LOGO}"><div><p>Sois palomas y queréis migas. Gana quien tenga más tras 5 rondas.</p><small>De 3 a 6 jugadores · {TOTAL} cartas · migas · un nido por jugador</small></div></header>
<div class="dos"><section><h2>Preparar cada ronda</h2><ol><li>Barajad todas las cartas y repartid <b>6 a cada uno</b>, sin enseñarlas.</li><li>Poned <b>2 migas en el centro</b>. Salen de la reserva, que es ilimitada.</li><li>Cada uno <b>se queda 5</b> y devuelve 1 al mazo, boca abajo y en secreto.</li><li>Barajad el mazo y empezad. Se juega hacia la izquierda.</li></ol></section>
<section><h2>Quién empieza</h2><p><b>Primera ronda:</b> cualquiera.</p><p><b>Las demás:</b> quien tenga menos migas. Si hay empate, el empatado más cercano por la izquierda a quien empezó la ronda anterior, que va el último.</p></section></div>
<section class="turno"><h2>En tu turno</h2><div class="dos"><p><strong>¿Puedes jugar una carta?</strong>Tienes que jugar una. Haz lo que dice y déjala en los descartes.</p><p><strong>¿No puedes?</strong>Roba 1 carta, pon 1 miga de la reserva en el centro y pasa el turno.</p></div>
<p class="nota">Las cartas especiales (todas menos Paloma gris y Paloma con miga) se pueden jugar aunque no consigan nada.</p></section>
<div class="dos"><section><h2>La ronda acaba si…</h2><ul><li><b>Alguien se queda sin cartas</b> al terminar de resolverse una carta. Gana 1 miga de la reserva, aunque haya sido por la carta de otro.</li><li><b>Se acaba el mazo.</b> Se termina de resolver la carta. No hay miga extra, salvo que alguien se haya quedado sin cartas en ese momento.</li></ul></section>
<section><h2>Al acabar la ronda</h2><ol><li>Guardad en el nido las migas que tenéis delante.</li><li>Las migas del centro vuelven a la reserva.</li><li>Se cancelan los efectos pendientes.</li></ol><p class="nota"><b>Las migas de delante te las pueden quitar. Las del nido, nunca.</b></p></section></div>
<section><h2>Quién gana</h2><p>Tras la quinta ronda, <b>el nido con más migas</b>. Si hay empate, quien acabó con menos cartas. Si sigue el empate, comparten la victoria.</p></section>
<section class="acl"><h2>Para no discutir</h2><div class="cols">
<div><h4>Varios sin cartas a la vez</h4><p>La miga extra es del primero contando hacia la izquierda desde quien jugó la carta, empezando por él mismo.</p></div>
<div><h4>Elegir y «todos»</h4><p>«Otro jugador» nunca eres tú. «Todos» te incluye a ti. Si no queda nadie a quien elegir, la carta no hace nada.</p></div>
<div><h4>Escondite</h4><p>Te libra solo a ti; a los demás les afecta igual. Si la carta te elegía a ti, se pierde: no se puede elegir a otro. Con la Cagada, quien la jugó tampoco coge la miga del centro. Si era tu última carta, te quedas sin cartas.</p></div>
<div><h4>Paloma blanca y Estatua</h4><p>Se quedan delante de ti hasta que empieza tu próximo turno.</p></div>
<div><h4>Perder el turno (Contenedor)</h4><p>No juegas ni robas. Tu Paloma blanca o tu Estatua terminan igual, y si tenías encima el Cable de luz, se gasta.</p></div>
<div><h4>Mesa de restaurante</h4><p>Si hay menos migas que jugadores, los más lentos se quedan sin ninguna.</p></div>
<div><h4>Abuelo de oro</h4><p>Coge su miga de la reserva aunque el centro esté vacío. No suma además el extra del Abuelo del banco.</p></div>
<div><h4>Loro</h4><p>No cuenta un Escondite usado fuera de turno. Si copia una Paloma con miga, también se queda 1 miga. Si copia la Paloma blanca o la Estatua, dura hasta el próximo turno de quien jugó el Loro.</p></div>
</div></section></div>'''
CARA2 = f'''<div class="cara"><div class="cab"><h2>Las {TOTAL} cartas</h2><p>{ESC} <b>Escondite y Paloma blanca protegen de las cartas con este escudo</b>, también si las copia un Loro. De las demás, no. El número indica cuántas copias hay.</p></div>
<div class="mazo"><div>{grupo(GRUPOS[0])}{grupo(GRUPOS[1])}</div><div>{grupo(GRUPOS[2])}{grupo(GRUPOS[3])}</div></div></div>'''
doc = f'<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Normas de ¿Jugamos a-migas?</title><style>{CSS}</style><body>{CARA1}{CARA2}</body></html>'

nav = next((p for p in (r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe') if Path(p).exists()), None)
if not nav: sys.exit('No encuentro Chrome ni Edge')
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    h = Path(t)/'normas.html'; h.write_text(doc, encoding='utf-8'); pdf = AQUI/'normas_a-migas.pdf'
    subprocess.run([nav, '--headless', '--disable-gpu', f'--user-data-dir={t}/perfil', '--no-pdf-header-footer', f'--print-to-pdf={pdf}', h.as_uri()], check=True, timeout=50, capture_output=True)
print(pdf)
