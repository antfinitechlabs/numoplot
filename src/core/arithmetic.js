/** @param {import('./schema.ts').Expression} expression
 * @param {ReadonlyMap<string, number>} values
 * @returns {number}
 */
export function evaluateExpression(expression, values) {
  if (expression.kind === 'number') return expression.value
  if (expression.kind === 'ref') return values.get(expression.id)
  if (expression.kind === 'floor') return Math.floor(evaluateExpression(expression.argument, values))
  if (expression.kind === 'ceil') return Math.ceil(evaluateExpression(expression.argument, values))
  const [left, right] = expression.args.map((argument) => evaluateExpression(argument, values))
  let result
  switch (expression.operator) {
    case '+': result = left + right; break
    case '-': result = left - right; break
    case 'max': result = Math.max(left, right); break
    case '*': result = left * right; break
    case 'dividePositive': result = right > 0 ? left / right : 0; break
    case 'pow':
      if (Math.abs(right) > 1000) throw new Error('Power exponent is outside supported bounds.')
      result = Math.pow(left, right)
      break
    case '/':
      if (right === 0) throw new Error('Division by zero.')
      result = left / right
      break
  }
  if (!Number.isFinite(result)) throw new Error('Calculation produced a non-finite number.')
  return result
}

/** @param {import('./schema.ts').Expression} expression
 * @returns {string}
 */
export function formatExpression(expression) {
  if (expression.kind === 'number') return String(expression.value)
  if (expression.kind === 'ref') return expression.id
  if ('argument' in expression) return expression.kind + '(' + formatExpression(expression.argument) + ')'
  const [left, right] = expression.args.map(formatExpression)
  const sign = { '+': '+', '-': '−', '*': '×', '/': '÷', pow: '^' }[expression.operator]
  return sign ? '(' + left + ' ' + sign + ' ' + right + ')' : expression.operator + '(' + left + ', ' + right + ')'
}
