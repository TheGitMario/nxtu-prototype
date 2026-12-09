import type { ReactNode } from 'react'

export function StaffTable({headings, children}: {headings:string[]; children:ReactNode}) {
  return <table className="release-card staff-table">
    <thead><tr>{headings.map(heading => <th key={heading} scope="col" className="fr-k">{heading}</th>)}</tr></thead>
    <tbody>{children}</tbody>
  </table>
}

export function StaffRow({cells, selected, onSelect}: {cells:ReactNode[]; selected:boolean; onSelect():void}) {
  return <tr className="staff-list-row" data-selected={selected} onClick={onSelect}>
    <th scope="row"><button type="button" aria-pressed={selected} onClick={event => { event.stopPropagation(); onSelect() }}>{cells[0]}</button></th>
    {cells.slice(1).map((cell,index) => <td key={index}>{cell}</td>)}
  </tr>
}
