const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply=(data,status=200)=>Response.json(data,{status,headers});
export function validBarcode(code){
  if(!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(code))return false;
  let sum=0;for(let i=code.length-2,j=0;i>=0;i--,j++)sum+=Number(code[i])*(j%2===0?3:1);
  return (10-sum%10)%10===Number(code.at(-1));
}
export function extractProduct(p){
  const n=p.nutriments||{};
  const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
  const k=numeric(n['energy-kcal_100g']);
  return {name:p.product_name_ru||p.product_name||'',brand:p.brands||'',quantity:p.quantity||'',unit:p.nutrition_data_per||'',k,p:numeric(n.proteins_100g),f:numeric(n.fat_100g),c:numeric(n.carbohydrates_100g)};
}
export default async function barcode(request){
  if(request.method!=='GET')return reply({error:'Method not allowed'},405);
  const code=new URL(request.url).searchParams.get('code')||'';
  if(!validBarcode(code))return reply({error:'Invalid barcode'},400);
  try{
    const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'?fields=product_name,product_name_ru,brands,quantity,nutriments,nutrition_data_per',{headers:{'User-Agent':'VikaAnyaHolidayMenu/1.1 (https://vika-anya-newyear-2027.netlify.app)'},signal:AbortSignal.timeout(8000)});
    if(res.status===404)return reply({found:false});
    if(!res.ok)return reply({error:'Database unavailable'},503);
    const data=await res.json();
    if(data.status!==1||!data.product)return reply({found:false});
    return reply({found:true,product:extractProduct(data.product)});
  }catch{return reply({error:'Database unavailable'},503)}
}
export const config={path:'/api/barcode'};
