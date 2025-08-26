import Head from "next/head";
import { useCallback, useState } from "react";
import { Button, Card, CardBody, CardHeader, Input, Link } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/context/AuthContext";
import { useRouter } from "next/router";
import { useRequest } from "@/hooks/useRequest";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { post } = useRequest(() => null);

  const handleSubmit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Temporary local auth until backend is wired
      if (!username || !password) {
        throw new Error("Please enter username and password");
      }
      const res = await post<{ token: string; user: AuthUser }>("/auth/login", { username, password });
      if (!res.success || !res.data) throw new Error(res.error || "Login failed");
      login(res.data.token, res.data.user);
      router.push("/home");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [username, password, login, router, post]);

  return (
    <>
      <Head>
        <title>FnB GMS — Login</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="shadow-2xl border-0 bg-white/80 dark:bg-black/80 backdrop-blur-xl">
            <CardHeader className="text-center pb-6">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  FnB GMS
                </h1>
                <p className="text-foreground-600">Food & Beverage Management System</p>
              </div>
            </CardHeader>
            <CardBody className="space-y-6">
              <div className="space-y-4">
                <Input
                  label="Username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  size="lg"
                  variant="bordered"
                  startContent={<span>👤</span>}
                />
                <Input
                  label="Password"
                  placeholder="Enter your password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  size="lg"
                  variant="bordered"
                  startContent={<span>🔒</span>}
                />
              </div>
              
              <Button 
                color="primary" 
                size="lg"
                fullWidth 
                isLoading={loading} 
                onPress={handleSubmit}
                className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold"
              >
                {loading ? "Signing in..." : "Sign in"}
              </Button>
              
              {error && (
                <div className="p-3 bg-danger-50 dark:bg-danger-950 border border-danger-200 dark:border-danger-800 rounded-lg">
                  <p className="text-danger-600 text-sm text-center">❌ {error}</p>
                </div>
              )}
              
              <div className="text-center space-y-2">
                <p className="text-xs text-foreground-500">
                  Demo accounts: <code className="bg-default-100 px-1 rounded">manager/manager</code> or <code className="bg-default-100 px-1 rounded">staff/staff</code>
                </p>
                <p className="text-xs text-foreground-400">
                  By signing in, you agree to our <Link href="#" className="text-primary">Terms</Link> and <Link href="#" className="text-primary">Privacy</Link>.
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
