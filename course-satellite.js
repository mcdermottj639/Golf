// External Google Maps URLs, using only the public course route. No player data or API key.
window.CaddieSatellite=function(path){
  if(!path || path.length<2 || !path.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return '';
  const bounds=i=>{
    const values=path.map(p=>p[i]),lo=Math.min(...values),hi=Math.max(...values);
    return [(lo+hi)/2,hi-lo];
  };
  const [lat,height]=bounds(0),[lon,width]=bounds(1),cos=Math.cos(lat*Math.PI/180);
  // Fit the longer side within 253 CSS pixels on a narrow phone.
  const span=111320*Math.max(height,width*cos);
  const zoom=Math.max(1,Math.min(18,Math.floor(Math.log2(156543.03*cos*253/span))));
  const link=(center,z,label)=>'<a href="https://www.google.com/maps/@?api=1&amp;map_action=map&amp;center='+
    center.map(v=>v.toFixed(7)).join('%2C')+'&amp;zoom='+z+'&amp;basemap=satellite" target="_blank" rel="noopener noreferrer" aria-label="Open '+label+' in Google Maps satellite view">'+label+'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12L12 4M4 4h8v8"/></svg></a>';
  return '<div class="swSatellite"><span>Satellite</span>'+link([lat,lon],zoom,'Full hole')+link(path.at(-1),19,'Green')+'</div>';
};

// Local, north-up April 2025 NAIP overview. Bind all three world corners to
// the same projection as the markers so the surrounding course stays aligned.
window.CaddieGrounds=function(to,base){
  const [x,y]=to([26.4242089,-81.8090009]),[e,f]=to([26.4242089,-81.7710003]),[u,v]=to([26.3937929,-81.8090009]);
  const m=[(e-x)/2112,(f-y)/2112,(u-x)/1876,(v-y)/1876,x,y];
  return '<image href="'+base+'sw/grounds.webp" width="2112" height="1876" transform="matrix('+m.join(' ')+')" pointer-events="none"/>';
};
