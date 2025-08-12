import "./globals.css";
import FuturisticShell from "@/components/FuturisticShell";
import { Inter, Orbitron } from "next/font/google";
import { ToastProvider } from "@/components/Toaster";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const orbitron = Orbitron({ subsets: ["latin"], variable: "--font-orbitron" });

export const metadata = {
  title: "Perma-Press",
  description: "Autonomous permaweb newsletter",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${orbitron.variable}`}>
      <body>
        <ToastProvider>
          <FuturisticShell>{children}</FuturisticShell>
        </ToastProvider>
      </body>
    </html>
  );
}