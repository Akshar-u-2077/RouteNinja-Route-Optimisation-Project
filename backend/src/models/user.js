import db from '../database/connection.js';

export async function getUserById(userId) {
  const result = await db('workspace.users').where({ id: userId }).first();
  return result;
}

export async function createUser(userData) {
  const [user] = await db('workspace.users').insert(userData).returning('*');
  return user;
}

export async function getUserByEmail(email) {
  const result = await db('workspace.users').where({ email }).first();
  return result;
}
