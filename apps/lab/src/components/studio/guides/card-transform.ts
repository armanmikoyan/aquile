export function cardTransform(angle: number, depth: number) {
  return `translateZ(-${depth}cqw) rotateY(${angle}deg) translateZ(${depth}cqw) rotateY(${-angle}deg)`;
}
