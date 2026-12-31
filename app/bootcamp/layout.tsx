import "./bootcamp.css";

/** The campaign has its own chrome (see components/bootcamp/BootcampPage.tsx), not the site header and footer. */
export default function BootcampLayout({ children }: { children: React.ReactNode }) {
  return children;
}
