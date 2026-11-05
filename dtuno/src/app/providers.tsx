"use client";

import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";
import { AppStateProvider } from "./state/appState";

export default function Providers({ children }: { children: ReactNode }) {
    return (
        <SessionProvider>
            <AppStateProvider>{children}</AppStateProvider>
        </SessionProvider>
    );
}
