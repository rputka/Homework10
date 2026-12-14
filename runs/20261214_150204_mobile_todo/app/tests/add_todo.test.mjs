import { createTodo } from '../logic.js';

// Test: Adding a new todo creates an object with the correct text and isDone false
const todo = createTodo('Test todo');
console.assert(todo.text === 'Test todo', 'Todo text should match');
console.assert(todo.isDone === false, 'Todo should not be done by default');
console.assert(typeof todo.id === 'number', 'Todo should have an id');
