/**
 * 
 * @param size The total size of the grid
 * @param r The row of the element, starting from 0
 * @param c The column of the element, starting from 0
 * @returns The index of the element in the grid
 */
export function toIndex(size: number, r: number, c: number): number {
    return r * size + c
  }
  
  /**
   * 
   * @param size The total size of the grid
   * @param idx The index of the element in the grid
   * @returns The row and column of the element in the grid, starting from 0
   */
  export function toRowCol(size: number, idx: number): [number, number] {
    return [Math.floor(idx / size), idx % size]
  }

  /**
   * 
   * @param size The total size of the grid, will be squared
   * @param fill The value to fill the grid with, defaults to null
   * @returns The grid as an array of values
   */
  export function createGrid<T>(size: number, fill: T | null = null): (T | null)[] {
    return Array(size * size).fill(fill)
  }
