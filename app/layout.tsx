import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navigation/Navbar";
import ThemeProvider from "@/components/ThemeProvider";
import Sidebar from "@/components/Navigation/Sidebar/Sidebar";
import RightSidebar from "@/components/Navigation/RightSidebar/RightSidebar";
import Bottombar from "@/components/Navigation/Bottombar";


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body className="flex h-dvh flex-col overflow-hidden bg-background">
        <ThemeProvider>
          <Navbar/>
          <div className="relative grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[20vw_minmax(0,1fr)_clamp(14rem,20vw,18rem)]">
            <Sidebar/>
            <div className="min-h-0 overflow-y-auto md:col-start-2">
              {children}
            </div>
            <RightSidebar/>
            <Bottombar/>
          </div>
        </ThemeProvider>
        </body>
    </html>
  );
}
