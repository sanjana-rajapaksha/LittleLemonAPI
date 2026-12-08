/**
 * Responsive hairline-bordered operational data table matching Stitch table-standard
 * and table-interactive specifications.
 */
export function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  emptyMessage = 'No records available.',
  onRowClick,
  className = '',
}) {
  const getRowKey = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index)
    return row[rowKey] ?? index
  }

  return (
    <div
      className={`w-full overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest ${className}`.trim()}
    >
      <table className="w-full text-left border-collapse">
        <thead className="bg-surface-container-low border-b border-outline-variant">
          <tr>
            {columns.map((column) => {
              const alignClass = column.align === 'right' ? 'text-right' : 'text-left'
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-5 py-3.5 font-label text-label-md text-on-surface-variant whitespace-nowrap ${alignClass} ${column.headerClassName || ''}`.trim()}
                >
                  {column.header}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length || 1}
                className="px-5 py-8 text-center font-body text-body-md text-on-surface-variant"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, index) => {
              const clickableClass = onRowClick ? 'cursor-pointer' : ''
              return (
                <tr
                  key={getRowKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-surface-container-low transition-colors duration-state-change ${clickableClass}`.trim()}
                >
                  {columns.map((column) => {
                    const alignClass = column.align === 'right' ? 'text-right' : 'text-left'
                    const content = column.render ? column.render(row, index) : row[column.key]
                    return (
                      <td
                        key={column.key}
                        className={`px-5 py-3.5 ${alignClass} ${column.cellClassName || ''}`.trim()}
                      >
                        {content}
                      </td>
                    )
                  })}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}

export default DataTable
