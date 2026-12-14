export const createTodo = (text) => {
  return {
    id: Date.now(),
    text,
    isDone: false,
  };
};

export const toggleTodo = (todo) => {
  return {
    ...todo,
    isDone: !todo.isDone,
  };
};

export const deleteTodo = (todos, id) => {
  return todos.filter(todo => todo.id !== id);
};
