import React, { useCallback, useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import LeftNav from '@/components/RightNav'
import { Button, Card, CardBody, CardHeader, Chip, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, Select, SelectItem, Tab, Tabs } from '@heroui/react'
import { useAuth } from '@/context/AuthContext'
import { useRequest } from '@/hooks/useRequest'

type Todo = { id: string; title: string; dueAt: number; assigneeId: string; done: 0 | 1 }
type User = { id: string; name: string; role: string }

const TodosPage = () => {
  const { token, user } = useAuth()
  const getToken = useCallback(() => token, [token])
  const { get, post, put } = useRequest(getToken)
  const [todos, setTodos] = useState<Todo[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<{ id?: string; title: string; dueAt: string; assigneeId: string }>({ title: '', dueAt: '', assigneeId: '' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [t, u] = await Promise.all([
        get<Todo[]>(`/todos${user?.role === 'manager' ? '' : `?assigneeId=${user?.id}`}`),
        get<User[]>(`/users`),
      ])
      setTodos((t.data as any) || [])
      setUsers((u.data as any) || [])
    } finally {
      setLoading(false)
    }
  }, [get, user])

  useEffect(() => { load() }, [])

  const todays = useMemo(() => {
    const start = new Date()
    start.setHours(0,0,0,0)
    const end = new Date()
    end.setHours(23,59,59,999)
    return todos.filter(t => t.dueAt >= start.getTime() && t.dueAt <= end.getTime())
  }, [todos])

  const tomorrows = useMemo(() => {
    const start = new Date(Date.now() + 24*60*60*1000)
    start.setHours(0,0,0,0)
    const end = new Date(Date.now() + 24*60*60*1000)
    end.setHours(23,59,59,999)
    return todos.filter(t => t.dueAt >= start.getTime() && t.dueAt <= end.getTime())
  }, [todos])

  const toggleDone = useCallback(async (id: string, done: boolean) => {
    await put(`/todos/${id}`, { done })
    await load()
  }, [put, load])

  const openCreate = () => {
    setForm({ title: '', dueAt: '', assigneeId: '' })
    setOpen(true)
  }

  const submit = async () => {
    const id = form.id || crypto.randomUUID()
    const dueAt = new Date(form.dueAt).getTime()
    if (form.id) {
      await put(`/todos/${id}`, { title: form.title, dueAt, assigneeId: form.assigneeId })
    } else {
      await post(`/todos`, { id, title: form.title, dueAt, assigneeId: form.assigneeId })
    }
    setOpen(false)
    await load()
  }

  const canManage = user?.role === 'manager'

  const List = ({ items }: { items: Todo[] }) => (
    <div className="space-y-3">
      {items.map((t) => {
        const assignee = users.find(u => u.id === t.assigneeId)
        const isOverdue = t.dueAt < Date.now() && !t.done
        
        return (
          <div 
            key={t.id} 
            className={`p-4 border rounded-lg transition-all duration-200 ${
              t.done 
                ? 'border-success-200 bg-success-50 dark:bg-success-950 opacity-70' 
                : isOverdue 
                ? 'border-danger-200 bg-danger-50 dark:bg-danger-950' 
                : 'border-default-200 bg-default-50 dark:bg-default-100 hover:bg-default-100 dark:hover:bg-default-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className={`font-semibold text-lg mb-2 ${
                  t.done ? 'line-through text-foreground-400' : 'text-foreground-900'
                }`}>
                  {t.done ? '✅' : isOverdue ? '⚠️' : '📝'} {t.title}
                </h3>
                <div className="flex items-center gap-4 text-sm text-foreground-600">
                  <span className="flex items-center gap-1">
                    🕰️ Due: {new Date(t.dueAt).toLocaleString()}
                  </span>
                  {isOverdue && (
                    <span className="text-danger-600 font-medium bg-danger-100 dark:bg-danger-900 px-2 py-1 rounded text-xs">
                      Overdue
                    </span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Chip 
                  size="sm" 
                  variant="flat"
                  color={assignee?.role === 'manager' ? 'secondary' : 'primary'}
                >
                  👤 {assignee?.name || t.assigneeId}
                </Chip>
                
                <Button 
                  size="sm" 
                  color={t.done ? 'warning' : 'success'}
                  variant="flat" 
                  onPress={() => toggleDone(t.id, !t.done)}
                  startContent={t.done ? '↩️' : '✅'}
                >
                  {t.done ? 'Undo' : 'Done'}
                </Button>
                
                {canManage && (
                  <Button 
                    size="sm" 
                    variant="flat" 
                    onPress={() => {
                      setForm({ 
                        id: t.id, 
                        title: t.title, 
                        dueAt: new Date(t.dueAt).toISOString().slice(0,16), 
                        assigneeId: t.assigneeId 
                      })
                      setOpen(true)
                    }}
                    startContent="✏️"
                  >
                    Edit
                  </Button>
                )}
              </div>
            </div>
          </div>
        )
      })}
      
      {items.length === 0 && (
        <div className="text-center py-8">
          <div className="text-4xl mb-2">✅</div>
          <p className="text-foreground-600">No tasks here! Great job! 🎉</p>
        </div>
      )}
    </div>
  )

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-50">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">✅ Task Management</h1>
              <p className="text-foreground-600">Organize and track team tasks efficiently</p>
            </div>
            
            <Tabs aria-label="Todos" variant="underlined" className="w-full">
              <Tab 
                key="check" 
                title={
                  <div className="flex items-center gap-2">
                    <span>📋</span>
                    <span>My Tasks</span>
                    {(todays.length + tomorrows.length) > 0 && (
                      <Chip size="sm" color="primary" variant="flat">
                        {todays.length + tomorrows.length}
                      </Chip>
                    )}
                  </div>
                }
              >
                <div className="space-y-6">
                  <Card className="hover:shadow-lg transition-all duration-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">🌅</span>
                        <h2 className="text-xl font-semibold">Today's Tasks</h2>
                        {todays.length > 0 && (
                          <Chip size="sm" color="warning" variant="flat">{todays.length}</Chip>
                        )}
                      </div>
                    </CardHeader>
                    <CardBody>
                      <List items={todays} />
                    </CardBody>
                  </Card>
                  
                  <Card className="hover:shadow-lg transition-all duration-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">🌆</span>
                        <h2 className="text-xl font-semibold">Tomorrow's Tasks</h2>
                        {tomorrows.length > 0 && (
                          <Chip size="sm" color="primary" variant="flat">{tomorrows.length}</Chip>
                        )}
                      </div>
                    </CardHeader>
                    <CardBody>
                      <List items={tomorrows} />
                    </CardBody>
                  </Card>
                </div>
              </Tab>
              
              <Tab 
                key="manage" 
                isDisabled={!canManage} 
                title={
                  <div className="flex items-center gap-2">
                    <span>⚙️</span>
                    <span>Manage</span>
                  </div>
                }
              >
                <Card className="hover:shadow-lg transition-all duration-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">📋</span>
                        <h2 className="text-xl font-semibold">All Tasks</h2>
                        <Chip size="sm" variant="flat">{todos.length}</Chip>
                      </div>
                      <Button color="primary" onPress={openCreate} className="bg-gradient-to-r from-blue-500 to-purple-500">
                        ➕ Create Task
                      </Button>
                    </div>
                  </CardHeader>
                  <CardBody>
                    <List items={todos} />
                  </CardBody>
                </Card>
              </Tab>
            </Tabs>
          </div>
        </main>
      </div>

      <Modal isOpen={open} onOpenChange={setOpen}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>{form.id ? 'Edit Todo' : 'Create Todo'}</ModalHeader>
              <ModalBody>
                <Input label="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                <Input type="datetime-local" label="Due at" value={form.dueAt} onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))} />
                <Select label="Assignee" selectedKeys={form.assigneeId ? [form.assigneeId] : []} onChange={(e) => setForm((f) => ({ ...f, assigneeId: e.target.value }))}>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name} ({u.role})</SelectItem>
                  ))}
                </Select>
              </ModalBody>
              <ModalFooter>
                <Button variant="flat" onPress={onClose}>Cancel</Button>
                <Button color="primary" onPress={submit}>Save</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </RequireAuth>
  )
}

export default TodosPage


