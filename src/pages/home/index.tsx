import React from 'react'
import LeftNav from '@/components/RightNav'
import RequireAuth from '@/components/RequireAuth'
import { Card, CardBody } from '@heroui/react'

const Home = () => {
  return (
    <RequireAuth>
      <div className="min-h-screen bg-gradient-to-br from-background to-default-100">
        <LeftNav />
        <main className="ml-64 p-8 transition-all duration-300">
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Welcome Header */}
            <div className="text-center space-y-4">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Welcome to FnB GMS
              </h1>
              <p className="text-lg text-foreground-600">
                Manage your food & beverage business with ease
              </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
                <CardBody className="text-center p-6">
                  <div className="text-3xl mb-2">💰</div>
                  <h3 className="text-xl font-semibold text-green-700 dark:text-green-300">Revenue</h3>
                  <p className="text-sm text-green-600 dark:text-green-400">Track daily earnings</p>
                </CardBody>
              </Card>
              
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
                <CardBody className="text-center p-6">
                  <div className="text-3xl mb-2">📦</div>
                  <h3 className="text-xl font-semibold text-blue-700 dark:text-blue-300">Inventory</h3>
                  <p className="text-sm text-blue-600 dark:text-blue-400">Manage stock levels</p>
                </CardBody>
              </Card>
              
              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
                <CardBody className="text-center p-6">
                  <div className="text-3xl mb-2">📋</div>
                  <h3 className="text-xl font-semibold text-purple-700 dark:text-purple-300">Orders</h3>
                  <p className="text-sm text-purple-600 dark:text-purple-400">Process transactions</p>
                </CardBody>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardBody className="p-6">
                <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex flex-col items-center p-4 rounded-lg bg-default-100 hover:bg-default-200 transition-colors cursor-pointer">
                    <span className="text-2xl mb-2">💳</span>
                    <span className="text-sm font-medium">New Sale</span>
                  </div>
                  <div className="flex flex-col items-center p-4 rounded-lg bg-default-100 hover:bg-default-200 transition-colors cursor-pointer">
                    <span className="text-2xl mb-2">📦</span>
                    <span className="text-sm font-medium">Check Stock</span>
                  </div>
                  <div className="flex flex-col items-center p-4 rounded-lg bg-default-100 hover:bg-default-200 transition-colors cursor-pointer">
                    <span className="text-2xl mb-2">✅</span>
                    <span className="text-sm font-medium">View Tasks</span>
                  </div>
                  <div className="flex flex-col items-center p-4 rounded-lg bg-default-100 hover:bg-default-200 transition-colors cursor-pointer">
                    <span className="text-2xl mb-2">📊</span>
                    <span className="text-sm font-medium">Analytics</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        </main>
      </div>
    </RequireAuth>
  )
}

export default Home