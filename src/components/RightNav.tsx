import React, { useMemo, useState, useEffect } from "react";
import { Button, Navbar, NavbarBrand, NavbarContent, NavbarItem, Link, Spacer, Switch } from "@heroui/react";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";

type NavKey = "payment" | "orders" | "todos" | "stock" | "analysis";

export const LeftNav: React.FC = () => {
  const router = useRouter();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  
  const current = useMemo<NavKey | null>(() => {
    if (router.pathname.startsWith("/home/payment")) return "payment";
    if (router.pathname.startsWith("/home/orders")) return "orders";
    if (router.pathname.startsWith("/home/todos")) return "todos";
    if (router.pathname.startsWith("/home/stock")) return "stock";
    if (router.pathname.startsWith("/home/analysis")) return "analysis";
    return null;
  }, [router.pathname]);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldBeDark = saved === "dark" || (!saved && prefersDark);
    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    localStorage.setItem("theme", newTheme ? "dark" : "light");
    document.documentElement.classList.toggle("dark", newTheme);
  };

  const navItems = [
    { key: "payment", label: "💳 Payment", icon: "💳" },
    { key: "orders", label: "📋 Orders", icon: "📋" },
    { key: "todos", label: "✅ Tasks", icon: "✅" },
    { key: "stock", label: "📦 Stock", icon: "📦" },
    { key: "analysis", label: "📊 Analytics", icon: "📊" },
  ];

  const Item = ({ item, active }: { item: typeof navItems[0]; active?: boolean }) => (
    <Button 
      color={active ? "primary" : "default"} 
      variant={active ? "solid" : "ghost"} 
      onPress={() => router.push(`/home/${item.key}`)} 
      className={`w-full justify-start h-12 ${collapsed ? 'px-2' : 'px-4'}`}
      startContent={<span className="text-lg">{item.icon}</span>}
    >
      {!collapsed && <span className="ml-2">{item.label.split(' ')[1]}</span>}
    </Button>
  );

  return (
    <div className={`fixed left-0 top-0 bottom-0 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-r border-divider transition-all duration-300 z-50 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Header */}
      <div className="p-4 border-b border-divider">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              FnB GMS
            </h1>
          )}
          <Button
            size="sm"
            variant="flat"
            isIconOnly
            onPress={() => setCollapsed(!collapsed)}
            className="min-w-8 w-8 h-8"
          >
            {collapsed ? "→" : "←"}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 p-3 space-y-2">
        {navItems.map((item) => (
          <Item 
            key={item.key} 
            item={item} 
            active={current === item.key} 
          />
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-divider space-y-3">
        {!collapsed && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-foreground-600">Dark Mode</span>
            <Switch
              size="sm"
              isSelected={isDark}
              onValueChange={toggleTheme}
              classNames={{
                thumb: "group-data-[selected=true]:bg-white",
                wrapper: "group-data-[selected=true]:bg-blue-600"
              }}
            />
          </div>
        )}
        
        {!collapsed && (
          <div className="text-xs text-foreground-500 space-y-1">
            <div>👤 {user?.name}</div>
            <div className="capitalize text-blue-600">{user?.role}</div>
          </div>
        )}
        
        <Button
          size="sm"
          variant="flat"
          color="danger"
          onPress={logout}
          className={`w-full ${collapsed ? 'px-2' : 'px-4'}`}
          startContent={!collapsed && "🚪"}
        >
          {collapsed ? "🚪" : "Logout"}
        </Button>
      </div>
    </div>
  );
};

export default LeftNav;


