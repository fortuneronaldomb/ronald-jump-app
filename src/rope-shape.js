var nivelCorda = (fase) => -Math.cos(2 * Math.PI * fase - 0.55 * Math.PI);
var visivelCorda = (nivel2) => Math.min(1, Math.max(0, (Math.abs(nivel2) - 0.35) / 0.3));

export { nivelCorda, visivelCorda };
