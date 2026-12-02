import { Api, utils } from 'teleproto';
import bigInt from 'big-integer';
import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { authorizedAccount, leaseAccount, releaseAccount, openAccount, failAccount, authFailure } from './account-runtime.mjs';
export function messageRandomId(taskId, chatId, messageId) {
  return bigInt(createHash('sha256').update(`${taskId}:${chatId}:${messageId}`).digest().readBigInt64BE().toString());
}
export async function taskAccount(db, task, workerId) {
  if (!task.accountIds?.length) return null; // Explicit Bot API tasks remain separate.
  if (task.accountIds.length !== 1 || !ObjectId.isValid(task.accountIds[0])) throw new Error('Select exactly one authorized Telegram account');
  const id = task.accountIds[0], lease = `${workerId}:task:${task._id}`;
  const account = await leaseAccount(db, id, lease, 300000);
  if (!account) { const error = new Error('Account is busy or waiting for Telegram'); error.accountBusy = true; throw error; }
  if (!authorizedAccount(account, task.ownerTelegramId)) { await releaseAccount(db, id, lease); throw new Error('Account is disabled, disconnected, stale or unauthorized'); }
  try { const client = await openAccount(account); return { id, lease, account, client, async close() { await client.disconnect().catch(() => {}); await releaseAccount(db, id, lease); } }; }
  catch (e) { await failAccount(db, account, e); await releaseAccount(db, id, lease); throw e; }
}
async function peer(client, db, task, chatId, source) {
  const group = await db.collection('groups').findOne({ user_id: task.ownerTelegramId, telegram_chat_id: chatId });
  if (!group) throw new Error('Group access unavailable');
  let entity;
  try { entity = await client.getEntity(group.username ? `@${group.username.replace(/^@/, '')}` : bigInt(chatId)); }
  catch (error) { if (error.seconds || authFailure(error)) throw error; await client.getDialogs({ limit: 200 }); entity = await client.getEntity(bigInt(chatId)); }
  if (utils.getPeerId(entity).toString() !== chatId || (source && entity.noforwards)) throw new Error('Telegram chat identity or protected-content access denied');
  if (entity.className === 'Channel') {
    const { participant } = await client.getParticipant(entity, 'me');
    if (!['ChannelParticipantCreator', 'ChannelParticipantAdmin'].includes(participant.className)) throw new Error('Connected account must administer this chat');
    if (!source && entity.broadcast && participant.className !== 'ChannelParticipantCreator' && !participant.adminRights?.postMessages) throw new Error('Account cannot post in this channel');
  } else if (entity.className === 'Chat') {
    const full = await client.invoke(new Api.messages.GetFullChat({ chatId: entity.id }));
    const member = full.fullChat.participants?.participants?.find(p => Number(p.userId) === Number(client._yfpIdentity?.id));
    if (!member || !['ChatParticipantCreator', 'ChatParticipantAdmin'].includes(member.className)) throw new Error('Connected account must administer this group');
  } else throw new Error('Only verified groups and channels are permitted');
  return client.getInputEntity(entity);
}
// The client is checked immediately before sending; no browser identity is trusted.
export async function sendAccountMessage(db, context, task, chatId, messageId) {
  const col = db.collection('telegram_accounts');
  const account = await col.findOne({ _id: new ObjectId(context.id), lease_owner: context.lease, lease_until: { $gt: new Date() } });
  if (!authorizedAccount(account, task.ownerTelegramId)) throw new Error('Account access changed or session check is stale');
  const user = await db.collection('users').findOne({ telegram_id: task.ownerTelegramId, account_status: 'active' });
  if (!user) throw new Error('User account is not active');
  const me = await context.client.getMe(); context.client._yfpIdentity = me;
  if (Number(me.id) !== account.telegram_user_id) throw new Error('AUTH_KEY_INVALID');
  const fromPeer = await peer(context.client, db, task, task.sourceChatId, true), toPeer = await peer(context.client, db, task, chatId, false);
  const today = new Date().toISOString().slice(0, 10);
  // Cap zero means sending is not authorized. Counters reserve attempts, not imaginary deliveries.
  if (account.usage_date !== today) await col.updateOne({ _id: account._id, lease_owner: context.lease }, { $set: { usage_date: today, daily_used: 0 } });
  const cap = Number(account.daily_limit ?? 0);
  const reserved = await col.updateOne({ _id: account._id, lease_owner: context.lease, enabled: true, forwarding_enabled: true, connection_status: 'connected', daily_used: { $lt: cap } }, { $inc: { daily_used: 1 }, $set: { lease_until: new Date(Date.now() + 300000) } });
  if (!reserved.matchedCount) throw new Error('Account daily limit reached or access changed');
  const expired = user.subscription_expires_at && new Date(user.subscription_expires_at).getTime() <= Date.now();
  const plan = await db.collection('plans').findOne({ code: expired ? 'free' : user.subscription_id, active: true });
  const userCap = Math.min(Number(user.forwarding_limits?.daily ?? Infinity), Number(plan?.limits?.dailyMessages ?? 0));
  const userReserve = await db.collection('users').updateOne({ _id: user._id, account_status: 'active', $expr: { $lt: [{ $cond: [{ $eq: ['$forwarding_usage_date', today] }, { $ifNull: ['$forwarding_attempts', 0] }, 0] }, userCap] } }, [{ $set: { forwarding_usage_date: today, forwarding_attempts: { $add: [{ $cond: [{ $eq: ['$forwarding_usage_date', today] }, { $ifNull: ['$forwarding_attempts', 0] }, 0] }, 1] } } }]);
  if (!userReserve.matchedCount) throw new Error('User forwarding limit reached');
  const freshTask = await db.collection('forwarding_tasks').findOne({ _id: task._id, status: 'running' });
  const freshAccount = await col.findOne({ _id: account._id, lease_owner: context.lease, enabled: true, forwarding_enabled: true, connection_status: 'connected' });
  if (!freshTask || !authorizedAccount(freshAccount, task.ownerTelegramId)) throw new Error('Task or account access changed');
  await context.client.invoke(new Api.messages.ForwardMessages({ fromPeer, toPeer, id: [messageId], randomId: [messageRandomId(String(task._id), chatId, messageId)], dropAuthor: Boolean(task.asCopy) }));
  await col.updateOne({ _id: account._id }, { $inc: { forwarded: 1 }, $set: { last_active_at: new Date(), last_checked_at: new Date(), updated_at: new Date() } });
  return { ok: true, interval: Math.max(1000, account.min_interval_ms ?? 3000) };
}
