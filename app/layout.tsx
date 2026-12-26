import "./globals.css";
export const metadata = {
  title: "Кратко — итоги встречи",
  description: "Получите резюме и задачи из текста встречи.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
