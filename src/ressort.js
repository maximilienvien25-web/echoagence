// Ressort amorti : une valeur qui rejoint sa cible avec de l'élan (elle dépasse un peu, puis se pose).
//   k  raideur (plus haut = plus vif)      c  amortissement (2·√k = sans dépassement)
export class Ressort {
  constructor(x = 0, k = 90, c = 12) {
    this.x = x;
    this.v = 0;
    this.cible = x;
    this.k = k;
    this.c = c;
  }
  pas(dt) {
    this.v += (-this.k * (this.x - this.cible) - this.c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
  poser(x) {
    this.x = this.cible = x;
    this.v = 0;
  }
}
