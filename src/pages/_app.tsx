import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { AuthProvider } from "@/context/AuthContext";
import { HeroUIProvider } from "@heroui/react";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <HeroUIProvider className="min-h-screen">
      <AuthProvider>
        <Component {...pageProps} />
      </AuthProvider>
    </HeroUIProvider>
  );
}
