const HEADERS = {'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'};
const json = (data,status=200) => Response.json(data,{status,headers:HEADERS});
const valid = s => s && typeof s === 'object'
  && Array.isArray(s.recipes) && s.recipes.length <= 500
  && (s.catalog === undefined || Array.isArray(s.catalog) && s.catalog.length <= 2000
      && s.catalog.every(p=>p && typeof p.id==='string' && /^[a-z0-9]+$/.test(p.id) && typeof p.name==='string'
        && ['alias','brand','code','quantity','group'].every(k=>p[k]===undefined||typeof p[k]==='string')
        && ['k','p','f','c'].every(k=>p[k]===''||Number.isFinite(p[k])&&p[k]>=0)))
  && Array.isArray(s.tasks) && s.tasks.length <= 1000
  && s.checked && typeof s.checked === 'object' && !Array.isArray(s.checked)
  && Number.isFinite(s.people) && s.people > 0
  && Number.isFinite(s.days) && s.days > 0
  && s.recipes.every(r=>r && typeof r.id==='string' && typeof r.name==='string'
      && Array.isArray(r.ings) && (r.yield==='' || Number.isFinite(r.yield) && r.yield>0)
      && ['people','days','portion'].every(k=>Number.isFinite(r[k])&&r[k]>0));
export async function handleMenu(request, getStore) {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/api\/menu\/([a-f0-9]{32})\/?$/);
  if (!match) return json({error:'Not found'},404);
  if (!['GET','PUT'].includes(request.method)) return json({error:'Method not allowed'},405);
  const key = 'menus/' + match[1] + '.json';
  const store = getStore();
  if (request.method === 'GET') {
    const entry = await store.getWithMetadata(key,{type:'json',consistency:'strong'});
    return entry ? json({rev:entry.etag,state:entry.data}) : json({error:'Not found'},404);
  }
  if (Number(request.headers.get('content-length')) > 1000000) return json({error:'Too large'},413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 1000000) return json({error:'Too large'},413);
  let payload;
  try { payload=JSON.parse(raw); } catch { return json({error:'Invalid JSON'},400); }
  const {rev,state}=payload||{};
  if (!(rev===null || (typeof rev==='string' && rev.length>0 && rev.length<512)) || !valid(state)) return json({error:'Invalid menu'},400);
  const result = await store.setJSON(key,state,rev===null?{onlyIfNew:true}:{onlyIfMatch:rev});
  return result.modified ? json({rev:result.etag}) : json({error:'Conflict'},409);
}
