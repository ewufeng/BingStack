import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import ThemePreference from "./components/ThemePreference";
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
  title: "Course Stack — Your classes, all in one place",
  description: "The Binghamton student forum for sharing notes, asking questions, and learning together.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemePreference />
        {children}
      </body>
    </html>
  );
}
