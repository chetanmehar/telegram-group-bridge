// Notification rules shared by the web API (TypeScript imports this file) and the Koyeb worker.
// In-app notifications are MongoDB rows; Telegram copies are optional queue jobs that never block in-app delivery.
import { ObjectId } from 'mongodb';
import { Temporal } from '@js-temporal/polyfill';
import { botEligible } from './broadcast-core.mjs';

export const NOTIFICATION_TYPES = ['General','Important','Maintenance','Feature','Subscription','Payment','Referral','Forwarding','Account','Support','Custom'];
export const PRIORITIES = ['Low','Normal','High','Urgent'];
export const AUDIENCES = ['All Eligible Users','Selected Users','Active Users','Inactive Users','Free Plan Users','Basic Plan Users','Pro Plan Users','Premium Plan Users','New Users','Expired Subscription Users'];
export const REPEATS = ['None','Daily','Weekly','Monthly'];
export const AUTO_EVENTS = {
 welcome:{label:'Welcome to YONIC FORWARD PRO',type:'General',title:'Welcome to YONIC FORWARD PRO',message:'Hi {{name}}, your account is ready. Connect an account and add groups to start forwarding.'},
 subscription_activated:{label:'Subscription Activated',type:'Subscription',title:'Subscription activated',message:'Your {{plan}} plan is active until {{ends_at}}.'},
 subscription_expiring:{label:'Subscription Expiring Soon',type:'Subscription',title:'Subscription expiring soon',message:'Your {{plan}} plan expires on {{ends_at}}. Renew to keep your limits.'},
 subscription_expired:{label:'Subscription Expired',type:'Subscription',title:'Subscription expired',message:'Your {{plan}} plan has expired. You are now on the Free plan.'},
 payment_success:{label:'Payment Successful',type:'Payment',title:'Payment successful',message:'Your payment of {{amount}} was verified and added to your wallet.'},
 payment_failed:{label:'Payment Failed',type:'Payment',title:'Payment failed',message:'Your payment of {{amount}} could not be verified: {{reason}}.'},
 referral_reward:{label:'Referral Reward Received',type:'Referral',title:'Referral reward received',message:'A referral reward of {{amount}} was credited to your wallet.'},
 forwarding_started:{label:'Forwarding Task Started',type:'Forwarding',title:'Forwarding task started',message:'Task "{{task}}" started sending.'},
 forwarding_completed:{label:'Forwarding Task Completed',type:'Forwarding',title:'Forwarding task completed',message:'Task "{{task}}" finished. Only Telegram-acknowledged messages are counted.'},
 forwarding_failed:{label:'Forwarding Task Failed',type:'Forwarding',title:'Forwarding task failed',message:'Task "{{task}}" stopped with failed messages. Open Forwarding to review.'},
 account_disconnected:{label:'Account Disconnected',type:'Account',title:'Telegram account disconnected',message:'Account {{account}} was disconnected ({{reason}}). Reconnect it to keep forwarding.'},
 maintenance_started:{label:'Maintenance Started',type:'Maintenance',title:'Maintenance started',message:'{{message}}'},
 maintenance_completed:{label:'Maintenance Completed',type:'Maintenance',title:'Maintenance completed',message:'Maintenance is over. All features are available again.'},
 support_reply:{label:'Support Ticket Reply',type:'Support',title:'Support replied to your ticket',message:'{{message}}'},
};
export const AUTO_EVENT_KEYS = Object.keys(AUTO_EVENTS);
export const DEFAULT_SETTINGS = {
 enabled:true, automatic:true, telegramForAuto:false, announcementsTelegram:true, allowUserPreferences:true,
 defaultPriority:'Normal', expiryDays:30, expiringSoonDays:3, maxScheduled:50, maxRecurring:10,
 types:Object.fromEntries(NOTIFICATION_TYPES.map(t=>[t,true])), events:Object.fromEntries(AUTO_EVENT_KEYS.map(e=>[e,true])),
};
export function mergeSettings(v){const s=v??{};return{...DEFAULT_SETTINGS,...s,types:{...DEFAULT_SETTINGS.types,...(s.types??{})},events:{...DEFAULT_SETTINGS.events,...(s.events??{})}};}
export async function loadNotificationSettings(db,session){const d=await db.collection('notification_settings').findOne({key:'global'},session?{session}:{});return mergeSettings(d?.values);}
export function render(text,vars={}){return String(text).replace(/\{\{\s*([a-z_]+)\s*\}\}/g,(_,k)=>vars[k]===undefined||vars[k]===null?'':String(vars[k]));}
/** Mongo filter for an audience. Banned users never receive notifications. */
export function audienceFilter(n,now=new Date(),expiredIds=[]){
 const extra={},week=new Date(now.getTime()-7*86400000);
 switch(n.audience){
  case 'Selected Users':extra.telegram_id={$in:[...new Set((n.selected_ids??[]).map(Number))]};break;
  case 'Active Users':extra.account_status='active';extra.last_active={$gte:week};break;
  case 'Inactive Users':extra.$or=[{account_status:'inactive'},{last_active:{$lt:week}},{last_active:null}];break;
  case 'Free Plan Users':extra.subscription_id='free';break;
  case 'Basic Plan Users':extra.subscription_id='basic';break;
  case 'Pro Plan Users':extra.subscription_id='pro';break;
  case 'Premium Plan Users':extra.subscription_id={$in:['premium','ultra']};break;
  case 'New Users':extra.registration_date={$gte:week};break;
  case 'Expired Subscription Users':extra.telegram_id={$in:expiredIds.map(Number)};break;
 }
 return{$and:[{telegram_id:{$gt:0},account_status:{$ne:'banned'}},extra]};
}
export function prefsAllow(user,type,channel,settings){
 if(!settings.allowUserPreferences)return true;
 const p=user?.notification_prefs??{};
 if(channel==='telegram'&&p.telegram===false)return false;
 if(p.types&&p.types[type]===false&&type!=='Important'&&type!=='Maintenance')return false;
 return true;
}
export function telegramAllowed(user,type,settings){return botEligible(user)&&prefsAllow(user,type,'telegram',settings);}
export function nextRun(iso,timezone,repeat,now){
 if(repeat==='None')return null;
 let d=Temporal.Instant.from(iso).toZonedDateTimeISO(timezone);const bound=Temporal.Instant.fromEpochMilliseconds(now);
 do{d=repeat==='Monthly'?d.add({months:1}):d.add({days:repeat==='Weekly'?7:1});}while(Temporal.Instant.compare(d.toInstant(),bound)<=0);
 return d.toInstant().toString();
}
export function toInstant(local,timezone){return Temporal.PlainDateTime.from(local).toZonedDateTime(timezone,{disambiguation:'reject'}).toInstant().toString();}
export function telegramText(r){return [r.title,r.message,r.description].filter(Boolean).join('\n\n').slice(0,4096);}

/**
 * Creates one automatic in-app notification after a real event. `key` identifies the event occurrence;
 * the unique dedupe_key index makes repeats a no-op. Never throws for disabled/duplicate cases.
 */
export async function autoNotify(db,{event,userId,vars={},key,now=new Date()}){
 const def=AUTO_EVENTS[event];if(!def||!key)return{skipped:'unknown'};
 const s=await loadNotificationSettings(db);
 if(!s.enabled||!s.automatic||s.events[event]===false||s.types[def.type]===false)return{skipped:'disabled'};
 const user=await db.collection('users').findOne({telegram_id:Number(userId)});
 if(!user||user.account_status==='banned')return{skipped:'user'};
 if(!prefsAllow(user,def.type,'inapp',s))return{skipped:'preferences'};
 const tpl=await db.collection('notification_templates').findOne({event});
 if(tpl&&tpl.active===false)return{skipped:'template'};
 const all={name:user.first_name??user.username??'',...vars};
 const id=new ObjectId(),tg=s.telegramForAuto&&telegramAllowed(user,def.type,s);
 const row={_id:id,notification_id:null,occurrence:0,dedupe_key:`auto:${event}:${key}`,user_id:user.telegram_id,source:'auto',event,
  title:render(tpl?.title??def.title,all).slice(0,120),message:render(tpl?.message??def.message,all).slice(0,4096),description:'',notification_type:def.type,priority:s.defaultPriority,
  media_reference:null,button_data:null,status:'delivered',is_read:false,read_at:null,deleted:false,scheduled_at:null,
  expires_at:new Date(now.getTime()+s.expiryDays*86400000),telegram_status:tg?'pending':'not_requested',created_at:now,updated_at:now};
 try{await db.collection('notification_recipients').insertOne(row);}catch(e){if(e?.code===11000)return{skipped:'duplicate'};throw e;}
 if(tg)await db.collection('notification_queue').insertOne({recipient_id:String(id),notification_id:null,user_id:user.telegram_id,status:'pending',attempts:0,next_attempt_at:now,created_at:now,updated_at:now}).catch(e=>{if(e?.code!==11000)throw e;});
 await db.collection('notification_logs').insertOne({event:'auto_created',auto_event:event,recipient_id:String(id),user_id:user.telegram_id,created_at:now});
 return{created:String(id)};
}
/** Never lets a notification problem break the business action that triggered it. */
export async function safeAutoNotify(db,args){try{return await autoNotify(db,args);}catch(e){await db.collection('system_logs').insertOne({level:'error',source:'notifications',message:'auto_notification_failed',meta:{event:args?.event},createdAt:new Date()}).catch(()=>{});return{skipped:'error'};}}

/** System-wide automatic notification (maintenance) for all eligible users, delivered by the worker queue at `runAt`. */
export async function queueSystemNotification(db,{event,key,vars={},runAt=new Date(),now=new Date()}){
 const def=AUTO_EVENTS[event];const s=await loadNotificationSettings(db);
 if(!def||!s.enabled||!s.automatic||s.events[event]===false||s.types[def.type]===false)return{skipped:'disabled'};
 const tpl=await db.collection('notification_templates').findOne({event});if(tpl&&tpl.active===false)return{skipped:'template'};
 const doc={_id:new ObjectId(),dedupe_key:`system:${event}:${key}`,source:'auto',event,title:render(tpl?.title??def.title,vars).slice(0,120),message:render(tpl?.message??def.message,vars).slice(0,4096)||def.label,description:'',
  notification_type:def.type,priority:'High',media_reference:null,button_data:null,audience:'All Eligible Users',selected_ids:[],channel:s.announcementsTelegram?'Both':'In-App',
  timezone:'UTC',repeat:'None',scheduled_at:runAt,next_run_at:runAt,expires_at:new Date(runAt.getTime()+s.expiryDays*86400000),status:'Scheduled',occurrence:1,cursor:0,revision:1,owner_id:null,created_at:now,updated_at:now};
 try{await db.collection('notifications').insertOne(doc);}catch(e){if(e?.code===11000)return{skipped:'duplicate'};throw e;}
 return{created:String(doc._id)};
}
/** Users whose latest subscription ended (expired) and who have no active one. */
export async function expiredSubscriptionIds(db){const ids=await db.collection('subscriptions').distinct('telegramId',{status:'expired'});if(!ids.length)return[];const active=new Set(await db.collection('subscriptions').distinct('telegramId',{status:'active',telegramId:{$in:ids}}));return ids.filter(i=>!active.has(i)).slice(0,100000);}
