import "../styles/design-system.css";

export default function Footer() {
  return (
    <footer className="ps-footer">
      <div className="ps-footer-inner">
        <strong>PlaySlot</strong>
        <span>© {new Date().getFullYear()} PlaySlot. All rights reserved.</span>
      </div>
    </footer>
  );
}
