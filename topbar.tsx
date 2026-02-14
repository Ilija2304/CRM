"use client";

import { signOut, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function Topbar() {
  const { data } = useSession();

  return (
    <header className="h-14 border-b border-zinc-200 bg-white flex items-center justify-between px-6">
      <div className="text-sm text-zinc-600">
        {data?.user?.email ? (
          <>
            Signed in as <span className="font-medium">{data.user.email}</span>
          </>
        ) : (
          <span className="text-zinc-500">…</span>
        )}
      </div>

      <Button
        variant="secondary"
        onClick={() => signOut({ callbackUrl: "/signin" })}
      >
        Sign out
      </Button>
    </header>
  );
}
