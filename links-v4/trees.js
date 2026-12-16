// Local tree sprites. Grow a branching skeleton, scatter individual leaves in
// three dimensions and light them with a small depth map facing the sun.
(function(){
  let cached;
  // Additional canopies reuse the shaded depth maps, so a new course
  // never rebuilds the branch geometry or rescatters the leaves.
  const woodland={};
  window.forestFor=function(region){
    if(woodland[region])return woodland[region];
    let sprites=makeTrees().slice();
    const ember=region==='lake',coast=region==='shore',stone=region==='granite',open=region==='links';
    let ramp=ember?[.9,.88,.88]:coast?[.77,.94,1.06]:open?[1.08,.96,.89]:stone?[.97,.91,.79]:[.82,.99,.89];
    for(let j=0;j<sprites.length;j++){
      const src=sprites[j];
      const warm=(ember||stone)&&(j===0||j===3);
      const dest=document.createElement('canvas');
      dest.width=src.width;dest.height=src.height;
      const c=dest.getContext('2d',{willReadFrequently:true});
      c.drawImage(src,0,0);
      let im=c.getImageData(0,0,dest.width,dest.height),a=im.data;
      for(let i=0;i<a.length;i+=4)if(a[i+3]){
        const r=a[i],g=a[i+1],b=a[i+2];
        if(g<r*.81)continue;
        if(warm){
          a[i]=g*(j===3?1.28:1.5);a[i+1]=g*(j===3?.96:.64);a[i+2]=b*.66
        }else{
          a[i]=r*ramp[0];a[i+1]=g*ramp[1];a[i+2]=b*ramp[2]
        }
      }
      c.putImageData(im,0,0);
      sprites[j]=dest
    }
    // Keep only the most recent course's tint in memory.
    for(let key of Object.keys(woodland))delete woodland[key];
    return woodland[region]=sprites;
  };
  window.makeTrees=function(){
    if(cached)return cached;
    // seed, height, spread, height of first branches, crown depth, silhouette
    const species=[
      [19,416,.49,.19,.31,0],
      [811,405,.372,.23,.35,1],
      [128,430,.553,.217,.302,2],
      [70,392,.402,.236,.333,3],
      [321,420,.47,.274,.299,4],
      [838,486,.258,.166,.358,5]
    ];
    cached=species.map(grow);
    return cached;
  };
  const palettes=[
    ['0c3029','21442b','446729','749334','a6ba48','dce276'],
    ['092c28','164734','326737','58943e','85b74f','c4dc73'],
    ['0d2a25','1b4431','39672d','699139','9cb549','dae17f'],
    ['132f26','334c28','5b692b','889139','b3b44d','e1dd78'],
    ['0c302a','214c34','397238','679a37','99bf48','d7de73'],
    ['0b2522','143a2d','275541','447355','73945c','b2c77c']
  ];
  function grow([seed,H,rx,base,ry,type]){
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    const delta=()=>random()-.5;
    const pine=type===5,branches=[],tufts=[];
    const zero={x:0,y:0,z:0};
    function branch(o,p,r,r2){
      const mid={x:(o.x+p.x)/2+delta()*.018,y:(o.y+p.y)/2+delta()*.018,z:(o.z+p.z)/2};
      branches.push({o,mid,p,r,r2});
      return p;
    }
    function sprig(origin,p,R,depth){
      if(!depth){tufts.push({p,R});return}
      for(let j=0;j<4;j++){
        let angle=(j+random()*.75)*1.5708;
        let l=R*(.48+random()*.55);
        const a={x:p.x+Math.cos(angle)*l,y:p.y+Math.sin(angle)*l*(pine?.4:.88),z:p.z+delta()*l*1.8};
        if(depth>1||random()<.54)branch(origin,a,R*.042,R*.009);
        else branches.push({o:origin,mid:{x:(origin.x+a.x)/2,y:(origin.y+a.y)/2},p:a,r:R*.017,r2:R*.009});
        sprig(a,a,R*(.43+random()*.2),depth-1);
      }
    }
    if(!pine){
      const trunk=branch(zero,{x:delta()*.04,y:base*.58,z:0},.033,.023);
      const fork=branch(trunk,{x:trunk.x+delta()*.043,y:base,z:0},.023,.019);
      const split=[];
      const offset=delta()*2;
      for(let i=0;i<6;i++){
        const theta=offset+i*1.0472+delta()*.35;
        const radi=rx*(.18+random()*.2);
        split.push(branch(fork,{x:fork.x+radi*Math.cos(theta),y:base+.079+random()*.13,z:radi*Math.sin(theta)},.012+random()*.003,.008));
      }
      for(let i=0;i<27;i++){
        const k=1-2*(i+.45)/27;
        const theta=offset+2.39996*i;
        const side=Math.cos(theta);
        const distance=Math.sqrt(1-k*k)*(.80+random()*.21)*rx;
        const p={x:distance*side+delta()*.05,y:.64+ry*k+delta()*.08,z:distance*Math.sin(theta)*.78};
        const R=.095+random()*.060;
        const near=split.reduce((best,v)=>((v.x-p.x)**2+(v.z-p.z)**2<(best.x-p.x)**2+(best.z-p.z)**2?v:best));
        const joint=branch(near,{x:(near.x+p.x)/2+delta()*.08,y:(near.y+p.y)/2+delta()*.065,z:(near.z+p.z)/2},.008,.0046);
        const tip=branch(joint,{x:p.x,y:p.y-.03,z:p.z},.0046,.001);
        sprig(tip,p,R,2);
      }
    } else {
      const top={x:.02,y:1,z:0};
      branch(zero,top,.019,.002);
      for(let i=0;i<57;i++){
        const f=i/57,theta=i*2.39996;
        const r=rx*(1-f*.93)*(.75+random()*.5);
        const p={x:r*Math.cos(theta)+top.x*f,y:base+f*(1-base),z:r*Math.sin(theta)};
        const root={x:.02*p.y,y:p.y+.04*(1-f),z:0};
        branch(root,p,.004,.001);
        sprig(root,p,.064*(1-f*.65),1);
        sprig(root,{x:p.x*.55,y:p.y+.02,z:p.z*.55},.07*(1-f*.53),1);
      }
    }
    let wide=0,tall=0;
    for(const {p,R} of tufts){wide=Math.max(wide,Math.abs(p.x)+R*1.25);tall=Math.max(tall,p.y+R*1.2)}
    const unit=(H-4)/tall;
    const W=Math.ceil(wide*unit)*2+4;
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.save();c.translate(W/2,H-1);c.scale(unit,-unit);
    for(const {o,mid,p,r,r2} of branches){
      const angle=Math.atan2(p.y-o.y,p.x-o.x),dx=-Math.sin(angle),dy=Math.cos(angle);
      const k=(r+r2)/2;
      c.fillStyle=r>.01?'#372f22':'#362f20';
      c.beginPath();
      c.moveTo(o.x-r*dx,o.y-r*dy);
      c.lineTo(mid.x-k*dx,mid.y-k*dy);
      c.lineTo(p.x-r2*dx,p.y-r2*dy);
      c.lineTo(p.x+r2*dx,p.y+r2*dy);
      c.lineTo(mid.x+k*dx,mid.y+k*dy);
      c.lineTo(o.x+r*dx,o.y+r*dy);
      c.closePath();c.fill();
      if(r>.003){
        c.beginPath();c.arc(o.x,o.y,r*.98,0,Math.PI*2);c.fill();
        c.strokeStyle=r>.01?'#75603e':'#6b613a';c.lineWidth=r*.43;
        c.beginPath();c.moveTo(o.x+r*dx*.65,o.y+r*dy*.65);
        c.lineTo(mid.x+k*dx*.68,mid.y+k*dy*.68);
        c.lineTo(p.x+r2*dx*.66,p.y+r2*dy*.66);c.stroke();
      }
    }
    c.restore();
    const im=c.getImageData(0,0,W,H), data=im.data;
    // Streaks of reflected light break up the silhouette of older bark.
    const grain=new Float32Array(W);
    for(let i=0;i<W;i++)grain[i]=random()-.5;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const j=(y*W+x)<<2;
      if(im.data[j+3]){
        const slope=grain[(x+Math.round(Math.sin(y*.095)+Math.sin(y*.19)*.57)+W)%W];
        const l=(.82+random()*.22+slope*.41)*(1.-.35*Math.abs(.89-y/H));
        data[j]*=l;data[j+1]*=l;data[j+2]*=l;
      }
    }
    const z=new Uint16Array(W*H),shade=new Uint8Array(W*H);
    for(const {p,R} of tufts){
      const u=W/2+p.x*unit,v=H-1-p.y*unit,t=R*unit;
      const n=t*t*(pine?.66:.34);
      for(let j=0;j<n;j++){
        const a=delta()*2,b=delta()*2;
        const d=a*a+b*b;
        if(d>1)continue;
        const x=(u+t*a)|0,y=(v+t*b*(pine?.4:1))|0;
        const depth=(350+p.z*unit+t*(Math.sqrt(1-d)+delta()*.6))|0;
        const tone=96+random()*141;
        const sx=1+(random()*(pine?2:3)|0);
        const sy=1+(random()*2|0);
        const tilt=random()>.5?1:-1;
        for(let j=-sy;j<=sy;j++){
          const w=sx-(j!==0?1:0),off=x+W*(y+j)+(j*tilt);
          for(let i=-w;i<=w;i++){
            const ix=i+off;
            if(depth>z[ix]){z[ix]=depth;shade[ix]=tone}
          }
        }
      }
    }
    const ramp=palettes[type].map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
    const shadow=new Int16Array(W), near=new Int16Array(W);
    for(let y=0;y<H;y++){
      for(let x=W-1;x>=0;x--){
        const i=y*W+x,depth=z[i];
        const occluder=(shadow[x-1]||0)-1;
        const close=(near[x-(y%2)]||0)-2;
        shadow[x]=Math.max(depth,occluder);
        near[x]=Math.max(depth,close);
        if(!depth)continue;
        let l=1.39+.0038*(depth-350)-y/H*1.15-x/W*.51;
        l+=Math.max(0,1-Math.max(0,occluder-depth)*.052)*1.94;
        l+=Math.max(0,1-Math.max(0,close-depth)*.14)*.79;
        l+=(shade[i]-160)*.011;
        l=Math.max(0,Math.min(4.99,l));
        const h=l|0,a=ramp[h],b=ramp[h+1],t=l-h;
        const j=i<<2;
        data[j]=a[0]+(b[0]-a[0])*t;
        data[j+1]=a[1]+(b[1]-a[1])*t;
        data[j+2]=a[2]+(b[2]-a[2])*t;
        data[j+3]=255;
      }
    }
    c.putImageData(im,0,0);
    return canvas;
  }
})();
