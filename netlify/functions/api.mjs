import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
const teams=['Biro Protokol dan Aktiviti','Biro Keselamatan dan Tugas Khas','Biro Multimedia dan Siaraya','Biro Peralatan dan Teknikal','Biro Makanan','Biro Hadiah dan Cenderahati','Majlis Tertinggi'];
const spots=[[2,2],[8,2],[2,7],[8,7]];
const destinations=[[9,1],[1,8],[9,8],[1,1]];
const walls=new Set(['4,0','4,1','4,2','4,4','4,5','4,6','4,8','6,1','6,2','6,3','6,5','6,6','6,7','6,8']);
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const response=(status,obj)=>({statusCode:status,headers:{'content-type':'application/json','cache-control':'no-store'},body:JSON.stringify(obj)});
const parse=e=>{try{return JSON.parse(e.body||'{}')}catch{return {}}};
const db=()=>createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const admin=e=>{const token=(e.headers.authorization||'').replace(/^Bearer /,'');return !!process.env.ADMIN_PASSWORD&&token===process.env.ADMIN_PASSWORD};
const board=async(s,room)=>{const {data,error}=await s.from('rush_players').select('id,nickname,team,score,deliveries,x,y,carrying').eq('room_id',room);if(error)throw error;return {players:data||[],teams:teams.map(name=>({name,score:(data||[]).filter(p=>p.team===name).reduce((a,p)=>a+p.score,0),deliveries:(data||[]).filter(p=>p.team===name).reduce((a,p)=>a+p.deliveries,0),members:(data||[]).filter(p=>p.team===name).length})).sort((a,b)=>b.score-a.score)}};
export const handler=async e=>{try{
 const s=db(), b=parse(e),action=b.action||'state',room=String(b.room||'').toUpperCase().trim();
 if(action==='create') {if(!admin(e))return response(403,{error:'Admin only'});let id=crypto.randomBytes(3).toString('hex').toUpperCase();let {error}=await s.from('rush_rooms').insert({id});if(error)throw error;return response(200,{room:id});}
 if(!/^[A-F0-9]{6}$/.test(room))return response(400,{error:'Invalid room code'});
 const {data:r,error:re}=await s.from('rush_rooms').select('*').eq('id',room).single();if(re||!r)return response(404,{error:'Room not found'});
 if(action==='join'){
 if(r.status!=='lobby')return response(409,{error:'Game already started'});
 const name=String(b.nickname||'').trim().slice(0,24),team=String(b.team||'');if(name.length<2||!teams.includes(team))return response(400,{error:'Enter a nickname and choose a team'});
 const token=crypto.randomBytes(24).toString('hex');const {data,error}=await s.from('rush_players').insert({room_id:room,nickname:name,team,token_hash:hash(token)}).select('id').single();if(error)throw error;return response(200,{id:data.id,token});}
 if(action==='control'){
 if(!admin(e))return response(403,{error:'Admin only'});
 const command=b.command;let patch={};if(command==='start'){patch={status:'playing',started_at:new Date().toISOString(),ends_at:new Date(Date.now()+120000).toISOString()}}else if(command==='finish'){patch={status:'finished'}}else if(command==='reset'){const {error}=await s.from('rush_players').delete().eq('room_id',room);if(error)throw error;patch={status:'lobby',started_at:null,ends_at:null}}else return response(400,{error:'Invalid control'});
 const {error}=await s.from('rush_rooms').update(patch).eq('id',room);if(error)throw error;return response(200,{ok:true});}
 if(action==='move'){
 const id=String(b.id||''),token=String(b.token||'');if(!id||!token)return response(401,{error:'Missing player token'});
 const {data:p}=await s.from('rush_players').select('*').eq('id',id).eq('room_id',room).single();if(!p||hash(token)!==p.token_hash)return response(403,{error:'Invalid player'});
 if(r.status!=='playing'||new Date(r.ends_at).getTime()<=Date.now())return response(409,{error:'Round not active'});
 const dx=Number(b.dx),dy=Number(b.dy);if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return response(400,{error:'Invalid movement'});
 const x=p.x+dx,y=p.y+dy;if(x<0||x>10||y<0||y>9||walls.has(`${x},${y}`))return response(200,{blocked:true});
 let carrying=p.carrying,score=p.score,deliveries=p.deliveries;
 if(!carrying&&spots.some(([a,c])=>a===x&&c===y))carrying=true;
 else if(carrying&&destinations.some(([a,c])=>a===x&&c===y)){carrying=false;score+=100;deliveries+=1}
 const {error}=await s.from('rush_players').update({x,y,carrying,score,deliveries,updated_at:new Date().toISOString()}).eq('id',id).eq('room_id',room);if(error)throw error;return response(200,{x,y,carrying,score,deliveries});}
 const data=await board(s,room);return response(200,{room:r.id,status:r.status,ends_at:r.ends_at, ...data});
}catch(err){
  console.error('TOURIST RUSH API ERROR:', err);
  return response(500,{
    error:'Server error',
    detail:process.env.NODE_ENV==='development'
      ? String(err)
      : undefined
  });
}
}
