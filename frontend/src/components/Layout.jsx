import Navbar from './Navbar';

// `bleed` is opt-in (defaults to false) so every existing page keeps its
// current centered max-w container untouched. Pages that need a full-width
// section (e.g. a hero) pass `bleed` and provide their own max-w wrapper
// around the rest of their content.
const Layout = ({ children, wide = false, bleed = false }) => (
  <div className="min-h-screen bg-sand-50">
    <Navbar />
    {bleed ? <main>{children}</main> : <main className={`mx-auto px-4 py-8 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>{children}</main>}
  </div>
);

export default Layout;
