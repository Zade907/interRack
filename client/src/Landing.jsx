import './landing.css'

const examples = [
  { company: 'Cedar Studio', role: 'Design Intern', status: 'Interview', stipend: '₹20,000/month' },
  { company: 'Northstar Labs', role: 'Software Intern', status: 'Applied', stipend: '—' },
  { company: 'Harbor Analytics', role: 'Data Intern', status: 'Offer', stipend: '₹25,000/month' },
]

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header landing-width">
        <a className="landing-brand" href="/">InterRack</a>
        <a className="landing-nav" href="/app">Open tracker</a>
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-width landing-hero-grid">
            <div className="landing-copy">
              <h1 id="landing-title">Keep your internship search in order.</h1>
              <p>A no-nonsense internship tracker. Log where you applied, update each status from the table, and keep stipends and notes with the application.</p>
              <div className="landing-actions">
                <a className="landing-cta" href="/app">Start tracking</a>
                <span>Free to start</span>
              </div>
            </div>

            <figure className="landing-preview">
              <figcaption id="example-applications">Example applications</figcaption>
              <table aria-labelledby="example-applications">
                <thead>
                  <tr>
                    <th scope="col">Company / Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Stipend</th>
                  </tr>
                </thead>
                <tbody>
                  {examples.map(({ company, role, status, stipend }) => (
                    <tr key={company}>
                      <th scope="row"><strong>{company}</strong><span>{role}</span></th>
                      <td>{status}</td>
                      <td>{stipend}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
          </div>
        </section>

        <section className="landing-width landing-details" aria-label="What you can do">
          <div>
            <h2>See what’s moving</h2>
            <p>Filter by status to find interviews, offers, and applications you’re still waiting to hear back on.</p>
          </div>
          <div>
            <h2>Keep the details handy</h2>
            <p>Save the application date, stipend terms, and notes so you have them when it’s time to follow up or compare offers.</p>
          </div>
        </section>
      </main>
    </div>
  )
}
