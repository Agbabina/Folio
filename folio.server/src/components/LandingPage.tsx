import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BookOpen,
  Code2,
  Command,
  Layers3,
  ShieldCheck,
  Sigma,
  Sparkles,
  WifiOff
} from 'lucide-react';

type LandingPageProps = {
  onOpenWorkspace: () => void;
};

export function LandingPage({ onOpenWorkspace }: LandingPageProps) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <a className="brand-lockup" href="#top" aria-label="Folio home">
          <span className="brand-mark">f.</span>
          <span>folio</span>
        </a>
        <nav className="landing-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#editor">The editor</a>
          <a href="#principles">Principles</a>
        </nav>
        <button className="button button-quiet nav-sign-in" onClick={onOpenWorkspace}>
          Open workspace <ArrowUpRight size={16} />
        </button>
      </header>

      <main id="top">
        <section className="landing-hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR IDEAS, IN GOOD ORDER</div>
            <h1>A workspace for<br /><span>serious thinking.</span></h1>
            <p className="hero-description">
              Notes, mathematics and code belong together. Folio gives them one considered,
              focused place to grow.
            </p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={onOpenWorkspace}>
                Open your workspace <ArrowRight size={17} />
              </button>
              <a className="text-link" href="#features">Explore Folio <span>↓</span></a>
            </div>
            <div className="hero-footnote">
              <span><WifiOff size={15} /> Designed for offline-first work</span>
              <span className="footnote-separator" />
              <span><ShieldCheck size={15} /> Your work stays yours</span>
            </div>
          </div>

          <div className="hero-product" aria-label="Preview of the Folio workspace">
            <div className="product-window">
              <div className="product-window-bar">
                <div className="window-dots"><i /><i /><i /></div>
                <span>Folio / Number Theory</span>
                <span className="window-status"><span /> Saved</span>
              </div>
              <div className="product-window-body">
                <aside className="product-mini-sidebar">
                  <div className="mini-brand"><span className="mini-brand-mark">f.</span> folio</div>
                  <div className="mini-workspace">PERSONAL WORKSPACE</div>
                  <div className="mini-nav-active"><BookOpen size={13} /> Number Theory</div>
                  <div className="mini-nav-item"><Layers3 size={13} /> Linear Algebra</div>
                  <div className="mini-nav-item"><Blocks size={13} /> Project notes</div>
                  <div className="mini-sidebar-line" />
                  <div className="mini-muted">+ New page</div>
                </aside>
                <div className="product-mini-editor">
                  <div className="mini-breadcrumb">MATHEMATICS <span>/</span> NUMBER THEORY</div>
                  <div className="mini-page-title">The language of primes</div>
                  <div className="mini-page-subtitle">A clean place to work through the details.</div>
                  <div className="mini-paragraph">Every integer greater than 1 can be expressed as a product of primes.</div>
                  <div className="mini-equation">
                    <span className="equation-label">THE FUNDAMENTAL THEOREM</span>
                    <div>n = p<sub>1</sub><sup>a₁</sup> p<sub>2</sub><sup>a₂</sup> ··· p<sub>k</sub><sup>aₖ</sup></div>
                  </div>
                  <div className="mini-code">
                    <div className="mini-code-bar"><span /> <span /> <span /> <small>prime-factorization.ts</small></div>
                    <pre><b>function</b> factorize(n: number) {'{'}{'\n'}  <b>const</b> factors = []{'\n'}  <b>return</b> factors{'\n'}{'}'}</pre>
                  </div>
                  <div className="mini-caret-line"><span /> Start writing anything…</div>
                </div>
              </div>
            </div>
            <div className="hero-note note-top"><span className="note-icon"><Sigma size={15} /></span> Native LaTeX blocks</div>
            <div className="hero-note note-bottom"><span className="note-icon"><Code2 size={15} /></span> A proper code editor</div>
            <div className="hero-grid-mark" />
          </div>
        </section>

        <section className="landing-proof" id="principles">
          <span>BUILT FOR THE WAY YOU THINK</span>
          <div><strong>01</strong> Structure without friction</div>
          <div><strong>02</strong> Powerful blocks, one editor</div>
          <div><strong>03</strong> Offline by design</div>
        </section>

        <section className="feature-section" id="features">
          <div className="section-heading">
            <div className="eyebrow">ONE SPACE. MANY WAYS TO THINK.</div>
            <h2>Tools that get out<br />of your way.</h2>
            <p>Folio is built around the work itself — not an endless collection of panels, menus and distractions.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-card-large">
              <span className="feature-icon"><Blocks size={19} /></span>
              <div className="feature-number">01 / BLOCKS</div>
              <h3>Write in building blocks.</h3>
              <p>Text, headings, lists, quotes, equations and code stay together in one flexible page.</p>
              <div className="feature-block-demo">
                <span className="demo-heading">A page can hold many things.</span>
                <span className="demo-line" />
                <span className="demo-equation">a² + b² = c²</span>
                <span className="demo-code"><i /> const idea = 'clear';</span>
              </div>
            </article>
            <article className="feature-card">
              <span className="feature-icon"><Sigma size={19} /></span>
              <div className="feature-number">02 / MATHEMATICS</div>
              <h3>LaTeX, without ceremony.</h3>
              <p>Write standard LaTeX and preview equations as you work — from simple powers to aligned derivations.</p>
              <div className="feature-math-demo">∫<sub>0</sub><sup>∞</sup> e<sup>−x²</sup> dx = <span>√π</span> / 2</div>
            </article>
            <article className="feature-card">
              <span className="feature-icon"><Code2 size={19} /></span>
              <div className="feature-number">03 / CODE</div>
              <h3>A real editor inside your notes.</h3>
              <p>Language-aware indentation, matching brackets, line numbers and light or dark editor themes.</p>
              <div className="feature-code-demo"><b>for</b> (let i = 0; i &lt; n; i++) {'{'}<br /><span>  total += i;</span><br />{'}'}</div>
            </article>
          </div>
        </section>

        <section className="landing-cta" id="editor">
          <div className="cta-mark"><Command size={22} /></div>
          <div>
            <div className="eyebrow">A BETTER PLACE TO BEGIN</div>
            <h2>Make room for<br />your next big idea.</h2>
          </div>
          <button className="button button-primary" onClick={onOpenWorkspace}>Enter Folio <ArrowUpRight size={17} /></button>
          <Sparkles className="cta-sparkle" size={30} />
        </section>
      </main>

      <footer className="landing-footer">
        <a className="brand-lockup" href="#top"><span className="brand-mark">f.</span><span>folio</span></a>
        <span>Think clearly. Build carefully.</span>
        <span>© 2026 Folio</span>
      </footer>
    </div>
  );
}
