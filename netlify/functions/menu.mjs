import { getStore } from '@netlify/blobs';
import { handleMenu } from '../../lib/menu-handler.mjs';

export default async function menu(request) {
  try {
    return await handleMenu(request, () => getStore('holiday-menus'));
  } catch (error) {
    console.error('Menu store unavailable:', error?.name);
    return Response.json({error:'Storage unavailable'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
export const config = { path: '/api/menu/:room' };
