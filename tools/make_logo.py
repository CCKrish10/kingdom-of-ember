import sys; sys.path.insert(0,__import__("os").path.dirname(__file__)); import logo_px as px; px.N=48; from logo_px import *
class OL(Layer):
    def rect(s,x0,y0,x1,y1,c): Layer.rect(s,x0+4,y0+8,x1+4,y1+8,c)
    def set(s,x,y,c): Layer.set(s,x,y,c)

out=sys.argv[1] if len(sys.argv)>1 else "assets"
sw=Layer(); big_sword(sw,(5.5,44.5),(44,5)); s2=Layer(); big_sword(s2,(42.5,44.5),(4,5))
# wings of fire from the Ember blade, plus a big blaze behind the keep
f=Layer()
for side in (-1,1):
    for i,(dx,top,bot,w) in enumerate([(8,4,24,5),(14,6,30,4.6),(19.5,11,36,3.8)]):
        f.fire(24+side*dx,top,bot,w,0.8*side,i)
f.fire(24,6,22,6.5,0.5)
c=OL()
# curtain wall
c.rect(9,24,30,37,'S')
for x in range(9,31,2): c.rect(x,22,x,23,'S')
# side towers
for x0 in (4,29):
    c.rect(x0,11,x0+6,37,'s'); c.rect(x0-1,11,x0+7,12,'s')
    for x in range(x0-1,x0+8,2): c.rect(x,9,x,10,'s')
    c.rect(x0,13,x0+6,13,'t'); c.rect(x0+3,15,x0+3,17,'V')
    c.rect(x0+3,20,x0+3,22,'V'); c.rect(x0+3,27,x0+3,29,'V')
# gatehouse
c.rect(14,17,25,37,'S'); c.rect(13,15,26,17,'S')
for x in range(13,27,2): c.rect(x,13,x,14,'S')
c.rect(13,17,26,17,'t')
# gate with portcullis
c.rect(16,27,23,37,'V'); c.rect(17,26,22,26,'V'); c.rect(18,25,21,25,'V')
for x in (17,19,21): c.rect(x,26,x,37,'m')
c.rect(16,30,22,30,'m'); c.rect(16,34,22,34,'m')
c.rect(15,26,15,37,'t'); c.rect(24,26,24,37,'t')
# glowing windows
for x,y in ((16,20),(22,20),(11,28),(27,28)): c.rect(x,y,x+1,y+2,'G'); Layer.set(c,x+4,y+8,'Y')
# brick marks and base shadow
for x,y in ((10,32),(12,26),(26,33),(28,25),(5,33),(8,25),(31,24),(33,33),(18,22)): c.rect(x,y,x+1,y,'t')
c.rect(4,36,35,37,'t')
# flames on the battlements
ff=Layer(); ff.fire(11.5,6,17,3.4,0.8); ff.fire(36.5,6,17,3.4,0.8,2)
cr=Layer()
cr.rect(15,6,32,10,'G'); cr.rect(15,10,32,10,'g')
for x in (15,23,31): cr.rect(x,1,x+1,5,'G')
for x in (19,27): cr.rect(x,3,x+1,5,'G')
cr.rect(23,0,24,0,'w')
for x in (17,23,29): cr.rect(x,7,x+1,8,'r'); cr.set(x,7,'w')
E=[(2,3,'Y'),(45,2,'O'),(1,14,'O'),(46,15,'Y'),(1,40,'R'),(46,40,'O'),(12,2,'R'),(36,1,'Y')]
svg(compose([f,c,ff,cr,sw,s2],E),out+'/logo.svg')
