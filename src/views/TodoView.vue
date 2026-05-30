<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useTodoStore } from '@/stores/todo.store'

const todoStore = useTodoStore()
const title = ref('')
const activeTab = ref<'all' | 'active' | 'done'>('all')
let stopRealtime: null | (() => void) = null

const filteredTodos = computed(() => {
  if (activeTab.value === 'active') return todoStore.activeTodos
  if (activeTab.value === 'done') return todoStore.doneTodos
  return todoStore.todos
})

onMounted(async () => {
  await todoStore.fetchTodos()
  stopRealtime = todoStore.startRealtime()
})

onBeforeUnmount(() => stopRealtime?.())

function onAdd() {
  if (!title.value.trim()) return
  todoStore.addTodo(title.value)
  title.value = ''
}
</script>

<template>
  <div class="todo-app">
    <h1>My Todos</h1>

    <!-- Add Todo -->
    <div class="add-form">
      <input
        v-model="title"
        placeholder="What needs to be done?"
        @keyup.enter="onAdd"
      />
      <button @click="onAdd">Add</button>
    </div>

    <!-- Tabs -->
    <div class="tabs">
      <button :class="{ active: activeTab === 'all' }" @click="activeTab = 'all'">
        All ({{ todoStore.todos.length }})
      </button>
      <button :class="{ active: activeTab === 'active' }" @click="activeTab = 'active'">
        Active ({{ todoStore.activeTodos.length }})
      </button>
      <button :class="{ active: activeTab === 'done' }" @click="activeTab = 'done'">
        Done ({{ todoStore.doneTodos.length }})
      </button>
    </div>

    <!-- Loading / Error -->
    <p v-if="todoStore.loading">Loading...</p>
    <p v-if="todoStore.error" class="error">{{ todoStore.error }}</p>

    <!-- Todo List -->
    <ul>
      <li v-for="todo in filteredTodos" :key="todo.id">
        <input
          type="checkbox"
          :checked="todo.is_done"
          @change="todoStore.toggleTodo(todo)"
        />
        <span :class="{ done: todo.is_done }">{{ todo.title }}</span>
        <button class="delete" @click="todoStore.deleteTodo(todo.id)">🗑️</button>
      </li>
      <li v-if="filteredTodos.length === 0" class="empty">
        No todos here!
      </li>
    </ul>
  </div>
</template>

<style scoped>
.todo-app {
  max-width: 500px;
  margin: 40px auto;
  font-family: sans-serif;
}
.add-form {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
input:not([type="checkbox"]) {
  flex: 1;
  padding: 8px;
  font-size: 1rem;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.tabs button {
  padding: 6px 16px;
  border: 1px solid #ccc;
  border-radius: 20px;
  background: white;
  cursor: pointer;
}
.tabs button.active {
  background: #4f46e5;
  color: white;
  border-color: #4f46e5;
}
ul {
  list-style: none;
  padding: 0;
}
li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}
.done {
  text-decoration: line-through;
  color: #aaa;
}
.delete {
  margin-left: auto;
}
.empty {
  color: #aaa;
  text-align: center;
  padding: 20px 0;
}
.error { color: red; }
</style>