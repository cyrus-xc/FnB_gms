import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import RequireAuth from '@/components/RequireAuth'
import LeftNav from '@/components/RightNav'
import { Card, CardBody, CardHeader } from '@heroui/react'
import { useAuth } from '@/context/AuthContext'
import { useRequest } from '@/hooks/useRequest'

type Daily = { date: string; revenue: number; cost: number; ordersCount: number }

const AnalysisPage = () => {
  const { token } = useAuth()
  const getToken = useCallback(() => token, [token])
  const { get } = useRequest(getToken)
  const [range, setRange] = useState<{ from: Date; to: Date }>(() => {
    const to = new Date()
    const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    return { from, to }
  })
  const [rows, setRows] = useState<Daily[]>([])
  const lastFetchedKey = useRef<string>("")

  useEffect(() => {
    const fromMs = range.from.getTime()
    const toMs = range.to.getTime()
    const key = `${fromMs}-${toMs}`
    if (lastFetchedKey.current === key) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await get<Daily[]>(`/analysis/daily?from=${fromMs}&to=${toMs}`)
        if (cancelled) return
        setRows(res.data ?? [])
        lastFetchedKey.current = key
      } catch {
        // noop
      }
    }, 250)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [get, range.from, range.to])

  const totals = useMemo(() => {
    const revenue = rows.reduce((a, b) => a + b.revenue, 0)
    const cost = rows.reduce((a, b) => a + b.cost, 0)
    return { revenue, cost, profit: revenue - cost }
  }, [rows])

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-50">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">📊 Business Analytics</h1>
              <p className="text-foreground-600">Track revenue, costs, and business performance</p>
            </div>
            
            <div className="space-y-8">
              {/* Date Range Selector */}
              <Card className="hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    📅 Date Range
                  </h2>
                </CardHeader>
                <CardBody>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-foreground-600">From:</label>
                      <input
                        type="date"
                        value={range.from.toISOString().slice(0,10)}
                        onChange={(e) => setRange((r) => ({ ...r, from: new Date(e.target.value + 'T00:00:00') }))}
                        className="px-3 py-2 rounded-lg border border-default-300 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <span className="text-foreground-400">to</span>
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-foreground-600">To:</label>
                      <input
                        type="date"
                        value={range.to.toISOString().slice(0,10)}
                        onChange={(e) => setRange((r) => ({ ...r, to: new Date(e.target.value + 'T23:59:59') }))}
                        className="px-3 py-2 rounded-lg border border-default-300 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                </CardBody>
              </Card>
              
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800 hover:shadow-lg transition-all duration-200">
                  <CardBody className="text-center p-6">
                    <div className="text-4xl mb-3">💰</div>
                    <h3 className="text-lg font-semibold text-green-700 dark:text-green-300 mb-1">Total Revenue</h3>
                    <p className="text-3xl font-bold text-green-600 dark:text-green-400">¥{totals.revenue.toFixed(2)}</p>
                  </CardBody>
                </Card>
                
                <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-red-200 dark:border-red-800 hover:shadow-lg transition-all duration-200">
                  <CardBody className="text-center p-6">
                    <div className="text-4xl mb-3">💸</div>
                    <h3 className="text-lg font-semibold text-red-700 dark:text-red-300 mb-1">Total Cost</h3>
                    <p className="text-3xl font-bold text-red-600 dark:text-red-400">¥{totals.cost.toFixed(2)}</p>
                  </CardBody>
                </Card>
                
                <Card className={`bg-gradient-to-br border transition-all duration-200 hover:shadow-lg ${
                  totals.profit >= 0 
                    ? 'from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800' 
                    : 'from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800'
                }`}>
                  <CardBody className="text-center p-6">
                    <div className="text-4xl mb-3">{totals.profit >= 0 ? '📈' : '📉'}</div>
                    <h3 className={`text-lg font-semibold mb-1 ${
                      totals.profit >= 0 
                        ? 'text-blue-700 dark:text-blue-300' 
                        : 'text-orange-700 dark:text-orange-300'
                    }`}>
                      {totals.profit >= 0 ? 'Profit' : 'Loss'}
                    </h3>
                    <p className={`text-3xl font-bold ${
                      totals.profit >= 0 
                        ? 'text-blue-600 dark:text-blue-400' 
                        : 'text-orange-600 dark:text-orange-400'
                    }`}>
                      ¥{Math.abs(totals.profit).toFixed(2)}
                    </p>
                  </CardBody>
                </Card>
              </div>
              
              {/* Daily Breakdown */}
              <Card className="hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    📈 Daily Breakdown
                  </h2>
                </CardHeader>
                <CardBody>
                  {rows.length > 0 ? (
                    <div className="overflow-x-auto">
                      <div className="grid grid-cols-4 gap-4 p-4 bg-default-100 dark:bg-default-100 rounded-lg font-semibold text-foreground-700 mb-4">
                        <div className="flex items-center gap-2">
                          📅 Date
                        </div>
                        <div className="flex items-center gap-2">
                          💰 Revenue
                        </div>
                        <div className="flex items-center gap-2">
                          💸 Cost
                        </div>
                        <div className="flex items-center gap-2">
                          📋 Orders
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        {rows.map((r, index) => (
                          <div key={r.date} className={`grid grid-cols-4 gap-4 p-4 rounded-lg transition-colors ${
                            index % 2 === 0 ? 'bg-default-50 dark:bg-default-50' : 'bg-background'
                          }`}>
                            <div className="font-medium">{r.date}</div>
                            <div className="text-green-600 font-semibold">¥{r.revenue.toFixed(2)}</div>
                            <div className="text-red-600 font-semibold">¥{r.cost.toFixed(2)}</div>
                            <div className="text-blue-600 font-semibold">{r.ordersCount}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="text-6xl mb-4">📈</div>
                      <h3 className="text-xl font-semibold mb-2">No data for selected period</h3>
                      <p className="text-foreground-600">Try selecting a different date range or check if there are any orders</p>
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </RequireAuth>
  )
}

export default AnalysisPage


