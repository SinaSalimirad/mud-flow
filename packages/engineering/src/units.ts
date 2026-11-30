// Exact SI definitions: one international inch and one US petroleum barrel (42 US gallons).
export const METRES_PER_INCH = 0.0254;
export const CUBIC_METRES_PER_BARREL = 0.158987294928;

export function circularArea(diameter: number) {
  return Math.PI * diameter ** 2 / 4;
}

export function cylinderVolumeBbl(diameterInch: number, lengthM: number) {
  return circularArea(diameterInch * METRES_PER_INCH) * lengthM / CUBIC_METRES_PER_BARREL;
}
