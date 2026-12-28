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
