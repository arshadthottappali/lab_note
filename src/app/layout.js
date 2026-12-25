import './globals.css';

export const metadata = {
  title: 'Lab Notebook — Calm, Role-Tailored Agent-First ELN',
  description:
    'Electronic Lab Notebook built on familiar Apple Notes, Obsidian Knowledge Graph, and Google Calendar workflows with deterministic physical curve fitting, SHA-256 raw file backup, and role-tailored home screens.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
