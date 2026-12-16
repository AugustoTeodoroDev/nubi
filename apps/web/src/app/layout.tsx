import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { ClerkProvider } from "@clerk/nextjs";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nubi",
  description: "Marketplace",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col w-full">
        <ClerkProvider>
          <Suspense
            fallback={
              <nav className="p-4 flex justify-between border-b border-black items-center">
                <span className="font-bold text-xl">Nubi</span>
                <span className="text-sm">Carregando...</span>
              </nav>
            }
          >
            <Navbar />
          </Suspense>

          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
