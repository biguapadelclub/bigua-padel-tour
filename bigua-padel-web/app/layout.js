import "./globals.css";

export const metadata = {
  title: "Bigua Padel Tour",
  description: "Torneos, inscripciones, ranking y pagos",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
