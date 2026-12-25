"""Test the full static app using a new Chromium profile and loopback only.

Usage: python tests/today-compare.py [path-to-app]. Requires Python Playwright.
Set CHROMIUM_PATH if the browser is installed in a custom location.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os, sys, re
from playwright.sync_api import sync_playwright

BASE = (Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]).resolve()
assert (BASE / 'today' / 'compare.js').exists()
assert not (BASE / 'today' / 'compare-sample.js').exists()
assert 'compare-sample' not in (BASE / 'today' / 'index.html').read_text()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE), **kwargs)
    def log_message(self,*args):
        pass
    def copyfile(self,*args):
        try: super().copyfile(*args)
        except (BrokenPipeError, ConnectionResetError): pass

def shell(p):
    el = p.locator('#todayShell iframe')
    el.wait_for()
    f = el.element_handle().content_frame()
    f.wait_for_selector('#view[data-route="home"]')
    return f

def dock(f, label):
    f.locator('#dock').get_by_role('button',name=label,exact=True).click()

def enter(f):
    dock(f, 'Bag')
    f.locator('.cc-launch').click()
    f.locator('.cc-over').wait_for()
    assert f.locator('#dock [aria-current=page]').inner_text().strip().lower() == 'bag'

def matrix(f):
    return f.evaluate("""() => [...document.querySelectorAll('.cc-scroll table tr')].map(tr=>[...tr.cells].slice(1).map(cell=>cell.textContent))""")

def parity(p, f, src):
    # Reference is the Classic app's own host, without the Today adapter or view.
    diff = p.evaluate("""src=>{
      const ref=todayClubComparison.read(src);
      const cells=[...document.querySelector('#todayShell iframe').contentDocument.querySelectorAll('.cc-scroll table tr')].map(tr=>[...tr.cells].slice(1).map(c=>c.textContent));
      const expected=[ref.keys.map(k=>k.replace(' [KING Forged]',' Forged'))];
      for(const [name, label, unit, dec] of ref.rows){
        expected.push(ref.keys.map(k=>{
          const v=ref.data[k].v[name]?.value;
          if(!Number.isFinite(v))return '—';
          const sig=v>0&&['path','ftp','roll'].includes(name)?'+':'';
          return sig + v.toFixed(name==='spin'?0:Math.max(dec,1)).replace('-','−');
        }))
      }
      expected.push(ref.keys.map(k=>String(ref.data[k].n)),ref.keys.map(k=>String(ref.data[k].dates.length)));
      return {all:cells.length===expected.length,
        diff:expected.flatMap((row,i)=>row.map((value,j)=>cells[i]?.[j]===value?null:[i,j,value,cells[i]?.[j]]).filter(Boolean)),
        metrics:ref.rows.length,clubs:ref.keys.length,missing:expected.flat().filter(x=>x==='—').length};
    }""", src)
    assert diff['all'] and not diff['diff'], (src,diff)
    assert diff['metrics']==11 and diff['clubs']>=20
    print('Matrix checked',src,diff['clubs'],'clubs',diff['metrics'],'metrics, sample counts, dates;',diff['missing'],'missing values',flush=True)
    assert len(matrix(f)[0])==diff['clubs']

def width_check(f, context):
    # Only inner picks and the comparison matrix may intentionally scroll sideways.
    overflow=f.evaluate("""()=>[...document.querySelectorAll('html, body, #shell, #mast, #view, #dock, .pane, .tdcard, .csItem, .csItem summary, .csLinks, .cc-title,.cc-filters, .cc-bar, #cc-dialog[open], #cc-dialog[open] .cc-options,#cc-dialog[open] button')].filter(node=>node.clientWidth && node.scrollWidth-node.clientWidth>1).map(node=>[node.id||node.className||node.tagName, node.scrollWidth,node.clientWidth])""")
    assert not overflow,(context,overflow)
    bad=f.evaluate("""()=>[...document.querySelectorAll('.cc .cc-filters,.cc .cc-title,.cc .cc-bar,.cc-scroll,.cc-picks,.csItem,#dock button,#cc-dialog[open] button')].filter(n=>n.offsetWidth).filter(n=>{const r=n.getBoundingClientRect();return r.left< -1||r.right>window.innerWidth+1}).map(n=>n.className||n.tagName)""")
    assert not bad,(context,bad)

def theme(f, dark):
    if f.evaluate('document.documentElement.classList.contains("dark")') != dark:
        f.locator('#mast .mastbtn').last.click()
    assert f.evaluate('document.documentElement.classList.contains("dark")') == dark

def fit(p,f,context,modal=False):
    for w,h in [(320,690),(390,844),(679,900),(680,755),(744,710),(824,780),(1024,720),(1440,920)]:
        p.set_viewport_size(dict(width=w,height=h))
        for dark in [False,True]:
            if not modal: theme(f,dark)
            else:
                f.locator('[data-do=cancel]').click()
                theme(f,dark)
                f.locator('.cc-title [data-do=edit]').click()
            width_check(f, (context,w,dark))
    p.set_viewport_size(dict(width=390,height=844))
    print('Widths and themes checked:',context,flush=True)

def check_chart(p,f):
    f.locator('#cc-order').select_option('value')
    for name in ['path','ftp','roll','spin','smash','bs','la','apex','cs','total','carry']:
        f.locator('#cc-metric').select_option(name)
        f.locator('.cc-active [data-chart="'+name+'"]').wait_for()
        ref=p.evaluate("""metric=>{
          const r=todayClubComparison.read('latest'), v=k=>r.data[k].v[metric]?.value;
          const keys=r.keys.slice().sort((a,b)=>(v(b)??-Infinity)-(v(a)??-Infinity));
          const numeric=keys.map(v).filter(Number.isFinite);
          const signed=['path','ftp','roll'].includes(metric);
          const precision=metric==='spin'?0:metric==='smash'?2:1;
          const fmt=x=>x.toFixed(precision).replace('-','−');
          return {keys:keys.map(k=>k.replace(' [KING Forged]',' Forged')),vals:keys.map(k=>v(k)==null?'—':(signed&&v(k)>0?'+':'')+fmt(v(k))),delta:fmt(Math.max(...numeric)-Math.min(...numeric))};
        }""",name)
        assert matrix(f)[0]==ref['keys'], name
        assert f.locator('.cc-bar b').all_text_contents()==ref['keys'], name
        vals=[x.split(' / ')[0] for x in f.locator('.cc-bar strong').all_text_contents()]
        assert vals==ref['vals'],(name,vals,ref['vals'])
        assert f.locator('.cc-gap').inner_text().split(' ')[0].removesuffix('°')==ref['delta'],name
        if name in ['path','ftp']:
            assert f.locator('.cc-rail u').count()>0
            assert any(s.startswith('−') for s in vals)
            assert any(s.startswith('+') for s in vals)
            for s,x in zip(vals, f.evaluate("""()=>[...document.querySelectorAll('.cc-rail')].map(b=>{const e=b.querySelector('i');return [parseFloat(e.style.left),parseFloat(e.style.width),parseFloat(b.querySelector('u').style.left)]})""")):
                left,width,zero=x
                assert abs((left+width if s.startswith('−') else left)-zero)<0.01, (name,s,x)
        if name=='carry':
            assert f.locator('.cc-roll').count()>0
    f.locator('[data-chart="path"]').click()
    assert f.locator('#cc-metric').input_value()=='path'
    f.locator('#cc-order').select_option('bag')
    f.locator('#cc-metric').select_option('carry')
    print('All 11 sorted charts, signed baselines, metric taps and carry + roll passed',flush=True)

def check_courses(p,f):
    fit(p,f,'Today')
    for scope in ['Latest','All']:
        f.get_by_role('button',name=scope,exact=True).first.click()
        # Compute expected numbers independently from the eligible Classic scorecards.
        counts=p.evaluate("""scope=>{
           let a=todayModel().rounds.filter(r=>!r.sim&&r.holes.some(h=>h.fw!=null||h.gir!=null||h.putts!=null)).sort((a,b)=>b.date.localeCompare(a.date));
           const live=a.filter(r=>r.live||r.local); if(live.flatMap(r=>r.holes).length>=18)a=live;
           if(scope==='Latest')a=a.slice(0,1);
           const H=a.flatMap(r=>r.holes);
           const tee=H.filter(h=>h.par>3&&h.fw!=null),app=H.filter(h=>(h.app||h.par!==3)&&h.gir!=null),p=H.filter(h=>h.putts>0);
           return [H.length,tee.filter(h=>h.fw).length+' / '+tee.length+' hit',app.filter(h=>h.gir).length+' / '+app.length+' hit',p.length,p.filter(h=>h.gimme).length];
        }""",scope)
        assert str(counts[0])+' holes' in f.locator('.csCard small').first.text_content()
        for i,tab in enumerate(['Tee','Approach','Putting']):
            f.locator('#csBody').get_by_role('button',name=tab,exact=True).click()
            card=f.locator('.csCard')
            assert card.locator('.tdseg [aria-pressed=true]').text_content()==tab
            if i<2: assert counts[i+1] in card.text_content(), (tab,counts,card.text_content())
            else:
                finishes=dict(card.locator('.csBand[data-finish]').evaluate_all('a=>a.map(x=>[x.dataset.finish,+x.querySelector("b").textContent])'))
                assert sum(finishes.values())==counts[3],(tab,finishes,counts)
                assert finishes.get('given',0)==counts[4],(tab,finishes,counts)
            if i<2:
                card.locator('summary').first.click()
                link=card.locator('.csLinks button').first
            else: link=card.locator('.csHoles button').first
            link.wait_for()
            width_check(f,tab)
            if scope=='All':
                where=link.get_attribute('title') if i<2 else link.locator('span').text_content()
                course=where.split(' · ')[0].replace(' Golf Course','')
                hole=re.search(r'H(?:ole )?(\d+)',link.evaluate('el=>el.firstChild.textContent')).group(1)
                link.click()
                assert f.locator('.rdFocusTitle h3').inner_text().startswith('Hole '+hole+' ')
                assert f.locator('.rdHeroHead h2').inner_text()==course
                dock(f,'Today')
            print('Verified',scope,tab,flush=True)
    for j in range(4):
        f.locator('.tdtiles button').nth(j).click()
        assert f.locator('.tdtiles button.tdsel').count()==1
        f.get_by_role('button',name='Close',exact=True).first.click()

def run(b,url):
    p=b.new_page(viewport=dict(width=390,height=844),service_workers='block')
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda exc: errors.append(str(exc)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
    p.goto(url+'/?today=compare')
    frame=p.locator('#todayShell iframe').element_handle().content_frame()
    frame.locator('.cc-over').wait_for()
    dock(frame,'Today')
    frame.locator('.tdtools').get_by_text('Compare',exact=True).first.click()
    frame.locator('.cc-over').wait_for()
    p.goto(url+'/?today')
    f=shell(p)
    enter(f)
    assert matrix(f)[0]==['5W','3H']
    f.locator('.cc-title [data-do=edit]').click()
    assert f.locator('#cc-dialog [data-pick]').count()>=20
    f.locator('[data-do=clear]').click()
    assert f.locator('[data-do=apply]').is_disabled()
    f.locator('[data-do=cancel]').click()
    assert matrix(f)[0]==['5W','3H']
    fit(p,f,'Compare standard pair')
    f.locator('.cc-title [data-do=edit]').click()
    fit(p,f,'Club picker',modal=True)
    f.locator('[data-do=clear]').click()
    for q in f.locator('#cc-dialog [data-pick]').all():q.click()
    f.locator('[data-do=apply]').click()
    parity(p,f,'latest')
    assert '7i' in matrix(f)[0] and '7i Forged' in matrix(f)[0]
    check_chart(p,f)
    f.locator('[data-src=all]').click()
    parity(p,f,'all')
    f.locator('.cc-evidence summary').click()
    assert f.locator('.cc-evidence div').count()>=20
    fit(p,f,'All clubs with evidence')
    f.locator('.cc-title [data-do=edit]').click()
    f.locator('[data-do=clear]').click()
    for k in ['Dr','7i','7i [KING Forged]']:
        f.locator('#cc-dialog [aria-label="'+k+'"]').click()
    f.locator('[data-do=apply]').click()
    f.locator('[data-do=back]').click()
    assert f.locator('.cc-launch').is_visible()
    f.locator('.cc-launch').click()
    assert matrix(f)[0]==['Dr','7i','7i Forged']
    dock(f,'Today')
    f.get_by_role('button',name='Classic',exact=True).click()
    p.locator('#nav [data-view="bag"]').click()
    assert p.locator('.cmp-chip.on').evaluate_all('els=>els.map(b=>b.dataset.club)')==['Dr','7i','7i [KING Forged]']
    assert p.locator('.cmp-src .on').inner_text()=='All sessions'
    p.locator('.cmp-chip[data-club="Dr"]').click()
    p.locator('.cmp-src [data-src="latest"]').click()
    p.locator('#nav [data-view="home"]').click()
    p.locator('#openToday').click()
    f=shell(p)
    enter(f)
    assert matrix(f)[0]==['7i','7i Forged']
    assert f.locator('.cc-seg [aria-pressed=true]').inner_text()=='Latest day'
    p.reload()
    f=shell(p)
    f.locator('.tdstudio').get_by_role('button',name='Compare clubs',exact=True).click()
    assert matrix(f)[0]==['7i','7i Forged']
    f.locator('[data-remove]').first.click()
    assert matrix(f)[0]==['7i Forged']
    f.locator('[data-remove]').first.click()
    assert f.locator('.cc-scroll').count()==0
    assert f.locator('.cc-gap').inner_text()=='Pick two clubs'
    print('Two-way Classic selection, reload, empty-state and existing club picks verified.',flush=True)
    dock(f,'Today')
    f.locator('.tdtools').get_by_role('button',name='Studio',exact=True).click()
    f.locator('.cc-studio-nav').get_by_role('button',name=re.compile('Compare clubs')).click()
    assert f.locator('.cc-over').is_visible()
    dock(f,'Today')
    check_courses(p,f)
    # Disable just the host API in the isolated profile. The production build must
    # show the empty state and allow a retry rather than inventing a sample.
    p.evaluate('window.realCompare=window.todayClubComparison;window.todayClubComparison=undefined')
    dock(f,'Bag')
    f.locator('.cc-launch').click()
    assert 'No TrackMan readings' in f.locator('#view').text_content()
    p.evaluate('window.todayClubComparison=window.realCompare')
    f.get_by_role('button',name='Try again').click()
    assert f.locator('.cc-over').is_visible()
    dock(f,'Today')
    f.locator('.tdtools').get_by_text('Tools',exact=True).click()
    f.get_by_label('Find a tool').fill('compare clubs')
    f.locator('#all-tools .tool-body').get_by_role('button',name=re.compile('^Compare clubs')).click()
    assert f.locator('.cc-over').is_visible()
    dock(f,'Today')
    f.locator('.tdtools').get_by_text('Tools',exact=True).click()
    f.get_by_label('Find a tool').fill('Full scorecard')
    f.locator('#all-tools .tool-body button').click()
    p.locator('#todayShell').wait_for(state='detached')
    assert 'round' in p.locator('body').inner_text().lower()
    assert not errors,errors
    print('Missing host, retry, navigation and console checks passed.',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            executable=os.environ.get('CHROMIUM_PATH')
            browser=pw.chromium.launch(executable_path=executable,args=['--no-sandbox'])
            try:run(browser,'http://127.0.0.1:%d'%server.server_port)
            finally:browser.close();server.shutdown()
