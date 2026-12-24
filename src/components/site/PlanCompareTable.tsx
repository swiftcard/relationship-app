import { PLAN_COMPARE, type Cell } from "./plan-compare";

// /pricing's plain comparison table (approved plan, step 9). A real <table>:
// a caption, column headers for the plans, a row header for each feature and a
// header for each group, so a screen reader can read any cell with its plan and
// its feature. The plan names stay in view under the nav while the long table
// scrolls (app/marketing.css, .mk-compare). The rows are plan-compare.ts.
//
// The roles are written out, though a <table> implies them: on a phone the
// stylesheet lays the rows out as grids, and a browser that sees a table
// element no longer displayed as a table can drop it from the accessibility
// tree. Written-out roles keep it a table there too.

function Value({ cell }: { cell: Cell }) {
  if (cell === true) {
    return (
      <>
        <svg className="mk-compare-yes" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
          <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (cell === false) {
    return (
      <>
        <span className="mk-compare-no" aria-hidden="true" />
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return <>{cell}</>;
}

export default function PlanCompareTable() {
  return (
    <table className="mk-compare" role="table">
      <caption className="sr-only">What the Free, Pro and Office plans each include</caption>
      <colgroup>
        <col />
        <col className="mk-compare-plan" />
        <col className="mk-compare-plan" />
        <col className="mk-compare-plan" />
      </colgroup>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader"><span className="sr-only">Feature</span></th>
          <th scope="col" role="columnheader">Free</th>
          <th scope="col" role="columnheader">Pro</th>
          <th scope="col" role="columnheader">Office</th>
        </tr>
      </thead>
      {PLAN_COMPARE.map((g) => (
        <tbody key={g.title} role="rowgroup">
          <tr role="row">
            <th scope="colgroup" colSpan={4} aria-colspan={4} role="columnheader" className="mk-compare-group">{g.title}</th>
          </tr>
          {g.rows.map((r) => (
            <tr key={r.feature} role="row">
              <th scope="row" role="rowheader">{r.feature}</th>
              <td role="cell"><Value cell={r.free} /></td>
              <td role="cell"><Value cell={r.pro} /></td>
              <td role="cell"><Value cell={r.office} /></td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
