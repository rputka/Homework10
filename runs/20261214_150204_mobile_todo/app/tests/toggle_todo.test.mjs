import { toggleTodo } from '../logic.js';

// Test: Toggling a todo switches the isDone property
const todo = { id: 1, text: 'Test todo', isDone: false };
const toggledTodo = toggleTodo(todo);
console.assert(toggledTodo.isDone === true, 'Todo should be marked as done');

// Test: Toggling a done todo marks it as not done
const doneTodo = { id: 2, text: 'Test todo', isDone: true };
const untoggledTodo = toggleTodo(doneTodo);
console.assert(untoggledTodo.isDone === false, 'Todo should be marked as not done');
