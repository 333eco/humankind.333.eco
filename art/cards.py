"""The six small drawings on the cards below the forest, written into index.html between their marks: python3 art/cards.py
Each shows what its words say. No text, no number, no name; the people sit under the Tree of Humanity, which is no one family."""
import pathlib, random, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from figures import *
ROOT=pathlib.Path(__file__).resolve().parent.parent
EMBLEM=re.search(r'export const EMBLEM = "([^"]+)"',(ROOT/'scene.js').read_text())[1]
heart=lambda x,y,k,c:f'<path transform="translate({n(x)} {n(y)}) scale({k}) translate(-12.72 -11.28)" fill="{c}" d="{EMBLEM}"/>'
W,H=380,230
day=lambda b:f'<g class="day">{b}</g>'
night=lambda b:f'<g class="night">{b}</g>'
def sky(): return R(0,0,W,H,'url(#c-sky)')
def hills(y=150):
    return P(f"M-4 {y+40}V{y-22}C40 {y-58} 84 {y-60} 128 {y-30}S216 {y-60} 268 {y-28}S350 {y-34} 384 {y-24}V{y+40}Z",'var(--h1)')+P(f"M-4 {y+40}V{y-4}C60 {y-30} 120 {y-14} 176 {y-8}S300 {y-34} 384 {y-6}V{y+40}Z",'var(--h2)')+P(f"M-4 {H+4}V{y+6}C90 {y-10} 250 {y-8} 384 {y+8}V{H+4}Z",'url(#c-mead)')
def flowers(pts): return ''.join(L(f"M{x} {y}v9",'var(--stem)',1.6)+C(x,y,r,c)+C(x,y,r*.4,'#fff',opacity='.7') for x,y,r,c in pts)
def tufts(pts): return ''.join(L(f"M{x-5} {y-6}L{x} {y}V{y-9}M{x} {y}L{x+5} {y-6}",'var(--stem)',1.6,opacity='.75') for x,y in pts)
def sun(x,y,r): return day(C(x,y,r*3.4,'url(#c-sun)')+C(x,y,r,'var(--sun)'))
def stars(seed,k,top=100): 
    q=random.Random(seed); return night(''.join(C(q.uniform(8,W-8),q.uniform(8,top),q.uniform(.8,1.7),'#fff',class_='tw d%d'%(i%9)) for i in range(k)))
def bowl(x,y,r): return C(x,y,r*3,'url(#c-moon)')+P(f"M{n(x-r)} {n(y)}A{r} {r} 0 0 0 {n(x+r)} {n(y)}Z",'#f6e7b8')+E(x,y,r,r*.16,'#e9d293')
def cloud(x,y,s,d=0): return G(E(0,9,48,13,'var(--cloud)')+C(-20,0,17,'var(--cloud)')+C(4,-9,23,'var(--cloud)')+C(27,1,15,'var(--cloud)'),x,y,s,f'drift d{d}')
def sh(x,y,r): return E(x,y,r,r*.2,'var(--shade)',opacity='.28')
def pine(x,y,s,a='var(--p1)',b='var(--p2)',tiers=4):
    o=sh(0,0,34)+P("M-6 0L-4 -26H4L6 0Z",'var(--trunk)')
    for i in range(tiers):
        w=38-i*7.4; t=-18-i*25
        o+=P(f"M{n(-w)} {t}Q0 {t+12} {n(w)} {t}L{n(w*.12)} {t-40}Q0 {t-47} {n(-w*.12)} {t-40}Z",a)+P(f"M{n(w*.18)} {t+5}Q{n(w*.7)} {t+4} {n(w)} {t}L{n(w*.12)} {t-40}Z",b,opacity='.75')
    return G(o,x,y,s)
def round_(x,y,s,a='var(--l1)',b='var(--l2)'): return G(sh(0,0,26)+P("M-5 0L-3 -34H3L5 0Z",'var(--trunk)')+C(0,-54,27,a)+C(-8,-62,16,b),x,y,s)
def bush(x,y,s,a='var(--l1)',b='var(--l2)'): return G(sh(0,1,24)+C(-14,-9,12,a)+C(13,-8,11,a)+C(0,-15,15,a)+C(-4,-19,8,b),x,y,s)
def great(x,y,s):
    o=E(0,2,92,13,'var(--shade)',opacity='.28')+P("M-34 4C-20 -4 -17 -30 -15 -62L-46 -104L-38 -110L-6 -80L-4 -118H6L8 -82L36 -112L45 -105L16 -62C18 -30 20 -4 36 4Q18 0 8 5Q-2 -1 -10 5Q-20 0 -34 4Z",'var(--trunk)')+P("M4 -80L6 -118L8 -82L36 -112L45 -105L16 -62C18 -30 20 -4 36 4Q18 0 8 5C12 -20 8 -50 4 -80Z",'#000',opacity='.12')
    for X,Y,r,c in ((-66,-112,37,'g1'),(66,-112,38,'g1'),(-28,-104,34,'g1'),(30,-102,34,'g1'),(-46,-142,38,'g2'),(48,-144,38,'g2'),(0,-132,42,'g2'),(-20,-170,34,'g3'),(24,-172,33,'g3'),(0,-186,25,'g3'),(-60,-150,15,'g3')): o+=C(X,Y,r,f'var(--{c})')
    return G(o,x,y,s)
def person(k,top,top2,x,y,s,flip=False,skin=None,scarf=False,sar='var(--sar)',sar2='var(--sar2)',d='d3',lift=''):
    b=sat(k,top,top2,sar,sar2,6,scarf,d)+arm(top,30,-74,62,-62,'')+lift
    if skin: b=b.replace('#b87346',skin[0]).replace('#94552f',skin[1])
    return G(E(8,2,82,9,'var(--shade)',opacity='.25')+b,x,y,s,'',0,flip)
def rabbit(s=1):
    f,e,p='#f7f2e8','#d8cfbf','#f2b8c6'
    return G(C(-30,-20,8,f)+E(-8,-18,25,18,f)+P("M-26 -4Q-6 6 12 -3L10 2H-24Z",e)+E(10,-54,6,18,f,transform='rotate(-14 10 -40)')+E(10,-54,2.8,13,p,transform='rotate(-14 10 -40)')+E(21,-55,6,18,f,transform='rotate(8 21 -40)')+E(21,-55,2.8,13,p,transform='rotate(8 21 -40)')+C(17,-32,14.5,f)+C(23,-35,2.3,INK)+C(23.8,-35.8,.7,'#fff')+C(31,-30,2.1,p)+L("M29 -27l12 -3M29 -26h13M29 -25l12 3",e,1.1)+E(16,-3,7,4.5,f)+E(-12,-2,12,5.5,f),0,0,s)
STARS=[(-2.62,-1.5),(-2.1,-1.6),(-2.36,-.36),(-3.14,.1),(-3.02,1.1),(-1.86,.84),(-1.16,.96)]
def tonsaysky(x,y,r):
    src=(ROOT/'scene.js').read_text(); T=re.search(r'stars: (\[\[.*?\]\])',src)[1]; Ln=re.search(r'lines: (\[\[.*?\]\])',src)[1]
    pts=[(x+a*r,y+b*r) for a,b in eval(T)]; gems=re.findall(r'#[0-9a-f]{6}',re.search(r'const GEMS = (\[.*?\])',src)[1])
    return ''.join(L(f"M{n(pts[a][0])} {n(pts[a][1])}L{n(pts[b][0])} {n(pts[b][1])}",'#dfe4ff',1.3,opacity='.6') for a,b in eval(Ln))+''.join(C(px,py,9,g,opacity='.22')+C(px,py,3.8,g,class_='tw d%d'%i) for i,((px,py),g) in enumerate(zip(pts,gems)))
def botfig(s=1):
    c,c2,t='#f3f5fa','#cfd6e4','#0f52ba'
    b=E(0,3,30,6,'var(--shade)',opacity='.3')+E(-11,0,8,5,'#5b5766')+E(11,0,8,5,'#5b5766')+R(-23,-44,46,42,c,17)+P("M8 -44Q23 -44 23 -28V-18Q23 -2 8 -2Q16 -20 8 -44Z",c2)+R(-23,-44,46,42,'none',17,stroke=t,stroke_width=3)
    b+=C(0,-64,23,c)+P("M6 -86A23 23 0 0 1 6 -42Q18 -62 6 -86Z",c2)+C(0,-64,23,'none',stroke=t,stroke_width=3)+C(-7,-66,3.4,INK)+C(9,-66,3.4,INK)+C(-6,-67.2,1.1,'#fff')+C(10,-67.2,1.1,'#fff')+L("M-3 -57Q1 -53.5 5 -57",INK,2)+L("M0 -87V-97",t,3)+C(0,-100,4.4,'#ffd27a')
    return G(b,0,0,s)

def family():
    o=sky()+sun(318,40,15)+stars(3,34)+cloud(70,38,.8,2)+hills(140)+pine(190,190,1.12)
    for x,f,c,k in ((84,False,'var(--teal)',0),(296,True,'var(--rose)',4)):
        b=R(-40,-78,80,146,'var(--iron)',15)+R(-34,-71,68,133,'#fffdf8',10)+L("M-13 -38H13",'#8fb7a4',4)+C(-15,-38,12,'#f0a58f')+C(15,-38,12,'#8fc0e8')+C(-15,-41,4.4,'#fff')+C(15,-41,4.4,'#fff')+P("M-22.5 -31a7.5 6 0 0 1 15 0Z",'#fff')+P("M7.5 -31a7.5 6 0 0 1 15 0Z",'#fff')
        b+=L("M-18 -12H18M-18 -1H8",'#c9c4bb',4)+f'<g class="ring d{k}">'+C(0,32,23,'none',stroke='#3f9d6b',stroke_width=2.6)+'</g>'+C(0,32,18,'#3f9d6b')+heart(0,32,.95,'#fff')
        b+=f'<g class="tap d{k}">'+L("M-104 118L-60 90",c,46)+L("M-56 88L-28 62",SK,29)+L("M-34 62L-3 37",SK,14)+P("M-6 33q8 -4 9 5q-5 4 -9 -5Z",'#e9b79a')+'</g>'
        o+=G(b,x,132,1,'',0,f)
    return o
def undergrowth():
    q=random.Random(5); o=sky()+sun(60,36,14)+stars(8,30,80)+cloud(262,34,.9,3)+hills(112)
    for x,y,s in ((30,146,.42),(84,138,.34),(330,140,.4),(362,150,.5),(300,136,.3)): o+=pine(x,y,s)
    o+=round_(58,186,.62)+pine(118,188,.6,'var(--p3)','var(--p2)',3)+bush(166,184,1.05)+pine(208,196,.72)+round_(258,190,.78,'var(--p3)','var(--l2)')+bush(308,192,1.15)+pine(350,190,.5,'var(--p3)','var(--p2)',3)
    o+=bush(26,212,1.2,'var(--l1)','var(--l3)')+bush(98,216,.95)+bush(182,222,1.1,'var(--p3)','var(--l3)')+bush(268,220,1)+bush(358,220,1.25,'var(--l1)','var(--l3)')
    for x,y,s in ((136,214,1),(148,218,.7),(226,216,.8)): o+=G(P("M-3 0L-2 -12H2L3 0Z",'#f6ead6')+P("M-12 -10C-11 -22 11 -22 12 -10Z",'#e2574c')+C(-4,-15,1.8,'#fff')+C(4,-14,1.5,'#fff')+C(0,-18,1.3,'#fff'),x,y,s)
    o+=flowers([(q.uniform(8,372),q.uniform(196,216),q.uniform(2.4,3.8),q.choice(('#fff6e6','#ffd05e','#f58fae','#c9a7f0','#ff9a6b'))) for _ in range(17)])
    for x,y,c,d in ((150,130,'#f58fae',1),(236,146,'#ffd05e',5)): o+=G(f'<g class="flap">'+E(-5,-3,6,4.4,c,transform='rotate(28)')+E(5,-3,6,4.4,c,transform='rotate(-28)')+'</g>'+L("M0 -4V4",INK,1.6),x,y,1,f'fly d{d}')
    return o
def humanity():
    o=sky()+sun(46,40,15)+stars(4,34,90)+cloud(330,40,.8,4)+hills(150)+pine(36,164,.34)+pine(344,162,.38)+pine(312,158,.28)+great(190,186,.98)
    s=.4; tan=('#e2ac82','#c58a60'); deep=('#7d4a30','#5f3421')
    o+=P("M92 208C130 198 250 198 292 208L304 224H78Z",'var(--mat)')+L("M88 213H298M84 219H301",'var(--mat2)',1.6)
    o+=person('gran','var(--vi)','var(--vi2)',72,214,s,False,None,True)+person('young','var(--teal)','var(--teal2)',134,208,s,False,deep,d='d5',sar='var(--sar3)',sar2='var(--sar4)')+person('woman','var(--rose)','var(--rose2)',250,208,s,True,tan,d='d7',sar='var(--sar3)',sar2='var(--sar4)')+person('pa','var(--cream)','var(--cream2)',312,214,s,True,None,d='d2')
    o+=G(E(0,0,26,6,'#fffdf6')+C(-9,-6,7,'#ff9a4d')+C(4,-7,7.5,'#ffc24d')+C(12,-4,6,'#e2574c')+L("M-9 -13q2 -4 5 -4M4 -14q1 -4 4 -4",'#4f8a4a',1.6),192,214,.9)
    return o
def skycard():
    o=R(0,0,W,H,'url(#c-turn)')+''.join(C(random.Random(i).uniform(228,374),random.Random(i+90).uniform(8,96),1+i%3*.4,'#fff',class_='tw d%d'%(i%9)) for i in range(26))
    o+=C(66,54,62,'url(#c-sun)')+C(66,54,19,'#ffe28a')+''.join(L("M0 -26V-33",'#ffe28a',3,transform=f'translate(66 54) rotate({a})') for a in range(0,360,45))
    o+=bowl(314,52,20)+cloud(128,40,.62,1).replace('var(--cloud)','#fff')+cloud(30,92,.5,5).replace('var(--cloud)','#fff')
    y=150
    o+=P(f"M-4 {y+40}V{y-22}C40 {y-58} 84 {y-60} 128 {y-30}S216 {y-60} 268 {y-28}S350 {y-34} 384 {y-24}V{y+40}Z",'url(#c-t1)')+P(f"M-4 {H+4}V{y}C90 {y-14} 250 {y-12} 384 {y+4}V{H+4}Z",'url(#c-t2)')
    o+=''.join(pine(x,yy,k,*c) for x,yy,k,c in ((34,176,.5,('#5fb06a','#3f9360')),(84,194,.66,('#72bd70','#4a9d66')),(300,192,.66,('#2f6d63','#235650')),(346,178,.52,('#3a7a6c','#2a6058'))))
    o+=E(190,212,58,8,'#0b2a30',opacity='.25')+C(190,146,60,'#fffdf6')+C(190,146,60,'none',stroke='#b5733f',stroke_width=8)+C(190,146,54,'none',stroke='#e9d9bd',stroke_width=2)
    o+=''.join(L(f"M0 {-46}V{-46+(9 if a%90==0 else 5)}",'#6b4a33',3.4 if a%90==0 else 2.2,transform=f'translate(190 146) rotate({a})') for a in range(0,360,30))
    o+=P("M166 203L158 214H170L174 206ZM214 203L222 214H210L206 206Z",'#b5733f')
    return o+G('<g class="hour">'+L("M0 4V-24",INK,5)+'</g><g class="minute">'+L("M0 6V-37",'#c8463a',3.4)+'</g>'+C(0,0,4.6,INK),190,146)
def tonsay():
    o=sky()+sun(300,44,17)+stars(11,40,110)+night(bowl(246,50,26)+tonsaysky(246,50,26))+day(cloud(96,44,1,2)+cloud(214,30,.6,6))+hills(140)
    o+=pine(38,184,.86)+pine(92,170,.56,'var(--p3)','var(--p2)')+round_(336,186,.95)+pine(290,168,.5)+bush(360,206,1)+bush(20,212,1)
    o+=flowers(((70,206,3.4,'#ffd05e'),(112,214,3,'#f58fae'),(262,212,3.2,'#fff6e6'),(300,206,3,'#c9a7f0'),(150,220,2.8,'#ff9a6b')))+tufts(((130,196),(248,192),(320,218),(48,222),(216,222)))
    return o+day(L("M112 200Q132 158 156 196",'#fff',2.4,stroke_dasharray='1 8',opacity='.9')+E(192,208,34,5,'var(--shade)',opacity='.25')+f'<g class="hop">{G(rabbit(1.15),192,206)}</g>')
def botcard():
    o=sky()+sun(66,40,15)+stars(21,40,110)+night(bowl(318,48,17))+cloud(262,40,.8,3)+hills(136)
    o+=pine(44,176,.8)+pine(92,164,.5,'var(--p3)','var(--p2)')+round_(330,174,.9)+pine(286,162,.48)
    o+=P("M-6 214C70 186 250 184 386 204V232C260 212 120 214 -6 244Z",'var(--path)')+flowers(((26,196,3,'#ffd05e'),(142,184,3,'#f58fae'),(262,182,3.2,'#fff6e6'),(352,192,3,'#c9a7f0'),(232,226,2.8,'#ff9a6b')))+tufts(((116,190),(304,190)))
    leaves=''.join(P(f"M{x} {y}q6 -7 13 -2q-5 7 -13 2Z",c) for x,y,c in ((262,204,'#e0913f'),(276,211,'#c9632f'),(289,203,'#e8b04a'),(270,197,'#d9a03c')))
    o+=day(leaves+G(L("M-6 -52L44 -4",'#8a6a44',4.4)+P("M34 -8L50 -18L66 0Q56 12 42 8Z",'#d9ae6b')+L("M44 -8L56 4M48 -12L62 0",'#b98c4a',1.8),204,206,1,'sweep'))
    o+=night(C(250,168,70,'url(#c-lamp)')+E(244,212,66,11,'#ffc873',opacity='.25'))
    o+=G(botfig(.98),196,210,1,'bob')
    return o+night(L("M218 180L250 162V150",'#0f52ba',4)+L("M243 150H257",'#8a5a36',3)+R(241,152,18,24,'#ffe2a0',6)+R(240,150,20,5,'#b5483a',2)+R(240,174,20,5,'#b5483a',2))+day(L("M218 178L206 172",'#0f52ba',4))
DEFS=('<svg class="defs" width="0" height="0" aria-hidden="true"><defs><linearGradient id="c-sky" x2="0" y2="1"><stop stop-color="var(--k1)"/><stop offset=".7" stop-color="var(--k2)"/></linearGradient><linearGradient id="c-mead" x2="0" y2="1"><stop stop-color="var(--m1)"/><stop offset="1" stop-color="var(--m2)"/></linearGradient>'
 '<linearGradient id="c-turn"><stop stop-color="#9ddcec"/><stop offset=".4" stop-color="#f9cdb0"/><stop offset=".62" stop-color="#6b62a8"/><stop offset="1" stop-color="#121b49"/></linearGradient><linearGradient id="c-t1"><stop stop-color="#8fc4c4"/><stop offset=".5" stop-color="#a58cb8"/><stop offset="1" stop-color="#2a3870"/></linearGradient><linearGradient id="c-t2"><stop stop-color="#8fca78"/><stop offset=".5" stop-color="#8fa878"/><stop offset="1" stop-color="#1b4a47"/></linearGradient>'
 '<radialGradient id="c-sun"><stop stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><radialGradient id="c-moon"><stop stop-color="#fdf3d8" stop-opacity=".45"/><stop offset="1" stop-color="#fdf3d8" stop-opacity="0"/></radialGradient><radialGradient id="c-lamp"><stop stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs></svg>')
def main():
    f=ROOT/'index.html'; t=f.read_text()
    for k,b in (('family',family()),('undergrowth',undergrowth()),('humanity',humanity()),('sky',skycard()),('tonsay',tonsay()),('bot',botcard())):
        b=re.sub(r'class="([^"]+)"',lambda m:'class="'+' '.join('c-'+q for q in m[1].split())+'"',b)
        t,c=re.subn(rf'<!--{k}-->.*?<!--/{k}-->',lambda m:f'<!--{k}--><svg viewBox="0 0 {W} {H}" aria-hidden="true">{b}</svg><!--/{k}-->',t,flags=re.S); assert c==1,k
    t=re.sub(r'(<div class="rooms">\n)(<svg class="defs".*?</svg>\n)?',lambda m:m[1]+DEFS+'\n',t,count=1,flags=re.S)
    f.write_text(t); print(len(t)//1024,'KB index.html')
if __name__=='__main__': main()
