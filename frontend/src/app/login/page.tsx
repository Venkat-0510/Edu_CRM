"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCRMStore } from "@/store/use-crm-store";
import { LoginView } from "@/modules/auth/components/login-view";

export default function LoginPage() {
  const router = useRouter();
  const isAuthenticated = useCRMStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  return <LoginView />;
}
