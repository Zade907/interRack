import './landing.css'

const examples = [
  { company: 'Cedar Studio', role: 'Design Intern', status: 'Interview', stipend: '₹20,000/month' },
  { company: 'Northstar Labs', role: 'Software Intern', status: 'Applied', stipend: '—' },
  { company: 'Harbor Analytics', role: 'Data Intern', status: 'Offer', stipend: '₹25,000/month' },
]

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-width landing-bar">
          <a className="wordmark" href="/" aria-current="page"><span className="rack-mark" aria-hidden="true" />InterRack</a>
          <a className="landing-nav" href="/app">Open tracker <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <main>
        <section className="landing-width landing-hero" aria-labelledby="landing-title">
          <div className="landing-copy">
            <h1 id="landing-title">Your internship <em>search, sorted.</em></h1>
            <p>See where you’ve applied, what stage you’re at, and which offers are on the table.</p>
            <a className="landing-cta" href="/app">Start tracking <span aria-hidden="true">↗</span></a>
          </div>
          <img className="landing-art" src="/interrack-tray.webp" width="1440" height="960" alt="" fetchPriority="high" />
        </section>

        <section className="landing-width landing-overview" aria-labelledby="overview-title">
          <div className="landing-overview-copy">
            <h2 id="overview-title">Applications at a glance</h2>
            <p>Filter by status and keep the details you’ll want later, from stipends to interview notes.</p>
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
                    <td><span className="status-tag" data-status={status}>{status}</span></td>
                    <td>{stipend}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </section>
      </main>
    </div>
  )
}
