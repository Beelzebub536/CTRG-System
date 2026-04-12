import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
// import LayoutClient from "@/components/LayoutClient";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CTRG Application System | NSU",
  description:
    "North South University CTRG Application and Management System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          
          {/* MAIN CONTENT */}
          <main className="min-h-screen bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100">
            {children}
          </main>

          {/* FOOTER */}
          <footer className="bg-[#061742] text-white">
            <div className="max-w-7xl mx-auto px-10 py-10 flex justify-between items-start text-sm">
              
              <div className="space-y-3">
                <p className="text-xl font-bold">
                  North South University
                </p>

                <img src="/slogan.png" className="h-8" />

                <p className="flex items-center gap-2">
                  <i className="fa-solid fa-location-dot"></i>
                  Bashundhara, Dhaka-1229, Bangladesh
                </p>

                <p className="flex items-center gap-2">
                  <i className="fa-solid fa-phone"></i>
                  +880-2-55668200
                </p>

                <p className="flex items-center gap-2">
                  <i className="fa-solid fa-envelope"></i>
                  registrar@northsouth.edu
                </p>
              </div>

              <div className="flex flex-col items-end space-y-4">
                <div className="flex gap-3 text-xl">
                  <a href="https://x.com/NorthSouthU" target="_blank">
                    <i className="fa-brands fa-square-x-twitter"></i>
                  </a>
                  <a href="https://www.facebook.com/NorthSouthUniversity" target="_blank">
                    <i className="fa-brands fa-square-facebook"></i>
                  </a>
                  <a href="https://www.youtube.com/NorthSouthUniversity" target="_blank">
                    <i className="fa-brands fa-square-youtube"></i>
                  </a>
                  <a href="https://www.instagram.com/NorthSouthUniversity/" target="_blank">
                    <i className="fa-brands fa-square-instagram"></i>
                  </a>
                </div>

                <div className="text-right">
                  <p>Developed & Maintained by IT Office, NSU</p>
                  <p>© 1993–2026 NSU. All rights reserved.</p>
                </div>
              </div>
            </div>
          </footer>

          {/* GLOBAL FEATURES */}
          <Toaster />
          {/* <LayoutClient /> */}
        </ThemeProvider>
      </body>
    </html>
  );
}
