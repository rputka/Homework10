import { deleteTodo } from '../logic.js';

// Test: Deleting a todo removes it from the list
const todos = [
  { id: 1, text: 'Todo 1', isDone: false },
  { id: 2, text: 'Todo 2', isDone: false }
];
const filteredTodos = deleteTodo(todos, 1);
console.assert(filteredTodos.length === 1, 'Todo should be removed');
console.assert(filteredTodos[0].id === 2, 'Remaining todo should be the correct one');
