import './globals.css';

export const metadata = { title: '유치원 역할놀이 AI' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
