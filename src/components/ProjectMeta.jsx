// Label, a drawn leader line, then the value. The first grid column sizes to the
// longest label plus a minimum rule, so every value starts in the same column.
export default function ProjectMeta({ project, color = '#888', valueColor = '#ddd' }) {
  const rows = [
    ['CLIENT', project.client],
    ['ROLE', project.role],
    ['YEAR', project.year],
    ['TYPE', project.type],
    ['VIEWS', project.views],
  ].filter(([, value]) => value)

  return (
    <dl
      className="font-mono"
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto auto',
        justifyContent: 'start',
        columnGap: '0.75em',
        fontSize: '11px',
        lineHeight: 2,
        letterSpacing: '0.08em',
        margin: 0,
      }}
    >
      {rows.map(([label, value]) => (
        <div key={label} style={{ display: 'contents' }}>
          <dt style={{ display: 'flex', alignItems: 'center', gap: '0.75em', color }}>
            {label}
            <span
              aria-hidden="true"
              style={{ flex: 1, minWidth: '2.5em', borderTop: '1px solid currentColor', opacity: 0.45 }}
            />
          </dt>
          <dd style={{ color: valueColor, margin: 0 }}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
