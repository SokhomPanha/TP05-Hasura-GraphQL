import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apolloClient } from '@/apollo/client'
import { GET_TODOS, ADD_TODO, TOGGLE_TODO, DELETE_TODO, TODOS_SUB } from '@/graphql/todos'

export type Todo = {
  id: string
  title: string
  is_done: boolean
  created_at: string
}

export const useTodoStore = defineStore('todo', () => {
  const todos = ref<Todo[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // --- Filtering ---
  const activeTodos = computed(() => todos.value.filter(t => !t.is_done))
  const doneTodos = computed(() => todos.value.filter(t => t.is_done))

  async function fetchTodos() {
    loading.value = true
    error.value = null
    try {
      const { data } = await apolloClient.query<{ todos: Todo[] }>({
        query: GET_TODOS,
        fetchPolicy: 'network-only',
      })
      todos.value = data.todos
    } catch (e: any) {
      error.value = e.message ?? 'Failed to load todos'
    } finally {
      loading.value = false
    }
  }

  async function addTodo(title: string) {
    const clean = title.trim()
    if (!clean) return
    // Optimistic UI: add immediately to local state
    const tempTodo: Todo = {
      id: crypto.randomUUID(),
      title: clean,
      is_done: false,
      created_at: new Date().toISOString(),
    }
    todos.value = [tempTodo, ...todos.value]

    try {
      await apolloClient.mutate({
        mutation: ADD_TODO,
        variables: { title: clean },
      })
      await fetchTodos() // sync with real data
    } catch (e) {
      // rollback on error
      todos.value = todos.value.filter(t => t.id !== tempTodo.id)
    }
  }

  async function toggleTodo(todo: Todo) {
    // Optimistic UI: toggle immediately
    todos.value = todos.value.map(t =>
      t.id === todo.id ? { ...t, is_done: !t.is_done } : t
    )
    try {
      await apolloClient.mutate({
        mutation: TOGGLE_TODO,
        variables: { id: todo.id, done: !todo.is_done },
      })
    } catch (e) {
      // rollback on error
      todos.value = todos.value.map(t =>
        t.id === todo.id ? { ...t, is_done: todo.is_done } : t
      )
    }
  }

  async function deleteTodo(id: string) {
    // Optimistic UI: remove immediately
    const backup = todos.value
    todos.value = todos.value.filter(t => t.id !== id)
    try {
      await apolloClient.mutate({
        mutation: DELETE_TODO,
        variables: { id },
      })
    } catch (e) {
      // rollback on error
      todos.value = backup
    }
  }

  function startRealtime() {
    const obs = apolloClient.subscribe<{ todos: Todo[] }>({
      query: TODOS_SUB,
    })
    const sub = obs.subscribe({
      next: ({ data }) => {
        if (data?.todos) todos.value = data.todos
      },
      error: (e) => {
        console.error('Subscription error', e)
      },
    })
    return () => sub.unsubscribe()
  }

  return {
    todos,
    activeTodos,
    doneTodos,
    loading,
    error,
    fetchTodos,
    addTodo,
    toggleTodo,
    deleteTodo,
    startRealtime,
  }
})