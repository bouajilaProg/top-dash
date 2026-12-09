import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@cloudscape-design/global-styles/index.css";
import { parseTheme, themeCookie } from "@/lib/theme";
import MidnightTheme from "./components/MidnightTheme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashtop",
  description: "self hosted web app dashboard for minimalists",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = parseTheme((await cookies()).get(themeCookie)?.value);

  return (
    <html lang="en" className="h-full antialiased">
      <body data-theme={theme} className={`min-h-full flex flex-col ${theme === "light" ? "" : "awsui-dark-mode"}`}>
        <MidnightTheme />
        {children}
      </body>
    </html>
  );
}
