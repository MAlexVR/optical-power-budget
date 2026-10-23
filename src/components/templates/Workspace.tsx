export default function Workspace({ children }: { children: React.ReactNode }) {
  return (
    <main id="workspace" className="workspace">
      {children}
    </main>
  );
}
