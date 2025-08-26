import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Spinner } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";

export const RequireAuth: React.FC<React.PropsWithChildren> = ({ children }) => {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // small delay to allow AuthProvider to read localStorage
    const id = setTimeout(() => setChecking(false), 50);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!checking && !isAuthenticated) {
      router.replace("/");
    }
  }, [checking, isAuthenticated, router]);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <Spinner label="Checking session..." />
      </div>
    );
  }

  if (!isAuthenticated) return null;
  return <>{children}</>;
};

export default RequireAuth;


