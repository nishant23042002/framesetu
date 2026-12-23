/**
 * Where each place is, as [longitude, latitude], for the coast map in Popular locations. These are rough
 * town-centre positions, enough to place a pin correctly on a hand-drawn coast; they are not survey data.
 * A place that is not listed here is still shown: the map puts its pin at a stable spot along the coast.
 */
export const PLACE_GEO: Record<string, [number, number]> = {
  alibag: [72.87, 18.64],
  panvel: [73.11, 18.99],
  kharghar: [73.07, 19.04],
  pen: [73.09, 18.74],
  karjat: [73.33, 18.91],
  khopoli: [73.34, 18.79],
  roha: [73.12, 18.44],
  mahad: [73.42, 18.08],
  murud: [72.96, 18.33],
  uran: [72.94, 18.88],
  mumbai: [72.85, 18.97],
  "navi-mumbai": [73.03, 19.03],
  thane: [72.98, 19.22],
  palghar: [72.77, 19.7],
  pune: [73.86, 18.52],
  satara: [74.0, 17.68],
  ratnagiri: [73.3, 16.99],
};

/** The Konkan coast from Dahanu to Ratnagiri, as [longitude, latitude], north to south. */
export const COAST: [number, number][] = [
  [72.72, 20.35],
  [72.7, 20.1],
  [72.68, 19.9],
  [72.72, 19.7],
  [72.76, 19.45],
  [72.82, 19.25],
  [72.8, 19.05],
  [72.82, 18.92],
  [72.93, 18.88],
  [72.87, 18.65],
  [72.92, 18.52],
  [72.97, 18.33],
  [73.01, 18.05],
  [73.12, 17.8],
  [73.2, 17.5],
  [73.28, 17.2],
  [73.3, 16.95],
  [73.3, 16.8],
  [73.34, 16.55],
];

/** The map frame: west 72.5°E to 74.2°E, north 20.1°N to south 16.8°N. */
export const FRAME = { west: 72.5, east: 74.2, north: 20.1, south: 16.8 };
