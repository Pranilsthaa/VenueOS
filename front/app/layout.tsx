import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  title: { default: "VenueOS · Event workspace", template: "%s · VenueOS" },
  description: "Plan venues, book seats and check in guests.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
