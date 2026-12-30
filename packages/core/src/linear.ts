/** Partial-pivot elimination on a matrix whose last column is the right-hand side. */
export function eliminate(rows: Float64Array[]) {
  const n = rows.length
  for (let i = 0; i < n; i++) {
    let pivot = i
    for (let j = i + 1; j < n; j++)
      if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j
    ;[rows[i], rows[pivot]] = [rows[pivot], rows[i]]
    if (Math.abs(rows[i][i]) < 1e-16) throw Error('Singular DC system')
    for (let j = i + 1; j < n; j++) {
      const m = rows[j][i] / rows[i][i]
      if (m) for (let k = i; k <= n; k++) rows[j][k] -= m * rows[i][k]
    }
  }
  const x = new Float64Array(n)
  for (let i = n - 1; i >= 0; i--) {
    let v = rows[i][n]
    for (let j = i + 1; j < n; j++) v -= rows[i][j] * x[j]
    x[i] = v / rows[i][i]
    if (!Number.isFinite(x[i])) throw Error('Invalid DC solution')
  }
  return x
}
