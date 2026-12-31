/* The newest page wins. The internet is asked first, and the saved copy is used when the connection
   is missing or slow, or when the server is still handing out an older page than the one saved here.
   Only ever touches caches named spacelasers-*: other games share this github.io origin. */
var VER='2026.12.31-e',C='spacelasers-app',PAGE='index.html',F=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'],WAIT=2500;
function verOf(t){var m=/var VERSION='([^']+)'/.exec(t);return m?m[1]:'';}
function page(t){return new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}});}
function savedPage(){return caches.open(C).then(function(c){return c.match(PAGE);}).then(function(m){return m?m.text():'';});}
/* keep t unless what is saved is newer; gives back whichever is newest */
function keep(t){return savedPage().then(function(s){if(!verOf(t)||s&&verOf(s)>=verOf(t))return s||t;return caches.open(C).then(function(c){return c.put(PAGE,page(t));}).then(function(){return t;},function(){return t;});});}
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok||r.redirected)throw 0;return r.text();});}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(C).then(function(c){return c.addAll(F.map(function(u){return new Request(u,{cache:'reload'});}));}).then(function(){return get(PAGE+'?v='+VER);}).then(keep));
  self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf('spacelasers-')===0&&x!==C;}).map(function(x){return caches.delete(x);}));}));self.clients.claim();});
self.addEventListener('fetch',function(e){
  var req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
  if(req.mode==='navigate'){
    var net=get(PAGE+u.search).then(keep);e.waitUntil(net.catch(function(){}));
    e.respondWith(savedPage().then(function(s){
      if(!s)return net.then(page,function(){return fetch(req);});
      var slow=new Promise(function(done){setTimeout(function(){savedPage().then(done);},WAIT);});
      return Promise.race([net.catch(function(){return s;}),slow]).then(page);
    }));return;
  }
  if(u.search||u.pathname.endsWith(PAGE))return;
  e.respondWith(caches.open(C).then(function(c){return c.match(req);}).then(function(m){return m||fetch(req);}));
});
