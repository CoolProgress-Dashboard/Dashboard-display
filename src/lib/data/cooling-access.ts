// World totals from SEforALL's Global Cooling Access Dashboard (2026), https://www.seforall.org/global-cooling-access
// Read on 23 December 2026. Millions of people in 77 countries by risk level; 2022 to 2025 are SEforALL's estimates,
// 2026 to 2030 its projection. High risk 2025: 339 rural poor + 746 urban poor, as in Chilling Prospects 2026.
// The map and the country view stay on the 2025 edition (database), because some 2026 country values are being checked.
export const ACCESS_LAST_ESTIMATE = 2025;
export const ACCESS_TOTAL_YEARS = [2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030];
export const accessTotals: Record<string, number[]> = {
  High: [1083.4, 1081.0, 1081.8, 1085.3, 1091.4, 1100.2, 1111.5, 1126.7, 1146.6],
  Medium: [2537.5, 2490.1, 2458.0, 2427.5, 2405.2, 2380.7, 2355.4, 2328.7, 2299.9],
  Low: [1226.8, 1259.2, 1294.6, 1327.4, 1349.9, 1376.4, 1403.2, 1429.0, 1454.9]
};
