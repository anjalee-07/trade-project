import type { CellData } from '@/types';

type CellValueGetter = (cellId: string) => string;

interface Token {
  type: 'number' | 'operator' | 'cellRef' | 'function' | 'paren' | 'comma' | 'colon';
  value: string;
}

function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const expr = expression.trim();

  while (i < expr.length) {
    const ch = expr[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Numbers (including decimals)
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        num += expr[i];
        i++;
      }
      tokens.push({ type: 'number', value: num });
      continue;
    }

    // Cell references or function names (letters followed by digits = cell, letters only = function)
    if (/[A-Za-z]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[A-Za-z0-9]/.test(expr[i])) {
        ident += expr[i];
        i++;
      }
      // Check if it's a function (followed by '(')
      if (i < expr.length && expr[i] === '(') {
        tokens.push({ type: 'function', value: ident.toUpperCase() });
      } else {
        tokens.push({ type: 'cellRef', value: ident.toUpperCase() });
      }
      continue;
    }

    // Operators
    if (['+', '-', '*', '/'].includes(ch)) {
      tokens.push({ type: 'operator', value: ch });
      i++;
      continue;
    }

    // Parentheses
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }

    // Comma
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i++;
      continue;
    }

    // Colon (for ranges)
    if (ch === ':') {
      tokens.push({ type: 'colon', value: ch });
      i++;
      continue;
    }

    // Unknown character
    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

function expandRange(start: string, end: string): string[] {
  const startCol = start.replace(/[0-9]/g, '');
  const startRow = parseInt(start.replace(/[A-Z]/g, ''), 10);
  const endCol = end.replace(/[0-9]/g, '');
  const endRow = parseInt(end.replace(/[A-Z]/g, ''), 10);

  const startColNum = startCol.charCodeAt(0);
  const endColNum = endCol.charCodeAt(0);

  const cells: string[] = [];
  for (let c = Math.min(startColNum, endColNum); c <= Math.max(startColNum, endColNum); c++) {
    for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
      cells.push(`${String.fromCharCode(c)}${r}`);
    }
  }
  return cells;
}

function evaluateFunction(
  funcName: string,
  args: number[]
): number {
  switch (funcName) {
    case 'SUM':
      return args.reduce((a, b) => a + b, 0);
    case 'AVG':
    case 'AVERAGE':
      return args.length > 0 ? args.reduce((a, b) => a + b, 0) / args.length : 0;
    case 'MIN':
      return args.length > 0 ? Math.min(...args) : 0;
    case 'MAX':
      return args.length > 0 ? Math.max(...args) : 0;
    case 'COUNT':
      return args.length;
    default:
      throw new Error(`Unknown function: ${funcName}`);
  }
}

// Simple recursive descent parser
class Parser {
  private tokens: Token[];
  private pos: number;
  private getCellValue: CellValueGetter;
  private visitedCells: Set<string>;

  constructor(tokens: Token[], getCellValue: CellValueGetter, visitedCells: Set<string>) {
    this.tokens = tokens;
    this.pos = 0;
    this.getCellValue = getCellValue;
    this.visitedCells = visitedCells;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const token = this.tokens[this.pos];
    this.pos++;
    return token;
  }

  parse(): number {
    const result = this.parseExpression();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected token after expression');
    }
    return result;
  }

  private parseExpression(): number {
    let left = this.parseTerm();

    while (this.peek()?.type === 'operator' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const right = this.parseTerm();
      if (op === '+') left += right;
      else left -= right;
    }

    return left;
  }

  private parseTerm(): number {
    let left = this.parseFactor();

    while (this.peek()?.type === 'operator' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume().value;
      const right = this.parseFactor();
      if (op === '*') left *= right;
      else {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      }
    }

    return left;
  }

  private parseFactor(): number {
    const token = this.peek();

    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    // Unary minus
    if (token.type === 'operator' && token.value === '-') {
      this.consume();
      return -this.parseFactor();
    }

    // Number literal
    if (token.type === 'number') {
      this.consume();
      const num = parseFloat(token.value);
      if (isNaN(num)) throw new Error(`Invalid number: ${token.value}`);
      return num;
    }

    // Function call
    if (token.type === 'function') {
      return this.parseFunctionCall();
    }

    // Cell reference
    if (token.type === 'cellRef') {
      this.consume();
      return this.resolveCellValue(token.value);
    }

    // Parenthesized expression
    if (token.type === 'paren' && token.value === '(') {
      this.consume(); // consume '('
      const result = this.parseExpression();
      const closing = this.consume();
      if (!closing || closing.value !== ')') {
        throw new Error('Expected closing parenthesis');
      }
      return result;
    }

    throw new Error(`Unexpected token: ${token.value}`);
  }

  private parseFunctionCall(): number {
    const funcToken = this.consume(); // function name
    const openParen = this.consume(); // '('
    if (!openParen || openParen.value !== '(') {
      throw new Error('Expected ( after function name');
    }

    const args: number[] = [];

    // Check if we have a range (e.g., A1:A5)
    if (
      this.peek()?.type === 'cellRef' &&
      this.pos + 1 < this.tokens.length &&
      this.tokens[this.pos + 1]?.type === 'colon'
    ) {
      const startCell = this.consume().value; // start cell
      this.consume(); // colon
      const endCell = this.consume(); // end cell
      if (!endCell || endCell.type !== 'cellRef') {
        throw new Error('Expected cell reference after colon');
      }
      const rangeCells = expandRange(startCell, endCell.value);
      for (const cellId of rangeCells) {
        args.push(this.resolveCellValue(cellId));
      }
    } else {
      // Parse comma-separated arguments
      while (this.peek() && !(this.peek()?.type === 'paren' && this.peek()?.value === ')')) {
        args.push(this.parseExpression());
        if (this.peek()?.type === 'comma') {
          this.consume(); // skip comma
        }
      }
    }

    const closeParen = this.consume(); // ')'
    if (!closeParen || closeParen.value !== ')') {
      throw new Error('Expected closing parenthesis');
    }

    return evaluateFunction(funcToken.value, args);
  }

  private resolveCellValue(cellId: string): number {
    if (this.visitedCells.has(cellId)) {
      throw new Error('Circular reference detected');
    }
    const valStr = this.getCellValue(cellId);
    const val = parseFloat(valStr);
    return isNaN(val) ? 0 : val;
  }
}

export function evaluateFormula(
  formula: string,
  cells: Record<string, CellData>,
  currentCellId: string
): string {
  if (!formula.startsWith('=')) return formula;

  const expression = formula.substring(1).trim();
  if (expression.length === 0) return '';

  const visited = new Set<string>([currentCellId]);

  const getCellValue: CellValueGetter = (cellId: string): string => {
    if (visited.has(cellId)) {
      throw new Error('Circular reference detected');
    }

    const cell = cells[cellId];
    if (!cell) return '0';

    // If the referenced cell is itself a formula, evaluate it recursively
    if (cell.raw.startsWith('=')) {
      visited.add(cellId);
      const result = evaluateFormula(cell.raw, cells, cellId);
      visited.delete(cellId);
      return result;
    }

    return cell.value || '0';
  };

  try {
    const tokens = tokenize(expression);
    const parser = new Parser(tokens, getCellValue, visited);
    const result = parser.parse();

    // Format result: remove trailing zeros for clean display
    if (Number.isInteger(result)) {
      return result.toString();
    }
    return parseFloat(result.toFixed(10)).toString();
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.includes('Circular')) return '#REF!';
    }
    return '#ERROR!';
  }
}
