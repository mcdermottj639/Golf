// The embedded app asks its host for a fresh snapshot. No static records ship here.
(() => {
  'use strict';
  const host = () => window.todayClubComparison || window.parent.todayClubComparison;
  window.ClubData = Object.freeze({
    read(src) {
      try {
        const result = host()?.read(src);
        if (!result) return null;
        const {keys, prefs} = result;
        const initial = ['5W','3H'].every(k => keys.includes(k)) ? ['5W','3H'] : keys.slice(0, 2);
        const picks = Array.isArray(prefs?.clubs) ? prefs.clubs : initial;
        return {...result, prefs:{src:result.src, clubs:keys.filter(k => picks.includes(k))}};
      } catch { return null; }
    },
    save(prefs) {
      if (!Array.isArray(prefs?.clubs) || !prefs.clubs.every(k => typeof k === 'string')
          || !['all','latest'].includes(prefs.src)) return false;
      try {
        return host()?.save({src:prefs.src, clubs:[...new Set(prefs.clubs)]}) === true;
      } catch { return false; }
    }
  });
})();
