import './about.css'

const BIO_PARAGRAPHS = [
  'I\u2019ve spent twenty years cutting and grading TV commercials in Pakistan. More than 300 of them, most on deadlines that made no sense.',
  'These days I also work with clients outside Pakistan, and I\u2019ve started writing small tools that speed up my own edit and color work. Building things was on my bucket list for years. I\u2019m finally doing it, slowly.',
]

const SPEC_SHEET = [
  { label: 'BASED', value: 'Karachi, Pakistan' },
  { label: 'EDIT',  value: 'Premiere Pro, DaVinci Resolve, Final Cut' },
  { label: 'COLOR', value: 'DaVinci Resolve' },
  { label: 'WRITE', value: 'Plain English, when the job needs it' },
  { label: 'CODE',  value: 'Python and AI workflow tools. Still nervous in the terminal.' },
]

const BIO_FOOTER = 'I built this site myself with Claude Code. It\u2019s my first real coding project, so if something breaks, now you know why.'

export default function About() {
  return (
    <section id="about" aria-labelledby="profile-title">
      <article className="insert">
        <figure>
          <img src="/images/side-profile.webp" alt="Bilal Curmally in profile" loading="lazy" width="842" height="948"/>
          <figcaption>
            <strong>Bilal Curmally</strong>
            <span>Editor &amp; Colorist</span>
          </figcaption>
        </figure>
        <div className="liner">
          <header>About the editor</header>
          <h2 id="profile-title">Hey, Bilal here.</h2>
          {BIO_PARAGRAPHS.map(para=><p key={para}>{para}</p>)}
          <dl>
            {SPEC_SHEET.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
          </dl>
          <footer>{BIO_FOOTER}</footer>
        </div>
      </article>
    </section>
  )
}
