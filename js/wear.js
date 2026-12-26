// Where each painted piece of clothing sits on assets/wear.webp: x, y, width, height, in pixels from the top left.
export const SHEET = [2048, 1024], WEAR = {
  smock: [0, 0, 512, 256], jacket: [512, 0, 512, 256], tunic: [1024, 0, 1024, 256],
  robe: [0, 256, 512, 256], coat: [512, 256, 512, 256], vest: [1024, 256, 512, 256], waist: [1536, 256, 512, 256],
  motley: [0, 512, 512, 256], frost: [512, 512, 512, 256], choir: [1024, 512, 1024, 256],
  news: [0, 768, 512, 256], shawl: [512, 768, 512, 256], great: [1024, 768, 512, 256], scarf: [1536, 768, 256, 256], sail: [1792, 768, 256, 256]
};
const I = 2;
/** From a place on a piece (0 to 1 across, 0 to 1 upwards) to a place on the sheet. */
export const wearAt = (k, u, v) => { const [x, y, w, h] = WEAR[k]; return [(x + I + (w - 2 * I) * u) / SHEET[0], 1 - (y + I + (h - 2 * I) * (1 - v)) / SHEET[1]]; };
