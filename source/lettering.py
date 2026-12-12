"""Lumen • medium, a grid typeface for the demo player's transport."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
# Each row is a pixel run on a six-pixel grid. Special wide characters use eight.
chars = {
'A':'1e 33 33 33 3f 33 33 33',
'B':'3e 33 33 3e 33 33 33 3e',
'C':'1e 33 30 30 30 30 33 1e',
'D':'3e 33 33 33 33 33 33 3e',
'E':'3f 30 30 3e 30 30 30 3f',
'F':'3f 30 30 3e 30 30 30 30',
'G':'1f 30 30 30 37 33 33 1e',
'H':'33 33 33 3f 33 33 33 33',
'I':'3c 18 18 18 18 18 18 3c',
'J':'0f 03 03 03 03 03 33 1e',
'K':'33 33 36 3c 36 33 33 33',
'L':'30 30 30 30 30 30 30 3f',
'M':'c3 e7 ff db c3 c3 c3 c3',
'N':'33 33 3b 3b 37 37 33 33',
'O':'1e 33 33 33 33 33 33 1e',
'P':'3e 33 33 33 3e 30 30 30',
'Q':'1e 33 33 33 33 37 36 1b',
'R':'3e 33 33 33 3e 36 33 33',
'S':'1f 30 30 1e 03 03 03 3e',
'T':'3f 0c 0c 0c 0c 0c 0c 0c',
'U':'33 33 33 33 33 33 33 1e',
'V':'33 33 33 33 33 1e 1e 0c',
'W':'c3 c3 c3 c3 db ff e7 c3',
'X':'33 33 1e 0c 1e 33 33 33',
'Y':'33 33 33 1e 0c 0c 0c 0c',
'Z':'3f 03 06 0c 18 30 30 3f',
'0':'1e 33 33 37 3b 33 33 1e',
'1':'0c 1c 0c 0c 0c 0c 0c 3f',
'2':'1e 33 03 06 0c 18 30 3f',
'3':'3e 03 03 0e 03 03 03 3e',
'4':'06 0e 1e 36 36 3f 06 06',
'5':'3f 30 30 3e 03 03 03 3e',
'6':'1e 30 30 3e 33 33 33 1e',
'7':'3f 03 03 06 0c 0c 18 18',
'8':'1e 33 33 1e 33 33 33 1e',
'9':'1e 33 33 33 1f 03 03 1e',
':':'00 00 30 30 00 00 30 30',
'.':'00 00 00 00 00 00 30 30',
'/':'03 03 06 0c 0c 18 30 30',
' ':'00','-':'00 00 00 00 3e 00 00 00'
}
def gen(wid,dest,name):
    fb=FontBuilder(1000,isTTF=True)
    names={ord(k):'g'+str(ord(k)) for k in chars}
    fb.setupGlyphOrder(['.notdef']+list(names.values()))
    fb.setupCharacterMap(names)
    glyphs={'.notdef':TTGlyphPen(None).glyph()}
    metrics={'.notdef':(600,0)}
    for c,bitmap in chars.items():
        pen=TTGlyphPen(None)
        w=8 if c in 'MW' else 6
        for j,row in enumerate(bitmap.split()):
            bit=format(int(row,16),'0%db'%w)+'0'
            start=-1
            for i,ch in enumerate(bit):
                if ch=='1' and start<0:start=i
                if ch=='0' and start>=0:
                    x,y=wid*start,700-100*j
                    pen.moveTo((x,y))
                    pen.lineTo((x,y+100))
                    pen.lineTo((i*wid,y+100))
                    pen.lineTo((i*wid,y))
                    pen.closePath()
                    start=-1
        key=names[ord(c)]
        glyphs[key]=pen.glyph()
        metrics[key]=(wid*({'I':4,' ':3,':':2,'.':2,'-':5}.get(c,w)+1),0)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900,descent=-100)
    fb.setupNameTable({'familyName':name,'styleName':'Regular','fullName':name,'psName':name,'uniqueFontIdentifier':name+'01'})
    fb.setupOS2(sTypoAscender=900,sTypoDescender=-100,usWinAscent=900,usWinDescent=100,sCapHeight=800)
    fb.setupPost()
    fb.setupMaxp()
    fb.font.flavor='woff'
    fb.save('dist/'+dest+'.woff')
gen(90,'lumen','Lumen')
