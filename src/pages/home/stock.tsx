import React, { useCallback, useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import LeftNav from '@/components/RightNav'
import { Button, Card, CardBody, CardHeader, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, Select, SelectItem, Tab, Tabs } from '@heroui/react'
import { useAuth } from '@/context/AuthContext'
import { useRequest } from '@/hooks/useRequest'

// Types
 type Ingredient = { id: string; name: string; unit: string; unitCost: number; icon: string; shelfLifeHours: number }
 type Inventory = { id: string; ingredientId: string; quantity: number; addedAt: number; expiresAt: number; name?: string; unit?: string }
 type MenuItem = { id: string; name: string; price: number; image?: string | null }
 type Relation = { menuItemId: string; ingredientId: string; amount: number }

const StockPage = () => {
  const { token } = useAuth()
  const getToken = useCallback(() => token, [token])
  const { get, post } = useRequest(getToken)
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [inventory, setInventory] = useState<Inventory[]>([])
  const [menu, setMenu] = useState<{ items: MenuItem[]; relations: Relation[] }>({ items: [], relations: [] })

  const [openAddIng, setOpenAddIng] = useState(false)
  const [formIng, setFormIng] = useState<Partial<Ingredient>>({})

  const [openAddInv, setOpenAddInv] = useState(false)
  const [formInv, setFormInv] = useState<{ ingredientId: string; quantity: string }>({ ingredientId: '', quantity: '' })

  const [openAddMenu, setOpenAddMenu] = useState(false)
  const [formMenu, setFormMenu] = useState<{ id?: string; name: string; price: string; image?: string; ingredients: { ingredientId: string; amount: string }[] }>({ name: '', price: '', ingredients: [] })

  const loadAll = useCallback(async () => {
    const [ing, inv, men] = await Promise.all([
      get<Ingredient[]>(`/ingredients`),
      get<Inventory[]>(`/inventory`),
      get<{ items: MenuItem[]; relations: Relation[] }>(`/menu`),
    ])
    setIngredients(Array.isArray(ing.data) ? ing.data : [])
    setInventory(Array.isArray(inv.data) ? inv.data : [])
    setMenu(men.data ?? { items: [], relations: [] })
  }, [get])

  useEffect(() => { loadAll() }, [])

  const lowStockIds = useMemo(() => {
    const now = Date.now()
    const grouped = new Map<string, number>()
    for (const it of inventory) grouped.set(it.ingredientId, (grouped.get(it.ingredientId) || 0) + it.quantity)
    const red: string[] = []
    for (const ing of ingredients) {
      const rem = grouped.get(ing.id) || 0
      if (rem <= 1 || inventory.some(i => i.ingredientId === ing.id && i.expiresAt < now)) red.push(ing.id)
    }
    return new Set(red)
  }, [inventory, ingredients])

  const createIngredient = async () => {
    if (!formIng.id) formIng.id = crypto.randomUUID()
    if (!formIng.name || !formIng.unit || !formIng.unitCost || !formIng.icon || !formIng.shelfLifeHours) return
    await post(`/ingredients`, formIng)
    setOpenAddIng(false)
    setFormIng({})
    await loadAll()
  }

  const createInventory = async () => {
    if (!formInv.ingredientId || !formInv.quantity) return
    const id = crypto.randomUUID()
    const addedAt = Date.now()
    const ing = ingredients.find(i => i.id === formInv.ingredientId)!
    const expiresAt = addedAt + (ing.shelfLifeHours * 60 * 60 * 1000)
    await post(`/inventory`, { id, ingredientId: formInv.ingredientId, quantity: Number(formInv.quantity), addedAt, expiresAt })
    setOpenAddInv(false)
    setFormInv({ ingredientId: '', quantity: '' })
    await loadAll()
  }

  const addIngredientToMenuForm = () => {
    setFormMenu((f) => ({ ...f, ingredients: [...f.ingredients, { ingredientId: '', amount: '' }] }))
  }

  const createMenuItem = async () => {
    const id = formMenu.id || crypto.randomUUID()
    if (!formMenu.name || !formMenu.price) return
    const ingredientsPayload = formMenu.ingredients.filter(i => i.ingredientId && i.amount).map(i => ({ ingredientId: i.ingredientId, amount: Number(i.amount) }))
    await post(`/menu`, { id, name: formMenu.name, price: Number(formMenu.price), image: formMenu.image || null, ingredients: ingredientsPayload })
    setOpenAddMenu(false)
    setFormMenu({ name: '', price: '', ingredients: [] })
    await loadAll()
  }

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-50">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">📦 Stock Management</h1>
              <p className="text-foreground-600">Manage your inventory, ingredients, and menu items</p>
            </div>
            
            <Tabs aria-label="Stock management" className="w-full" variant="underlined">
              <Tab key="overview" title={<div className="flex items-center gap-2"><span>📦</span> Stock Overview</div>}>
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-semibold">Ingredient Inventory</h2>
                    <Button color='primary' onPress={() => setOpenAddIng(true)} className="bg-gradient-to-r from-blue-500 to-purple-500">
                      ➕ Add Ingredient
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {ingredients.map((ing) => {
                      const total = inventory.filter(i => i.ingredientId === ing.id).reduce((a, b) => a + b.quantity, 0)
                      const isLow = lowStockIds.has(ing.id)
                      return (
                        <Card key={ing.id} className={`hover:shadow-lg transition-all duration-200 ${isLow ? 'border-danger-200 bg-danger-50 dark:bg-danger-950' : 'border-default-200'}`}>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center gap-3">
                                <span className="text-3xl">{ing.icon}</span>
                                <div>
                                  <h3 className="font-bold text-lg">{ing.name}</h3>
                                  <p className="text-sm text-foreground-500">¥{ing.unitCost}/{ing.unit}</p>
                                </div>
                              </div>
                              {isLow && <span className="text-danger-500 font-semibold text-sm bg-danger-100 dark:bg-danger-900 px-2 py-1 rounded-full">Low Stock</span>}
                            </div>
                          </CardHeader>
                          <CardBody className="pt-0">
                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-foreground-600">Available:</span>
                                <span className="font-semibold text-lg">{total} {ing.unit}</span>
                              </div>
                              <Button 
                                size='sm' 
                                variant="flat"
                                onPress={() => { setOpenAddInv(true); setFormInv({ ingredientId: ing.id, quantity: '' }) }}
                                className="w-full"
                              >
                                📦 Add Stock
                              </Button>
                            </div>
                          </CardBody>
                        </Card>
                      )
                    })}
                    
                    {ingredients.length === 0 && (
                      <div className="col-span-full text-center py-12">
                        <div className="text-6xl mb-4">📦</div>
                        <h3 className="text-xl font-semibold mb-2">No ingredients yet</h3>
                        <p className="text-foreground-600 mb-4">Start by adding your first ingredient type</p>
                        <Button color='primary' onPress={() => setOpenAddIng(true)}>
                          ➕ Add First Ingredient
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Tab>
              <Tab key="menu" title={<div className="flex items-center gap-2"><span>🍽️</span> Menu Management</div>}>
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-semibold">Menu Items</h2>
                    <Button color='primary' onPress={() => setOpenAddMenu(true)} className="bg-gradient-to-r from-green-500 to-blue-500">
                      🍽️ Create Menu Item
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {menu.items.map(mi => {
                      const itemIngredients = menu.relations.filter(r => r.menuItemId === mi.id)
                      const totalCost = itemIngredients.reduce((acc, r) => {
                        const ing = ingredients.find(i => i.id === r.ingredientId)
                        return acc + (ing ? ing.unitCost * r.amount : 0)
                      }, 0)
                      
                      return (
                        <Card key={mi.id} className="hover:shadow-lg transition-all duration-200">
                          <CardHeader className="pb-3">
                            <div className="w-full">
                              <h3 className="font-bold text-xl mb-1">{mi.name}</h3>
                              <div className="flex justify-between items-center">
                                <span className="text-2xl font-bold text-green-600">¥{mi.price.toFixed(2)}</span>
                                <span className="text-sm text-foreground-500 bg-default-100 px-2 py-1 rounded">Cost: ¥{totalCost.toFixed(2)}</span>
                              </div>
                            </div>
                          </CardHeader>
                          <CardBody className="pt-0">
                            <div className="space-y-3">
                              <div>
                                <h4 className="font-semibold text-sm text-foreground-600 mb-2">🧄 Ingredients</h4>
                                <div className="space-y-1">
                                  {itemIngredients.map((r, idx) => {
                                    const ing = ingredients.find(i => i.id === r.ingredientId)
                                    return (
                                      <div key={idx} className="flex justify-between text-sm bg-default-50 dark:bg-default-100 p-2 rounded">
                                        <span>{ing?.icon} {ing?.name || r.ingredientId}</span>
                                        <span className="font-medium">{r.amount} {ing?.unit}</span>
                                      </div>
                                    )
                                  })}
                                  {itemIngredients.length === 0 && (
                                    <p className="text-foreground-400 text-sm italic">No ingredients configured</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardBody>
                        </Card>
                      )
                    })}
                    
                    {menu.items.length === 0 && (
                      <div className="col-span-full text-center py-12">
                        <div className="text-6xl mb-4">🍽️</div>
                        <h3 className="text-xl font-semibold mb-2">No menu items yet</h3>
                        <p className="text-foreground-600 mb-4">Create your first menu item to start selling</p>
                        <Button color='primary' onPress={() => setOpenAddMenu(true)}>
                          🍽️ Create First Menu Item
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Tab>
              <Tab key="ingredients" title={<div className="flex items-center gap-2"><span>🧄</span> Ingredient Management</div>}>
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-semibold mb-2">Ingredient Types</h2>
                    <p className="text-foreground-600 mb-6">Define ingredient types and manage inventory levels</p>
                  </div>
                  
                  <div className="flex gap-4">
                    <Button color='primary' onPress={() => setOpenAddIng(true)} className="bg-gradient-to-r from-orange-500 to-red-500">
                      🧄 New Ingredient Type
                    </Button>
                    <Button variant="flat" onPress={() => setOpenAddInv(true)}>
                      📦 Add Inventory
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ingredients.map((ing) => (
                      <Card key={ing.id} className="hover:shadow-lg transition-all duration-200">
                        <CardBody className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{ing.icon}</span>
                            <div className="flex-1">
                              <h3 className="font-bold">{ing.name}</h3>
                              <p className="text-sm text-foreground-600">¥{ing.unitCost} per {ing.unit}</p>
                              <p className="text-xs text-foreground-400">Expires in {ing.shelfLifeHours}h</p>
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                </div>
              </Tab>
            </Tabs>
          </div>
        </main>
      </div>

      {/* New Ingredient */}
      <Modal isOpen={openAddIng} onOpenChange={setOpenAddIng}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>New Ingredient</ModalHeader>
              <ModalBody>
                <Input label='Title' value={formIng.name || ''} onChange={(e) => setFormIng((f) => ({ ...f, name: e.target.value }))} />
                <Input label='Icon' placeholder='e.g. 🥛 ☕️ 🍯' value={formIng.icon || ''} onChange={(e) => setFormIng((f) => ({ ...f, icon: e.target.value }))} />
                <Input label='Counting form (unit)' placeholder='e.g. liter, grams, bag' value={formIng.unit || ''} onChange={(e) => setFormIng((f) => ({ ...f, unit: e.target.value }))} />
                <Input type='number' label='Unit cost' value={String(formIng.unitCost || '')} onChange={(e) => setFormIng((f) => ({ ...f, unitCost: Number(e.target.value) }))} />
                <Input type='number' label='Expiration (hours)' value={String(formIng.shelfLifeHours || '')} onChange={(e) => setFormIng((f) => ({ ...f, shelfLifeHours: Number(e.target.value) }))} />
              </ModalBody>
              <ModalFooter>
                <Button variant='flat' onPress={onClose}>Cancel</Button>
                <Button color='primary' onPress={createIngredient}>Save</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* Add Inventory */}
      <Modal isOpen={openAddInv} onOpenChange={setOpenAddInv}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Add Inventory</ModalHeader>
              <ModalBody>
                <Select label='Ingredient' selectedKeys={formInv.ingredientId ? [formInv.ingredientId] : []} onChange={(e) => setFormInv((f) => ({ ...f, ingredientId: e.target.value }))}>
                  {ingredients.map((i) => (
                    <SelectItem key={i.id}>{i.icon} {i.name}</SelectItem>
                  ))}
                </Select>
                <Input type='number' label='Quantity' value={formInv.quantity} onChange={(e) => setFormInv((f) => ({ ...f, quantity: e.target.value }))} />
              </ModalBody>
              <ModalFooter>
                <Button variant='flat' onPress={onClose}>Cancel</Button>
                <Button color='primary' onPress={createInventory}>Add</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* New Menu Item */}
      <Modal isOpen={openAddMenu} onOpenChange={setOpenAddMenu}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>New Menu Item</ModalHeader>
              <ModalBody>
                <Input label='Name' value={formMenu.name} onChange={(e) => setFormMenu((f) => ({ ...f, name: e.target.value }))} />
                <Input type='number' label='Price' value={formMenu.price} onChange={(e) => setFormMenu((f) => ({ ...f, price: e.target.value }))} />
                <Button size='sm' variant='flat' onPress={addIngredientToMenuForm}>Add ingredient</Button>
                {formMenu.ingredients.map((row, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8 }}>
                    <Select label='Ingredient' selectedKeys={row.ingredientId ? [row.ingredientId] : []} onChange={(e) => setFormMenu((f) => ({ ...f, ingredients: f.ingredients.map((r, i) => i === idx ? { ...r, ingredientId: e.target.value } : r) }))}>
                      {ingredients.map((i) => (
                        <SelectItem key={i.id}>{i.icon} {i.name}</SelectItem>
                      ))}
                    </Select>
                    <Input type='number' label='Amount' value={row.amount} onChange={(e) => setFormMenu((f) => ({ ...f, ingredients: f.ingredients.map((r, i) => i === idx ? { ...r, amount: e.target.value } : r) }))} />
                  </div>
                ))}
              </ModalBody>
              <ModalFooter>
                <Button variant='flat' onPress={onClose}>Cancel</Button>
                <Button color='primary' onPress={createMenuItem}>Save</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </RequireAuth>
  )
}

export default StockPage
