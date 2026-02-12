const todoRepo = require('../repositories/todo.repository');

function addOverdueFlag(todo) {
  const today = new Date().toISOString().split('T')[0];
  return {
    ...todo,
    dueDate: todo.dueDate || null,
    isOverdue: !!(todo.dueDate && todo.dueDate < today && !todo.completed),
  };
}

async function verifyOwnership(todoId, userId) {
  const existing = await todoRepo.findOwnerById(todoId);
  if (!existing) return { error: 'NOT_FOUND' };
  if (existing.user_id !== userId) return { error: 'FORBIDDEN' };
  return { existing };
}

async function getAll(userId) {
  const todos = await todoRepo.findAllByUserId(userId);
  return todos.map(addOverdueFlag);
}

async function create(userId, title, description, dueDate) {
  const todo = await todoRepo.create(userId, title.trim(), description, dueDate);
  return addOverdueFlag(todo);
}

async function update(todoId, userId, fields) {
  const ownership = await verifyOwnership(todoId, userId);
  if (ownership.error) return ownership;

  if (fields.title !== undefined) fields.title = fields.title.trim();

  const hasFields = ['title', 'description', 'dueDate'].some((k) => fields[k] !== undefined);
  if (!hasFields) return { error: 'NO_FIELDS' };

  const todo = await todoRepo.update(todoId, fields);
  return { todo: addOverdueFlag(todo) };
}

async function toggleComplete(todoId, userId) {
  const ownership = await verifyOwnership(todoId, userId);
  if (ownership.error) return ownership;

  const newCompleted = !ownership.existing.completed;
  const todo = await todoRepo.toggleCompleted(todoId, newCompleted);
  return { todo: addOverdueFlag(todo) };
}

async function remove(todoId, userId) {
  const ownership = await verifyOwnership(todoId, userId);
  if (ownership.error) return ownership;

  await todoRepo.deleteById(todoId);
  return {};
}

module.exports = { getAll, create, update, toggleComplete, remove };
