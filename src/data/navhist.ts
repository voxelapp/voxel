/** Browser-style history: a list of places with a cursor. Visiting a new place drops everything ahead of the cursor. */
export class NavHistory<T> {
  private list: T[] = []; private i = -1
  constructor(private key: (t: T) => string, private cap = 100) {}
  visit(t: T) {
    if (this.i >= 0 && this.key(this.list[this.i]) === this.key(t)) { this.list[this.i] = t; return }
    this.list = this.list.slice(0, this.i + 1); this.list.push(t)
    if (this.list.length > this.cap) this.list.shift()
    this.i = this.list.length - 1
  }
  replace(t: T) { if (this.i >= 0) this.list[this.i] = t; else this.visit(t) }
  get canBack() { return this.i > 0 }
  get canForward() { return this.i >= 0 && this.i < this.list.length - 1 }
  back(): T | null { if (!this.canBack) return null; this.i--; return this.list[this.i] }
  forward(): T | null { if (!this.canForward) return null; this.i++; return this.list[this.i] }
  get size() { return this.list.length }
}
