/**
 * One address for accounts (2026-12-17). The map also opened on www.neyborhuud.com, where a login
 * is kept apart from app.neyborhuud.com: someone who joined on one looked logged out on the other.
 * Visitors are moved to app.* before anything draws. People already logged in on www stay, so
 * nobody is asked for their password again. Runs inline in <head>.
 */
export const APP_HOST_SCRIPT = `(function(){try{var l=location,h=l.hostname;if(h!=='www.neyborhuud.com'&&h!=='neyborhuud.com')return;if(!/^\\/(huud|post)(\\/|$)/.test(l.pathname))return;if(localStorage.getItem('neyborhuud_access_token'))return;l.replace('https://app.neyborhuud.com'+l.pathname+l.search+l.hash);}catch(e){}})();`;
