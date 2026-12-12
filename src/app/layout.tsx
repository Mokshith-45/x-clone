import "./globals.css";
import Providers from "./providers";
export const metadata = { title: "X Clone" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
