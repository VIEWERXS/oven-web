// GitHub Pages renders 404.html for clean dynamic paths; forward only valid share routes.
const m=location.pathname.match(/^\/(track|playlist|album)\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\/?$/i);
if(m)location.replace('/share/?kind='+encodeURIComponent(m[1].toLowerCase())+'&id='+encodeURIComponent(m[2].toLowerCase()));
