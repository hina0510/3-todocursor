import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import {
  getDatabase,
  onValue,
  push,
  ref,
  remove,
  set,
  update,
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBKY-RT8QplHGZXLTlf5Efyq9kp90Wfu2U",
  authDomain: "todo-cursor-c8bc1.firebaseapp.com",
  projectId: "todo-cursor-c8bc1",
  storageBucket: "todo-cursor-c8bc1.firebasestorage.app",
  messagingSenderId: "499060916936",
  appId: "1:499060916936:web:14acb02a41cf05b07ddbfd",
  databaseURL: "https://todo-cursor-c8bc1-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const todosRef = ref(database, "todos");

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const count = document.querySelector("#todo-count");
const emptyMessage = document.querySelector("#empty-message");
const clearCompletedButton = document.querySelector("#clear-completed");

let todos = [];

function renderTodos() {
  list.innerHTML = "";

  todos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = `todo-item${todo.completed ? " completed" : ""}`;
    item.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.className = "todo-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `${todo.text} 완료 상태 변경`);

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const actions = document.createElement("div");
    actions.className = "actions";

    const editButton = document.createElement("button");
    editButton.className = "icon-btn edit-btn";
    editButton.type = "button";
    editButton.textContent = "수정";

    const deleteButton = document.createElement("button");
    deleteButton.className = "icon-btn delete-btn";
    deleteButton.type = "button";
    deleteButton.textContent = "삭제";

    actions.append(editButton, deleteButton);
    item.append(checkbox, text, actions);
    list.append(item);
  });

  updateSummary();
}

function updateSummary() {
  const activeCount = todos.filter((todo) => !todo.completed).length;
  count.textContent = `${activeCount}개의 남은 할일`;
  emptyMessage.classList.toggle("hidden", todos.length > 0);
  clearCompletedButton.disabled = todos.every((todo) => !todo.completed);
}

function addTodo(text) {
  const newTodoRef = push(todosRef);

  return set(newTodoRef, {
    text,
    completed: false,
    createdAt: Date.now(),
  });
}

function deleteTodo(id) {
  return remove(ref(database, `todos/${id}`));
}

function toggleTodo(id) {
  const todo = todos.find((currentTodo) => currentTodo.id === id);
  if (!todo) {
    return Promise.resolve();
  }

  return update(ref(database, `todos/${id}`), {
    completed: !todo.completed,
  });
}

function updateTodo(id, newText) {
  return update(ref(database, `todos/${id}`), {
    text: newText,
  });
}

function startEditing(item, todo) {
  const text = item.querySelector(".todo-text");
  const actions = item.querySelector(".actions");
  const editInput = document.createElement("input");
  const saveButton = document.createElement("button");

  editInput.className = "edit-input";
  editInput.type = "text";
  editInput.value = todo.text;
  editInput.maxLength = 80;

  saveButton.className = "save-btn";
  saveButton.type = "button";
  saveButton.textContent = "저장";

  text.replaceWith(editInput);
  actions.replaceChildren(saveButton);
  editInput.focus();
  editInput.select();

  const saveEdit = () => {
    const newText = editInput.value.trim();
    if (!newText) {
      editInput.focus();
      return;
    }

    updateTodo(todo.id, newText);
  };

  saveButton.addEventListener("click", saveEdit);
  editInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      saveEdit();
    }

    if (event.key === "Escape") {
      renderTodos();
    }
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  addTodo(text);
  input.value = "";
  input.focus();
});

list.addEventListener("click", (event) => {
  const item = event.target.closest(".todo-item");
  if (!item) {
    return;
  }

  const todo = todos.find((currentTodo) => currentTodo.id === item.dataset.id);
  if (!todo) {
    return;
  }

  if (event.target.matches(".todo-checkbox")) {
    toggleTodo(todo.id);
  }

  if (event.target.matches(".edit-btn")) {
    startEditing(item, todo);
  }

  if (event.target.matches(".delete-btn")) {
    deleteTodo(todo.id);
  }
});

clearCompletedButton.addEventListener("click", async () => {
  const completedTodos = todos.filter((todo) => todo.completed);
  await Promise.all(completedTodos.map((todo) => deleteTodo(todo.id)));
});

onValue(todosRef, (snapshot) => {
  const data = snapshot.val() || {};

  todos = Object.entries(data)
    .map(([id, todo]) => ({
      id,
      text: todo.text,
      completed: Boolean(todo.completed),
      createdAt: todo.createdAt || 0,
    }))
    .sort((a, b) => a.createdAt - b.createdAt);

  renderTodos();
});
